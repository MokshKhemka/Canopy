import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function createTextTexture(text,color='#dce6bd',size=50){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font=`600 ${size/2}px Arial`;ctx.fillText(text,256,64)
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace
  return texture
}

export async function loadCompressedAsset(url){
  const response=await fetch(url)
  if(!response.ok)throw new Error(`Could not load ${url}`)
  const buffer=await response.arrayBuffer(),bytes=new Uint8Array(buffer)
  if(bytes[0]!==0x1f||bytes[1]!==0x8b)return buffer
  const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}

// Keep input and paint responsive while the model is prepared behind its poster.
export function yieldToBrowser(){
  return globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(resolve=>setTimeout(resolve,0))
}

export function createFrameProfiler(){
  if(!new URLSearchParams(location.search).has('profile'))return {ready(){},frame(){}}
  const output=document.createElement('output');output.id='render-performance';output.hidden=true;document.body.append(output)
  const samples=[],cpu=[],calls=[],longTasks=[]
  let readyMs=0,firstPaintMs=0,last=0,published=0,total=0
  if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
    new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(entry=>Math.round(entry.duration)))).observe({type:'longtask',buffered:true})
  }
  const percentile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.floor((values.length-1)*p)]??0
  const round=value=>Math.round(value*10)/10
  return {
    ready(){readyMs=round(performance.now());firstPaintMs=round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime??0)},
    frame(time,renderMs,drawCalls,progress,target){
      if(last){
        samples.push(time-last);cpu.push(renderMs);calls.push(drawCalls);total++
        if(samples.length>600){samples.shift();cpu.shift();calls.shift()}
      }
      last=time
      if(time-published<500||!samples.length)return
      published=time
      const recent=samples.slice(-180),recentCpu=cpu.slice(-180)
      output.dataset.stats=JSON.stringify({firstPaintMs,readyMs,progress,target,samples:total,fps:round(1000/(recent.reduce((a,b)=>a+b,0)/recent.length)),frameP50:round(percentile(recent,.5)),frameP95:round(percentile(recent,.95)),cpuP50:round(percentile(recentCpu,.5)),cpuP95:round(percentile(recentCpu,.95)),slowFrames:recent.filter(v=>v>25).length,drawCalls:Math.round(percentile(calls.slice(-180),.5)),longTasks})
    },
  }
}

// Components keep their independent motion; static meshes inside each component
// share one draw call per material rather than one per pin, trace or solar line.
export async function batchComponentMeshes(parts){
  for(const part of Object.values(parts)){
    part.updateWorldMatrix(true,true)
    const inverse=new THREE.Matrix4().copy(part.matrixWorld).invert()
    const buckets=new Map()
    part.traverse(mesh=>{
      if(!mesh.isMesh||mesh.isInstancedMesh||Array.isArray(mesh.material)||mesh.material.transparent)return
      const key=mesh.material.uuid
      if(!buckets.has(key))buckets.set(key,{material:mesh.material,meshes:[]})
      buckets.get(key).meshes.push(mesh)
    })
    for(const {material,meshes} of buckets.values()){
      if(meshes.length<2)continue
      const geometries=meshes.map(mesh=>{
        const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()
        geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld))
        for(const name of Object.keys(geometry.attributes))if(!['position','normal','uv'].includes(name))geometry.deleteAttribute(name)
        if(!geometry.getAttribute('normal'))geometry.computeVertexNormals()
        if(!geometry.getAttribute('uv'))geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count*2),2))
        geometry.clearGroups()
        return geometry
      })
      const geometry=mergeGeometries(geometries,false)
      if(geometry){
        geometry.computeBoundingSphere()
        const merged=new THREE.Mesh(geometry,material)
        merged.name='Batched component detail'
        meshes.forEach(mesh=>mesh.removeFromParent())
        part.add(merged)
      }
      geometries.forEach(g=>g.dispose())
    }
    await yieldToBrowser()
  }
}
