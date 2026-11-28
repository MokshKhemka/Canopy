import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {surfaceTexture} from './device-detail.js'
import { createFrameProfiler, createTextTexture, loadCompressedAsset, yieldToBrowser } from './render-utils.js'
import { createPoseSampler, followProgress, separationTravel, smoothProgress, createPanelPresenter, presentStoryPanels, scrollPageTo } from './motion.js'

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = THREE.MathUtils.lerp
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const root = document.documentElement
const stage = document.querySelector('.stage')
const track = document.querySelector('.scroll-story')
const canvas = document.querySelector('#scene')
const profiler=createFrameProfiler()
let renderer
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
} catch (error) {
  document.querySelector('.fallback').hidden = false
  throw error
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5))
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.02
renderer.setClearColor(0x000000,0)
renderer.info.autoReset=false
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(31, 1, .1, 40)
camera.position.set(0, .15, 12)
camera.lookAt(0, .15, 0)
const [modelBuffer,lightingBuffer]=await Promise.all([
  loadCompressedAsset('assets/veridian.glb.gz'),
  loadCompressedAsset('assets/studio-light.bin.gz'),
])
const lightingSize=new Uint32Array(lightingBuffer,0,2)
const lighting=new THREE.DataTexture(new Uint16Array(lightingBuffer,8),lightingSize[0],lightingSize[1],THREE.RGBAFormat,THREE.HalfFloatType)
lighting.mapping=THREE.CubeUVReflectionMapping
lighting.colorSpace=THREE.LinearSRGBColorSpace
lighting.minFilter=lighting.magFilter=THREE.LinearFilter
lighting.generateMipmaps=false
lighting.needsUpdate=true
scene.environment=lighting
scene.environmentIntensity=.95
scene.add(new THREE.HemisphereLight(0xf9faf6, 0x26302c, .65))
const key = new THREE.DirectionalLight(0xfff6e8, 3.0)
key.position.set(-3, 6, 5); scene.add(key)
const rim = new THREE.DirectionalLight(0xe7f1ff, 4.0)
rim.position.set(4, 3, -4); scene.add(rim)
const fill = new THREE.DirectionalLight(0xf7fff5, .85)
fill.position.set(-4, -2, 4); scene.add(fill)


const forestImage=document.querySelector('#forest-scene')
const nightBackground=document.querySelector('.background-night')
const mossBackground=document.querySelector('.background-moss')
const progressBar=document.querySelector('.chapter-line i')

const gltf=await new GLTFLoader().parseAsync(modelBuffer,'')
const node=gltf.scene.getObjectByName('Veridian')
const parts=Object.fromEntries(node.children.map(part=>[part.name,part]))
const mat={}
let bumpTexture
node.traverse(mesh=>{
  if(!mesh.isMesh)return
  const material=mesh.material
  if(material.userData.print&&!material.map)material.map=createTextTexture(...material.userData.print)
  if(material.userData.surface){bumpTexture??=surfaceTexture();material.bumpMap=bumpTexture;material.bumpScale=.003}
  if(material.name==='led')mat.led=material
})
const pivot=new THREE.Group();pivot.add(node);scene.add(pivot)
const basePositions = Object.fromEntries(Object.entries(parts).map(([k,p])=>[k,p.position.clone()]))
const exploded = {
  cover: new THREE.Vector3(-3.8,-.1,1.5),
  board: new THREE.Vector3(-.8,.1,.9),
  power: new THREE.Vector3(.25,-1.35,.3),
  rear: new THREE.Vector3(4.35,-.15,-1.2),
  solar: new THREE.Vector3(-2.15,.48,-.2),
  radio: new THREE.Vector3(4.0,.4,.2),
  gasket:new THREE.Vector3(-2.2,.1,.5),
  microphones:new THREE.Vector3(-.55,1.25,.6),
  chassis:new THREE.Vector3(2.9,.1,-.7),
  radioBoard:new THREE.Vector3(1.7,1.65,.7),
  powerBoard:new THREE.Vector3(1.85,-1.1,.8),
  memory:new THREE.Vector3(.45,1.75,1.1),
  fasteners:new THREE.Vector3(-3.7,-.8,2.2),
}
const mobileExploded = {
  cover: new THREE.Vector3(-2.1,.1,1.0),
  board: new THREE.Vector3(-.1,.2,1.1),
  power: new THREE.Vector3(-.6,-1.6,.4),
  rear: new THREE.Vector3(2.35,.0,-.6),
  solar: new THREE.Vector3(-1.8,.4,-.15),
  radio: new THREE.Vector3(2.45,.2,.5),
  gasket:new THREE.Vector3(-1.2,.1,.4),
  microphones:new THREE.Vector3(-.6,1.2,.7),
  chassis:new THREE.Vector3(1.5,.0,-.4),
  radioBoard:new THREE.Vector3(1.1,1.65,.7),
  powerBoard:new THREE.Vector3(1.25,-1.45,.9),
  memory:new THREE.Vector3(.1,1.55,1.1),
  fasteners:new THREE.Vector3(-2.25,-1.3,1.6),
}

