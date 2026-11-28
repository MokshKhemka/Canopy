// Optional one-time lighting capture. Build first, run this script, then open
// /bake-lighting.html locally and save the result to public/assets/.
import {build} from 'esbuild'
import {writeFile} from 'node:fs/promises'

await build({stdin:{resolveDir:process.cwd(),contents:`
import * as THREE from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const renderer=new THREE.WebGLRenderer({antialias:false})
renderer.setSize(1,1)
const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment()
const target=pmrem.fromScene(room,.04)
const pixels=new Uint16Array(target.width*target.height*4)
renderer.readRenderTargetPixels(target,0,0,target.width,target.height,pixels)
if(!pixels.some(value=>value>0))throw new Error('Lighting capture is empty')
const size=new Uint32Array([target.width,target.height])
const stream=new Blob([size,pixels]).stream().pipeThrough(new CompressionStream('gzip'))
const blob=await new Response(stream).blob()
const link=document.querySelector('a')
link.href=URL.createObjectURL(blob);link.download='studio-light.bin.gz'
link.textContent='Download studio lighting'
document.querySelector('p').textContent=target.width+' × '+target.height+' / '+blob.size+' compressed bytes / '+target.texture.colorSpace
target.dispose();room.dispose();pmrem.dispose();renderer.dispose()
`},bundle:true,format:'esm',outfile:'dist/bake-lighting.js'})
await writeFile('dist/bake-lighting.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Canopy lighting capture</title></head><body><h1>Studio lighting</h1><p>Preparing the original room environment.</p><a>Preparing capture</a><script type="module" src="bake-lighting.js"></script></body></html>')
