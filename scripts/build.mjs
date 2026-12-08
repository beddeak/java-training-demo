// Builds the demo from src/ and samples/:
//   index.html, _headers, robots.txt, .nojekyll   the static site at the repository root (GitHub Pages, Netlify, Cloudflare Pages)
//   dist/artifact.html                            the same page without a document skeleton, for hosts that add their own
//   dist/java-forge-demo.zip                      this repository, ready to upload to GitHub
import {readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deflateRawSync, crc32} from 'node:zlib';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {problems} from '../src/content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(path.join(root, ...parts), 'utf8').replace(/\r\n/g, '\n');
const write = (rel, data) => {
  mkdirSync(path.dirname(path.join(root, rel)), {recursive: true});
  writeFileSync(path.join(root, rel), data);
};
const results = JSON.parse(read('samples', 'results.json'));

// ---- Page data: problem text + the exact Java samples + results recorded by scripts/verify.mjs ----
const data = {
  jdk: results.jdk,
  problems: problems.map(p => {
    const recorded = results.problems[p.id];
    if (!recorded) throw new Error('No recorded results for ' + p.id + '. Run npm run verify first.');
    return {
      ...p,
      attemptCode: read('samples', p.id, 'attempt', 'Solution.java'),
      fixedCode: read('samples', p.id, 'fixed', 'Solution.java'),
      attempt: recorded.attempt,
      fixed: recorded.fixed,
    };
  }),
};

// Safe inside <script>: no "</script>", no HTML comment openers, no JS line separators.
const BACKSLASH = String.fromCharCode(92);
const SEPARATORS = new RegExp('[' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');
const json = JSON.stringify(data)
  .replace(/</g, BACKSLASH + 'u003c')
  .replace(SEPARATORS, c => BACKSLASH + 'u' + c.charCodeAt(0).toString(16));
const template = read('src', 'template.html');
if (!template.includes('/*__DATA__*/null')) throw new Error('Data placeholder missing from src/template.html');
const page = template.replace('/*__DATA__*/null', () => json);

// ---- Full static document with a hash-based Content Security Policy ----
const sha256 = text => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
const styleEnd = page.indexOf('</style>') + '</style>'.length;
const headPart = page.slice(0, styleEnd).replace(/<meta name="claude:viewport-fit-sides"[^>]*>\n?/, '');
const bodyPart = page.slice(styleEnd).trim();
const reset = '<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>';
const faviconSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#131820"/><text x="16" y="21" font-family="Consolas,monospace" font-size="13" font-weight="700" text-anchor="middle" fill="#ffffff">JF</text></svg>';
const favicon = `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(faviconSvg)}">`;
const blocks = re => [...(reset + headPart + bodyPart).matchAll(re)].map(m => sha256(m[1]));
const scriptHashes = blocks(/<script>([\s\S]*?)<\/script>/g), styleHashes = blocks(/<style>([\s\S]*?)<\/style>/g);
if (scriptHashes.length !== 1 || styleHashes.length !== 2) throw new Error('Unexpected inline blocks: ' + scriptHashes.length + ' scripts, ' + styleHashes.length + ' styles');
// Only the page's own inline script and styles may run; nothing may be fetched, framed or posted.
const csp = `default-src 'none'; script-src ${scriptHashes.join(' ')}; style-src ${styleHashes.join(' ')}; img-src data:; base-uri 'none'; form-action 'none'`;

const siteHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer">
${favicon}
${reset}
${headPart}
</head>
<body>
${bodyPart}
</body>
</html>
`;
// Netlify and Cloudflare Pages read _headers. GitHub Pages ignores it; the meta CSP above still applies there.
const headers = `/*
  Content-Security-Policy: ${csp}; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  X-Robots-Tag: noindex
`;

rmSync(path.join(root, 'dist'), {recursive: true, force: true});
write('index.html', siteHtml);
write('_headers', headers);
write('robots.txt', 'User-agent: *\nDisallow: /\n');
write('.nojekyll', '');
write('dist/artifact.html', page);
console.log(`index.html written (${(Buffer.byteLength(siteHtml) / 1024).toFixed(1)} KB, ${data.problems.length} problems, JDK ${data.jdk})`);

// ---- Repository zip ----
// Minimal ZIP writer (deflate, UTF-8 names, fixed timestamp so the same content gives the same file).
function zip(files) {
  const parts = [], central = [];
  const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 8, dosTime = 0;
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8'), body = deflateRawSync(file.data, {level: 9}), crc = crc32(file.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt16LE(dosTime, 10); local.writeUInt16LE(dosDate, 12); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18); local.writeUInt32LE(file.data.length, 22); local.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6); entry.writeUInt16LE(0x0800, 8); entry.writeUInt16LE(8, 10);
    entry.writeUInt16LE(dosTime, 12); entry.writeUInt16LE(dosDate, 14); entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(body.length, 20); entry.writeUInt32LE(file.data.length, 24); entry.writeUInt16LE(name.length, 28); entry.writeUInt32LE(offset, 42);
    parts.push(local, name, body);
    central.push(entry, name);
    offset += local.length + name.length + body.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}
const walk = rel => readdirSync(path.join(root, rel)).sort().flatMap(name => {
  const child = rel + '/' + name;
  return statSync(path.join(root, child)).isDirectory() ? walk(child) : [child];
});
const repoFiles = ['.gitignore', '.nojekyll', 'README.md', '_headers', 'index.html', 'package.json', 'robots.txt', ...['src', 'samples', 'scripts'].flatMap(walk)];
const archive = zip(repoFiles.map(name => ({name, data: readFileSync(path.join(root, name))})));
write('dist/java-forge-demo.zip', archive);
console.log(`dist/java-forge-demo.zip written (${(archive.length / 1024).toFixed(1)} KB, ${repoFiles.length} files)`);