// A soft, transparent contact shadow follows the hovering device.
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128
const sc=shadowCanvas.getContext('2d');const grad=sc.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'rgba(16,29,17,.25)');grad.addColorStop(.4,'rgba(16,29,17,.12)');grad.addColorStop(1,'rgba(16,29,17,0)')
sc.fillStyle=grad;sc.fillRect(0,0,128,128)
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4,1.25),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}))
shadow.position.set(0,-2.3,-.2);scene.add(shadow)


// Labels are projected from moving 3D anchors so they stay attached to each part.
const labelLayer=document.querySelector('.annotations')
const labelData=[
  {part:'cover',title:'WEATHER SHELL',detail:'Moulded enclosure · Acoustic ports',anchor:[0,-1.32,.6],above:false},
  {part:'board',title:'LOCAL INTELLIGENCE',detail:'ESP32-S3 · PSRAM · Edge processing',anchor:[0,-.98,.2],above:false},
  {part:'power',title:'ENERGY STORAGE',detail:'Rechargeable lithium-ion cells',anchor:[0,-1.25,.2],above:false},
  {part:'chassis',title:'ALUMINIUM CARRIER',detail:'Stand-offs · Serviceable chassis',anchor:[0,-1.35,0],above:false},
  {part:'microphones',title:'ACOUSTIC ARRAY',detail:'Dual MEMS · Flex connection',anchor:[0,.92,.3],above:true},
  {part:'radioBoard',title:'LORAWAN RADIO',detail:'SX1262 · Shielded RF module',anchor:[0,-.08,.3],above:true},
  {part:'powerBoard',title:'POWER MANAGEMENT',detail:'Solar charging · Regulation · USB-C',anchor:[0,-.97,.2],above:false},
  {part:'memory',title:'LOCAL BUFFER',detail:'Removable flash storage',anchor:[.4,.68,.3],above:true},
]
labelData.forEach(l=>{const el=document.createElement('div');el.className='annotation'+(l.above?' is-above':'');const title=document.createElement('span');title.className='annotation-title';title.textContent=l.title;const detail=document.createElement('span');detail.className='annotation-detail';detail.textContent=l.detail;el.append(title,detail);labelLayer.append(el);l.el=el;l.point=new THREE.Vector3(...l.anchor);l.projected=new THREE.Vector3();l.opacity=''})

