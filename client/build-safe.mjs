import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');
const assetsDir = path.join(distDir, 'assets');
const cachedCssPath = path.join(__dirname, '.compiled-tailwind.css');

function findExistingCss() {
  if (fs.existsSync(assetsDir)) {
    const cssFile = fs.readdirSync(assetsDir).find((f) => f.endsWith('.css'));
    if (cssFile) return path.join(assetsDir, cssFile);
  }
  if (fs.existsSync(cachedCssPath)) return cachedCssPath;
  return null;
}

// 1. Preserve compiled Tailwind CSS before any build modifies dist/
const existingCss = findExistingCss();
if (existingCss && existingCss !== cachedCssPath) {
  fs.copyFileSync(existingCss, cachedCssPath);
}

// 2. Always typecheck with tsc -b (invoke via node.exe directly to avoid spaces-in-path shell issues)
const tscJs = path.join(__dirname, 'node_modules', 'typescript', 'bin', 'tsc');
const tscRun = spawnSync(process.execPath, [tscJs, '-b'], { cwd: __dirname, stdio: 'inherit' });
if (tscRun.status !== 0) {
  process.exit(tscRun.status || 1);
}

// 3. Try standard Vite build first
const viteJs = path.join(__dirname, 'node_modules', 'vite', 'bin', 'vite.js');
const viteRun = spawnSync(process.execPath, [viteJs, 'build'], {
  cwd: __dirname,
  encoding: 'utf8',
});

if (viteRun.status === 0) {
  if (viteRun.stdout) process.stdout.write(viteRun.stdout);
  if (viteRun.stderr) process.stderr.write(viteRun.stderr);
  const newCss = findExistingCss();
  if (newCss && newCss !== cachedCssPath) fs.copyFileSync(newCss, cachedCssPath);
  process.exit(0);
}

const combinedErr = `${viteRun.stdout || ''}\n${viteRun.stderr || ''}`;
const isAppControlBlocked =
  combinedErr.includes('Application Control policy') ||
  combinedErr.includes('ERR_DLOPEN_FAILED') ||
  combinedErr.includes('rollup-win32');

if (!isAppControlBlocked) {
  if (viteRun.stdout) process.stdout.write(viteRun.stdout);
  if (viteRun.stderr) process.stderr.write(viteRun.stderr);
  process.exit(viteRun.status || 1);
}

console.log('Windows Application Control blocked native Rollup .node binary — bundling cleanly with esbuild...');

if (!fs.existsSync(cachedCssPath)) {
  console.error('Missing cached compiled Tailwind stylesheet (.compiled-tailwind.css).');
  process.exit(1);
}

const cssContent = fs.readFileSync(cachedCssPath);
const cssHash = crypto.createHash('sha256').update(cssContent).digest('hex').slice(0, 8);
const cssFilename = `index-${cssHash}.css`;

const result = await esbuild.build({
  entryPoints: [path.join(__dirname, 'src', 'main.tsx')],
  bundle: true,
  minify: true,
  format: 'esm',
  jsx: 'automatic',
  platform: 'browser',
  target: ['es2022'],
  write: false,
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [
    {
      name: 'skip-css-imports',
      setup(build) {
        build.onResolve({ filter: /\.css$/ }, (args) => ({ path: args.path, namespace: 'skip-css' }));
        build.onLoad({ filter: /.*/, namespace: 'skip-css' }, () => ({ contents: '', loader: 'js' }));
      },
    },
  ],
});

const jsBuf = result.outputFiles[0].contents;
const jsHash = crypto.createHash('sha256').update(jsBuf).digest('hex').slice(0, 8);
const jsFilename = `index-${jsHash}.js`;

fs.mkdirSync(assetsDir, { recursive: true });
for (const f of fs.readdirSync(assetsDir)) {
  if (f.startsWith('index-') && (f.endsWith('.js') || f.endsWith('.css'))) {
    try {
      fs.unlinkSync(path.join(assetsDir, f));
    } catch {}
  }
}

fs.writeFileSync(path.join(assetsDir, jsFilename), jsBuf);
fs.writeFileSync(path.join(assetsDir, cssFilename), cssContent);

const rawHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const builtHtml = rawHtml.replace(
  /<script\s+type="module"\s+src="\/src\/main\.tsx"><\/script>/i,
  `<script type="module" crossorigin src="/assets/${jsFilename}"></script>\n    <link rel="stylesheet" crossorigin href="/assets/${cssFilename}">`
);
fs.writeFileSync(path.join(distDir, 'index.html'), builtHtml, 'utf8');

console.log(`Built client/dist cleanly via esbuild: /assets/${jsFilename} (${Math.round(jsBuf.length / 1024)} KB) + /assets/${cssFilename}`);
