import { build } from 'esbuild'
import { readFile, writeFile, cp, rm } from 'node:fs/promises'
import { pages, renderHeader, renderPage, renderHomeDirectory } from '../src/site-pages.mjs'
import { createAcousticGrilleGeometry } from '../src/product-exterior.js'

// dist is disposable output. Every editable asset lives in src or public.
await rm('dist',{recursive:true,force:true})
await cp('public','dist',{recursive:true})
// Preserve the original cascade, including the optional scroll helper's rules.
const styles=await Promise.all([
  'src/styles/home.css',
  'node_modules/lenis/dist/lenis.css',
  'src/styles/navigation.css',
  'src/styles/content.css',
].map(path=>readFile(path,'utf8')))
await writeFile('dist/styles.css',styles.join('\n'))
const grille=createAcousticGrilleGeometry()
const position=grille.getAttribute('position').array,normal=grille.getAttribute('normal').array
const grilleData=new Float32Array(position.length+normal.length)
grilleData.set(position);grilleData.set(normal,position.length)
await writeFile('dist/assets/acoustic-grille.bin',new Uint8Array(grilleData.buffer))
grille.dispose()
await build({entryPoints:['src/scene.js'],bundle:true,format:'esm',minify:true,outfile:'dist/scene.js'})
await build({entryPoints:['src/globe.js'],bundle:true,minify:true,outfile:'dist/globe.js'})
await build({entryPoints:['src/site.js'],bundle:true,minify:true,outfile:'dist/site.js'})
await build({entryPoints:['src/home-entry.js'],bundle:true,format:'esm',external:['./scene.js*'],minify:true,outfile:'dist/home-entry.js'})
const home=await readFile('src/home.html','utf8')
if(!home.includes('<!-- SITE_HEADER -->'))throw new Error('Homepage navigation slot is missing')
if(!home.includes('<!-- SITE_DIRECTORY -->'))throw new Error('Homepage directory slot is missing')
await writeFile('dist/index.html',home.replace('<!-- SITE_HEADER -->',renderHeader('home')).replace('<!-- SITE_DIRECTORY -->',renderHomeDirectory()))
await Promise.all(pages.map(page=>writeFile(`dist/${page.slug}.html`,renderPage(page))))
// Preserve existing Impact links while keeping a single Field & impact page.
await writeFile('dist/impact.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=/fieldwork.html#why-it-matters"><link rel="canonical" href="/fieldwork.html"><title>Field & impact | Canopy</title></head><body><h1>Field & impact</h1><p><a href="/fieldwork.html#why-it-matters">Explore the landscape and why it matters.</a></p></body></html>`)
console.log(`Built homepage and ${pages.length} pages.`)