const panels=Object.fromEntries([...document.querySelectorAll('[data-panel]')].map(el=>[el.dataset.panel,el]))
const panel=createPanelPresenter(panels)
for(let i=0;i<27;i++){const bar=document.createElement('i');bar.style.setProperty('--h',`${5+(Math.sin(i*.7)*.5+.5)*20}px`);bar.style.setProperty('--d',`${.4+(i%6)*.17}s`);document.querySelector('.meter-bars').append(bar)}
const rings=document.querySelector('.sound-rings')
const chapter=document.querySelector('.chapter-current')
const status=document.querySelector('.status-text')
let width=innerWidth,height=innerHeight,mobile=false,target=0,p=0,mouseX=0,mouseY=0,mx=0,my=0,last=0,active=true
const scrollMotion={value:0,velocity:0}

const desktopPoses=[
  {p:0,x:1.75,y:-.08,z:0,rx:-.14,ry:-.48,rz:-.16,s:.95,dist:11.5},
  {p:.12,x:1.85,y:-.06,z:0,rx:.04,ry:.66,rz:.16,s:.98,dist:11.5},
  {p:.24,x:2.05,y:-.04,z:0,rx:-.13,ry:-.62,rz:.06,s:1.08,dist:11.8},
  {p:.34,x:.55,y:-.22,z:0,rx:.18,ry:-.74,rz:-.04,s:.94,dist:12.5},
  {p:.415,x:.35,y:-.35,z:0,rx:.15,ry:-.4,rz:.025,s:.95,dist:13.4},
  {p:.505,x:0,y:-.35,z:0,rx:.08,ry:-.3,rz:.025,s:.82,dist:15.2},
  {p:.565,x:0,y:-.32,z:0,rx:.025,ry:.02,rz:0,s:.84,dist:15.0},
  {p:.62,x:0,y:-.35,z:0,rx:-.035,ry:.28,rz:-.035,s:.82,dist:14.9},
  {p:.76,x:-2.1,y:-.12,z:0,rx:-.15,ry:.6,rz:-.11,s:1.05,dist:11.8},
  {p:.85,x:-1.8,y:-.16,z:0,rx:.04,ry:-.25,rz:.07,s:.95,dist:12},
  {p:1,x:2.05,y:-.15,z:0,rx:-.08,ry:-.4,rz:.07,s:1.06,dist:12.3},
]
const mobilePoses=[
  {p:0,x:0,y:-.95,z:0,rx:-.1,ry:-.5,rz:-.13,s:.72,dist:13},
  {p:.12,x:0,y:-.95,z:0,rx:.02,ry:.48,rz:.09,s:.74,dist:13},
  {p:.24,x:.65,y:-1.2,z:0,rx:-.1,ry:-.5,rz:.04,s:.79,dist:13.2},
  {p:.34,x:0,y:-.8,z:0,rx:.12,ry:-.4,rz:0,s:.7,dist:15},
  {p:.505,x:0,y:-.65,z:0,rx:.08,ry:-.19,rz:0,s:.72,dist:20.8},
  {p:.565,x:0,y:-.65,z:0,rx:.04,ry:0,rz:0,s:.73,dist:20.8},
  {p:.62,x:0,y:-.65,z:0,rx:.015,ry:.15,rz:0,s:.72,dist:20.8},
  {p:.76,x:.5,y:-1.15,z:0,rx:-.1,ry:.45,rz:-.08,s:.74,dist:13.4},
  {p:.85,x:.5,y:-1.15,z:0,rx:-.1,ry:-.25,rz:0,s:.65,dist:13.8},
  {p:1,x:.65,y:-1.25,z:0,rx:-.08,ry:-.4,rz:.07,s:.76,dist:13.2},
]
const desktopSample=createPoseSampler(desktopPoses),mobileSample=createPoseSampler(mobilePoses)
const pose={}
const exteriorParts=new Set(['cover','rear','solar','radio','fasteners'])
// Release order, curved travel and final presentation angle for each assembly.
// Motion reverses along the same path when the viewer scrolls back.
const choreography={
  fasteners:{start:0,end:.42,arc:[-.16,.12,1.1],rotation:[0,0,Math.PI*4]},
  cover:{start:.075,end:.75,arc:[-.18,.26,.75],rotation:[-.09,-.4,-.055]},
  gasket:{start:.12,end:.79,arc:[-.1,.16,.4],rotation:[.025,-.18,.02]},
  solar:{start:.15,end:.86,arc:[-.18,.38,-.22],rotation:[-.12,-.06,.065]},
  microphones:{start:.18,end:.84,arc:[-.08,.32,.25],rotation:[.065,-.08,-.035]},
  board:{start:.22,end:.9,arc:[.05,.12,.42],rotation:[.02,.035,.025]},
  memory:{start:.28,end:.94,arc:[.14,.36,.2],rotation:[-.045,.12,.055]},
  radioBoard:{start:.32,end:.97,arc:[.12,.25,.27],rotation:[.035,-.1,-.035]},
  powerBoard:{start:.34,end:.98,arc:[.18,-.15,.34],rotation:[-.045,.08,.045]},
  radio:{start:.36,end:.98,arc:[.22,.22,.22],rotation:[.035,-.045,.02]},
  power:{start:.38,end:1,arc:[.1,-.26,.22],rotation:[-.045,-.07,-.035]},
  chassis:{start:.4,end:1,arc:[.08,.14,-.24],rotation:[-.035,.19,.015]},
  rear:{start:.43,end:1,arc:[.12,.12,-.45],rotation:[.065,.35,.035]},
}
const partMotion=Object.entries(parts).map(([name,part],index)=>({
  name,part,index,external:exteriorParts.has(name),...choreography[name],
}))
const rootValues=new Map()
let scrollTop=0,scrollSpan=1,ready=false,readyAt=0,raf=0,bank=0,animationTime=0,lastExploded=-1,lastChapter='',lastStatus='',lastTone='',lastNight='',lastMoss='',lastProgress='',lastForestOpacity='',resizePending=false

