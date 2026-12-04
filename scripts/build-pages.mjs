import fs from 'node:fs';
import path from 'node:path';
import { builtinModules, createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const clientDistDir = path.join(projectRoot, 'client', 'dist');
const pagesDistDir = path.join(projectRoot, 'pages-dist');
const workerEntry = path.join(projectRoot, 'server', 'src', 'worker.ts');
const iconvShim = path.join(projectRoot, 'server', 'src', 'shims', 'iconv-lite.ts');

const requireFromClient = createRequire(path.join(projectRoot, 'client', 'package.json'));
const esbuild = requireFromClient('esbuild');

if (!fs.existsSync(path.join(clientDistDir, 'index.html'))) {
  throw new Error(`Frontend build output missing at ${clientDistDir}. Run client build first.`);
}

// 1. Clean and copy static frontend assets into pages-dist/
fs.rmSync(pagesDistDir, { recursive: true, force: true });
fs.cpSync(clientDistDir, pagesDistDir, { recursive: true });

// 2. Collect Node built-ins (both bare and node: prefixed)
const nodeBuiltins = new Set(builtinModules.map((m) => m.replace(/^node:/, '')));
const externalList = [
  'cloudflare:*',
  'node:*',
  ...Array.from(nodeBuiltins),
  ...Array.from(nodeBuiltins).map((m) => `node:${m}`),
];

// 3. Bundle Express + D1 worker into pages-dist/_worker.js for Cloudflare Pages Advanced Mode
await esbuild.build({
  entryPoints: [workerEntry],
  outfile: path.join(pagesDistDir, '_worker.js'),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: ['es2022'],
  conditions: ['workerd', 'worker', 'browser', 'import', 'default'],
  mainFields: ['module', 'main'],
  minify: true,
  external: externalList,
  banner: {
    js: "import { createRequire as __cfCreateRequire } from 'node:module'; const require = __cfCreateRequire(import.meta.url);",
  },
  plugins: [
    {
      name: 'cloudflare-pages-shims',
      setup(build) {
        build.onResolve({ filter: /^iconv-lite$/ }, () => ({ path: iconvShim }));
        // Rewrite bare Node built-in imports to node:<mod> so workerd resolves them cleanly
        build.onResolve({ filter: /^[a-z0-9_/-]+$/ }, (args) => {
          if (nodeBuiltins.has(args.path)) {
            return { path: `node:${args.path}`, external: true };
          }
          return null;
        });
      },
    },
  ],
});

const workerBytes = fs.statSync(path.join(pagesDistDir, '_worker.js')).size;
console.log(
  `Built Cloudflare Pages bundle -> ${pagesDistDir} (index.html + assets + _worker.js ${Math.round(workerBytes / 1024)} KB)`
);
