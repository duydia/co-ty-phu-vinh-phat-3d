import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild-wasm';

const root = '/home/antigravity/co-ty-phu-3d';
const distHtml = path.join(root, 'dist', 'co_ty_phu_3d_threejs.html');

fs.mkdirSync(path.dirname(distHtml), { recursive: true });

const res = await esbuild.build({
  entryPoints: [path.join(root, 'src', 'main.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  write: false,
  logLevel: 'info'
});

const jsBundle = res.outputFiles[0].text;
const template = fs.readFileSync(path.join(root, 'src', 'template.html'), 'utf8');
const finalHtml = template.replace('/*__INLINE_BUNDLE__*/', () => jsBundle);

fs.writeFileSync(distHtml, finalHtml, 'utf8');
console.log(`Built ${distHtml} (${(finalHtml.length / 1024).toFixed(1)} KB, JS ${(jsBundle.length / 1024).toFixed(1)} KB)`);
process.exit(0);