function schedule(){
  if(ready&&active&&!raf)raf=requestAnimationFrame(frame)
}
function readScroll(){
  target=clamp((window.scrollY-scrollTop)/scrollSpan)
  root.classList.toggle('past-story',window.scrollY>=scrollTop+scrollSpan)
  schedule()
}
function resize(){
  const nextWidth=stage.clientWidth,nextHeight=stage.clientHeight
  scrollTop=track.getBoundingClientRect().top+window.scrollY
  scrollSpan=Math.max(1,track.offsetHeight-nextHeight)
  if(nextWidth===width&&nextHeight===height&&renderer.domElement.width>1){readScroll();return}
  width=nextWidth;height=nextHeight;mobile=width<801
  const ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2200000/(width*height)))
  renderer.setPixelRatio(ratio)
  renderer.setSize(width,height,false)
  camera.aspect=width/height;camera.updateProjectionMatrix()
  readScroll()
}
addEventListener('resize',()=>{resizePending=true;schedule()},{passive:true})
addEventListener('scroll',readScroll,{passive:true})
addEventListener('pointermove',event=>{
  mouseX=event.clientX/width-.5;mouseY=event.clientY/height-.5
  schedule()
},{passive:true})
document.addEventListener('visibilitychange',()=>{
  active=!document.hidden
  if(!active){cancelAnimationFrame(raf);raf=0}else{last=0;schedule()}
})
addEventListener('pageshow',()=>{readScroll();if(ready){scrollMotion.value=p=target;scrollMotion.velocity=0;last=0;schedule()}})
document.querySelector('.replay').addEventListener('click',()=>scrollPageTo(0,{immediate:reduced}))

