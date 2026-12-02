/**
 * Workers-native iconv-lite shim using standard Web TextDecoder/TextEncoder.
 * Prevents iconv-lite@0.4's Browserify-vs-Node streams mismatch in Cloudflare workerd.
 */

function normalizeEncoding(enc: string): string {
  const lower = String(enc || 'utf-8').toLowerCase().trim();
  if (lower === 'utf8' || lower === 'utf-8') return 'utf-8';
  if (lower === 'latin1' || lower === 'binary' || lower === 'iso-8859-1') return 'iso-8859-1';
  if (lower === 'ascii' || lower === 'us-ascii') return 'utf-8';
  return lower;
}

export function encodingExists(enc: string): boolean {
  try {
    new TextDecoder(normalizeEncoding(enc));
    return true;
  } catch {
    return false;
  }
}

export function decode(buf: Uint8Array, encoding = 'utf-8'): string {
  return new TextDecoder(normalizeEncoding(encoding)).decode(buf);
}

export function encode(str: string): Uint8Array {
  return new TextEncoder().encode(String(str ?? ''));
}

export function getDecoder(encoding = 'utf-8') {
  const td = new TextDecoder(normalizeEncoding(encoding));
  return {
    write(buf: Uint8Array): string {
      return td.decode(buf, { stream: true });
    },
    end(): string {
      return td.decode();
    },
  };
}

export function getEncoder() {
  const te = new TextEncoder();
  return {
    write(str: string): Uint8Array {
      return te.encode(String(str ?? ''));
    },
    end(): undefined {
      return undefined;
    },
  };
}

export default {
  encodingExists,
  decode,
  encode,
  getDecoder,
  getEncoder,
};
