import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'

// Self-contained file:// build. No dev server, service worker, runtime
// imports, external fonts or resource fetches are required to view it.
const [bundle, geometry, atlasCredit, ...licenses] = await Promise.all([
  build({
    entryPoints: ['src/main.tsx'], bundle: true, minify: true, write: false,
    target: 'es2022', jsx: 'automatic', outdir: 'dist', format: 'iife', legalComments: 'none',
    define: { 'process.env.NODE_ENV': '"production"' },
  }),
  readFile('assets/atlas.bin'),
  readFile('assets/SPL-NAC-LICENSE.txt', 'utf8'),
  ...['react', 'react-dom', 'scheduler', 'three', 'lucide-react'].map(async name =>
    `${name}\n${await readFile(`node_modules/${name}/LICENSE`, 'utf8')}`),
])
const file = suffix => bundle.outputFiles.find(x => x.path.endsWith(suffix)).text
const escapeScript = s => s.replace(/<\/script/gi, '<\\/script')
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>三维脑图谱 · NeuroAtlas</title>
<link rel="icon" href="data:,">
<style>${file('.css')}</style>
</head>
<body>
<div id="root"><noscript>请启用 JavaScript 后重新打开三维脑图谱。</noscript></div>
<script id="credits" type="text/plain">${escapeScript([atlasCredit,...licenses].join('\n\n'))}</script>
<script id="geometry" type="application/octet-stream">${gzipSync(geometry,{level:9}).toString('base64')}</script>
<script>${escapeScript(file('.js'))}</script>
</body>
</html>`
await mkdir('dist', { recursive:true })
await writeFile('dist/index.html',html)
console.log(`Offline atlas: dist/index.html (${(Buffer.byteLength(html)/1048576).toFixed(2)} MiB)`)