function setRoot(name,value){
  if(rootValues.get(name)===value)return
  rootValues.set(name,value);root.style.setProperty(name,value)
}
function animateParts(ex,t){
  if(ex===0&&lastExploded===0)return
  const internalVisible=ex>.006
  for(const {name,part,index,start,end,arc,rotation,external} of partMotion){
    part.visible=external||internalVisible
    const settled=smoothProgress(start,end,ex)
    const arcAmount=reduced?0:Math.sin(settled*Math.PI)**2*(mobile?.58:1)
    const amount=reduced?settled:separationTravel(settled)
    part.position.copy(basePositions[name]).addScaledVector((mobile?mobileExploded:exploded)[name],amount)
    part.position.x+=arc[0]*arcAmount
    part.position.y+=arc[1]*arcAmount+(reduced?0:Math.sin(t*.7+index*.61)*.012)*settled
    part.position.z+=arc[2]*arcAmount+(reduced?0:Math.cos(t*.6+index*.47)*.016)*settled
    part.rotation.set(rotation[0]*amount+(reduced?0:Math.sin(t*.55+index*.7)*.012)*settled,rotation[1]*amount,rotation[2]*amount)
  }
  lastExploded=ex
}
function updateScene(t){
  ;(mobile?mobileSample:desktopSample)(p,pose)
  const opening=1-smooth(.12,.24,p)
  const openingX=mobile?pose.x:pose.x*(1+opening*(width/height/1.6-1))
  pivot.position.set(openingX,pose.y+(reduced?0:Math.sin(t*.78)*.04),pose.z)
  pivot.rotation.set(pose.rx+(reduced?0:my*.055+Math.sin(t*.62)*.012),pose.ry+(reduced?0:mx*.12+Math.sin(t*.47)*.027+bank*.06),pose.rz+bank*.045)
  pivot.scale.setScalar(pose.s)
  camera.position.set(reduced?0:Math.sin(p*Math.PI*3)*.1+mx*.06,.15+(reduced?0:Math.sin(p*Math.PI*2)*.09+my*.025),pose.dist)
  camera.lookAt(0,.15,0)
  const ex=clamp((p-.325)/.18)*(1-smoothProgress(.625,.73,p))
  animateParts(ex,t)
  const night=smooth(.31,.395,p),moss=smooth(.12,.25,p)
  // Animate the affected layers directly. Inherited custom properties on the
  // document would invalidate styles throughout the page on every scroll frame.
  const nightOpacity=night.toFixed(3),mossOpacity=moss.toFixed(3),progress=p.toFixed(4)
  if(nightOpacity!==lastNight){nightBackground.style.opacity=nightOpacity;lastNight=nightOpacity}
  if(mossOpacity!==lastMoss){mossBackground.style.opacity=mossOpacity;lastMoss=mossOpacity}
  if(progress!==lastProgress){progressBar.style.transform='scaleX('+progress+')';lastProgress=progress}
  const forestOpacity=((mobile?.2:.22)-night*(mobile?.025:.03)).toFixed(3)
  if(forestOpacity!==lastForestOpacity){forestImage.style.opacity=forestOpacity;lastForestOpacity=forestOpacity}
  setRoot('--contrast',night>.5?'#e5e9d4':'#25362b')
  const tone=p>.7?'alert':'normal'
  if(tone!==lastTone){mat.led.color.setHex(tone==='alert'?0xe9a252:0xc7df8c);lastTone=tone}
  shadow.position.x=pivot.position.x;shadow.material.opacity=(1-night)*(.8-ex*.6);shadow.scale.setScalar(pose.s)
  presentStoryPanels(p,panel)
  rings.style.opacity=(smooth(.16,.22,p)*(1-smooth(.31,.35,p))*.55).toFixed(3)
  rings.style.transform='translate(-50%,-50%) scale('+(1+Math.sin(t*.8)*.025).toFixed(4)+')'
  const chapterText='0'+(p<.15?1:p<.33?2:p<.7?3:p<.88?4:5)
  if(chapterText!==lastChapter){chapter.textContent=chapterText;lastChapter=chapterText}
  const statusText=p<.33?'FIELD NODE / 001':p<.7?'HARDWARE, UNPACKED':p<.88?'SENDING AN ECOLOGICAL SIGNAL':'A LIVING NETWORK'
  if(statusText!==lastStatus){status.textContent=statusText;lastStatus=statusText}
  // A composited image retains the exact forest without a second WebGL context.
  forestImage.style.transform='translate3d('+((reduced?0:mx*9)+Math.sin(p*Math.PI)*10).toFixed(1)+'px,'+(-p*10).toFixed(1)+'px,0) scale(1.04)'
  const labelAlpha=smoothProgress(.78,.98,ex)*(1-smooth(.65,.7,p))
  if(labelAlpha>.01){pivot.updateMatrixWorld(true);camera.updateMatrixWorld()}
  labelData.forEach((label,index)=>{
    const opacity=(labelAlpha*(mobile&&![1,2,5,6].includes(index)?0:1)).toFixed(3)
    if(opacity!==label.opacity){label.el.style.opacity=opacity;label.opacity=opacity}
    if(Number(opacity)<.01)return
    label.projected.copy(label.point);parts[label.part].localToWorld(label.projected);label.projected.project(camera)
    const offset=mobile?30:57,x=(label.projected.x*.5+.5)*width,y=(-label.projected.y*.5+.5)*height+(label.above?-(mobile?32:57):offset)
    label.el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-50%)'
  })
}
function frame(time){
  raf=0
  if(!active||!ready)return
  const frameStarted=performance.now()
  if(resizePending){resizePending=false;resize()}
  // Read the current position on the first pass as well as on scroll events.
  target=clamp((window.scrollY-scrollTop)/scrollSpan)
  const dt=Math.min(.12,last?(time-last)/1000:1/60);last=time
  const damp=1-Math.exp(-dt*12)
  if(reduced){scrollMotion.value=p=target;scrollMotion.velocity=0}else p=followProgress(scrollMotion,target,dt)
  mx=reduced?0:mix(mx,mouseX,damp);my=reduced?0:mix(my,mouseY,damp)
  bank=reduced?0:mix(bank,clamp(scrollMotion.velocity*.22,-.35,.35),1-Math.exp(-dt*7))
  if(!reduced&&time-readyAt>300)animationTime+=dt
  updateScene(animationTime)
  renderer.info.reset()
  renderer.render(scene,camera)
  profiler.frame(time,performance.now()-frameStarted,renderer.info.render.calls,p,target)
  if(!reduced||p!==target||resizePending)schedule()
}
async function start(){
  // Establish the current scroll position before revealing the model. In
  // particular, browser scroll restoration must never animate from zero.
  width=0;height=0;resize();scrollMotion.value=p=target;scrollMotion.velocity=0;updateScene(0)
  // Submit the current frame immediately. A whole-model compilation promise
  // must never hold the opening animation behind a static loading image.
  renderer.render(scene,camera)
  // Promote a complete, current frame. Keep the poster underneath until the
  // canvas has been painted, even when the visitor scrolls during preparation.
  readScroll()
  lastExploded=-1;scrollMotion.value=p=target;scrollMotion.velocity=0;updateScene(0);renderer.render(scene,camera)
  profiler.ready()
  ready=true;readyAt=performance.now()
  // A restored teardown pose differs from the opening poster. Swap those
  // frames directly instead of briefly superimposing two different assemblies.
  root.classList.toggle('scene-restored',p>.08)
  root.classList.add('is-ready')
  dispatchEvent(new Event('canopy:scene-ready'))
  schedule()
  // Prepare the remaining materials one assembly at a time while the opening
  // model is already live and following the visitor's first scroll.
  requestAnimationFrame(()=>requestAnimationFrame(async()=>{
    try{
      for(const part of Object.values(parts)){
        await yieldToBrowser()
        await renderer.compileAsync(part,camera,scene)
      }
    }catch(error){console.warn('Veridian material warm-up was skipped',error)}
  }))
}
start().catch(error=>{
  console.error('Canopy renderer could not start',error)
  document.querySelector('.fallback').hidden=false
})
