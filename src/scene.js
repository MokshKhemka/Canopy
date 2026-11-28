import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { detailDevice, surfaceTexture } from './device-detail.js'
import { buildProductExterior } from './product-exterior.js'
import { createFrameProfiler, batchComponentMeshes, yieldToBrowser } from './render-utils.js'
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
const pmrem = new THREE.PMREMGenerator(renderer)
const environment = new RoomEnvironment()
scene.environment = pmrem.fromScene(environment, .04).texture
scene.environmentIntensity = .95
environment.dispose()
pmrem.dispose()
scene.add(new THREE.HemisphereLight(0xf9faf6, 0x26302c, .65))
const key = new THREE.DirectionalLight(0xfff6e8, 3.0)
key.position.set(-3, 6, 5); scene.add(key)
const rim = new THREE.DirectionalLight(0xe7f1ff, 4.0)
rim.position.set(4, 3, -4); scene.add(rim)
const fill = new THREE.DirectionalLight(0xf7fff5, .85)
fill.position.set(-4, -2, 4); scene.add(fill)

const mat = {
  shell: new THREE.MeshPhysicalMaterial({ color: 0x253b2d, roughness: .43, metalness: .06, clearcoat: .25, clearcoatRoughness: .29, bumpMap:surfaceTexture(),bumpScale:.003 }),
  edge: new THREE.MeshPhysicalMaterial({ color: 0x283a2e, roughness: .27, metalness: .36,clearcoat:.3 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x15241e, roughness: .79 }),
  black: new THREE.MeshStandardMaterial({ color: 0x09110f, roughness: .56, metalness: .15 }),
  orange: new THREE.MeshPhysicalMaterial({ color: 0xaa512a, roughness: .3, metalness: .15, clearcoat: .45 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xb59c56, roughness: .26, metalness: .8 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xaeb9b2, roughness: .21, metalness: .94 }),
  pcb: new THREE.MeshStandardMaterial({ color: 0x174c35, roughness: .47, metalness: .25 }),
  trace: new THREE.MeshStandardMaterial({ color: 0x769b63, roughness: .5, metalness: .45 }),
  solar: new THREE.MeshPhysicalMaterial({ color: 0x102332, roughness: .13, metalness: .33, clearcoat: 1, clearcoatRoughness: .06 }),
  solarLine: new THREE.MeshStandardMaterial({ color: 0x5e7779, roughness: .3, metalness: .7 }),
  battery: new THREE.MeshPhysicalMaterial({ color: 0x27545b, roughness: .25, metalness: .3, clearcoat: .5 }),
  led: new THREE.MeshBasicMaterial({ color: 0xc7df8c }),
}

const forestImage=document.querySelector('#forest-scene')
const nightBackground=document.querySelector('.background-night')
const mossBackground=document.querySelector('.background-moss')
const progressBar=document.querySelector('.chapter-line i')

function rounded(w, h, d, radius = .05) { return new RoundedBoxGeometry(w, h, d, Math.min(w,h,d)<.08?1:3, Math.min(radius, Math.min(w, h, d) / 2)) }
function box(parent, w, h, d, material, x = 0, y = 0, z = 0, radius = .02) {
  const mesh = new THREE.Mesh(rounded(w, h, d, radius), material)
  mesh.position.set(x, y, z); parent.add(mesh); return mesh
}
function cylinder(parent, radius, length, material, x, y, z, axis = 'z', segments = 40) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length,Math.min(segments,radius<.04?12:radius<.1?24:40)), material)
  if (axis === 'z') mesh.rotation.x = Math.PI / 2
  if (axis === 'x') mesh.rotation.z = Math.PI / 2
  mesh.position.set(x, y, z); parent.add(mesh); return mesh
}
function torus(parent, radius, tube, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6,radius<.04?16:40), material)
  mesh.position.set(x, y, z); parent.add(mesh); return mesh
}
function line(parent, points, material, radius = .008) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, radius, 6, false), material)
  parent.add(mesh); return mesh
}
function screw(parent, x, y, z, small = false) {
  const r = small ? .027 : .05
  cylinder(parent, r, .026, mat.metal, x, y, z)
  torus(parent,r*.78,r*.055,mat.edge,x,y,z+.015)
  const socket=new THREE.Shape()
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6,rad=r*(i%2?.28:.47)
    const sx=Math.cos(angle)*rad,sy=Math.sin(angle)*rad
    i?socket.lineTo(sx,sy):socket.moveTo(sx,sy)
  }
  socket.closePath()
  const cutout=new THREE.Mesh(new THREE.ShapeGeometry(socket),mat.black);cutout.position.set(x,y,z+.016);parent.add(cutout)
}
function textTexture(text, color = '#dce6bd', size = 50) {
  const el = document.createElement('canvas'); el.width = 1024; el.height = 256
  const ctx = el.getContext('2d')
  ctx.clearRect(0, 0, el.width, el.height)
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = `600 ${size}px Arial`; ctx.fillText(text, 512, 128)
  const tex = new THREE.CanvasTexture(el); tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
function print(parent, text, w, h, x, y, z, color, size) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTexture(text, color, size), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }))
  mesh.position.set(x, y, z); parent.add(mesh); return mesh
}

async function createNode() {
  const group = new THREE.Group()
  const parts = {}
  for (const name of ['rear', 'power', 'board', 'cover', 'solar', 'radio']) { parts[name] = new THREE.Group(); group.add(parts[name]) }
  const {rear, power, board, cover, solar, radio} = parts

  // Rear shell: a recessed tray with a gasket, walls and screw bosses.
  box(rear, 2.02, 2.8, .23, mat.shell, 0, -.12, -.36, .11)
  box(rear, 1.77, 2.54, .08, mat.black, 0, -.12, -.21, .035)
  box(rear, .12, 2.5, .6, mat.shell, -.95, -.12, -.02, .045)
  box(rear, .12, 2.5, .6, mat.shell, .95, -.12, -.02, .045)
  box(rear, 1.86, .12, .6, mat.shell, 0, 1.22, -.02, .045)
  box(rear, 1.86, .12, .6, mat.shell, 0, -1.46, -.02, .045)
  for (const x of [-.82,.82]) for (const y of [-1.33,1.08]) {
    cylinder(rear, .09, .45, mat.edge, x, y, -.05)
    cylinder(rear, .035, .46, mat.black, x, y, -.04)
  }
  for (const y of [-.72,.56]) {
    box(rear, .23, .3, .12, mat.black, -1.06, y, -.27, .035)
    box(rear, .23, .3, .12, mat.black, 1.06, y, -.27, .035)
  }
  // Tree-mount rails sit behind the tray.
  box(rear, 1.35, .27, .14, mat.rubber, 0, -.85, -.54, .04)
  box(rear, 1.35, .27, .14, mat.rubber, 0, .65, -.54, .04)
  await yieldToBrowser()

  // A separate removable battery sled, with cylindrical cells and a short harness.
  box(power, 1.6, 1.22, .1, mat.black, 0, -.55, -.1, .035)
  for (const x of [-.42, .05, .52]) {
    cylinder(power, .205, 1.1, mat.battery, x, -.55, .09, 'y')
    cylinder(power, .16, .05, mat.metal, x, .02, .09, 'y')
    cylinder(power, .09, .035, mat.gold, x, .055, .09, 'y')
    box(power, .27, .05, .08, mat.black, x, -1.14, .1)
  }
  line(power, [[-.7,-.4,.18],[-.75,.18,.1],[-.5,.48,.12],[-.12,.5,.16]], mat.orange, .014)
  line(power, [[-.64,-.45,.16],[-.64,.11,.08],[-.45,.38,.1],[-.1,.39,.15]], mat.black, .014)

  // Circuit board and components. All pins and traces have physical thickness.
  box(board, 1.61, 1.95, .07, mat.pcb, 0, .13, .18, .035)
  for (const x of [-.68, .68]) for (const y of [-.71,.97]) screw(board,x,y,.231,true)
  box(board, .58, .57, .09, mat.black, -.12, .37, .275, .014)
  print(board, 'ESP32', .65, .2, -.12, .37, .323, '#b6c0a0', 74)
  print(board, 'S3', .42, .15, -.12, .19, .324, '#b6c0a0', 65)
  for (let i = 0; i < 10; i++) {
    const pos = -.36 + i * .053
    box(board,.015,.085,.025,mat.metal,pos,.704,.262,.003)
    box(board,.015,.085,.025,mat.metal,pos,.04,.262,.003)
    box(board,.085,.015,.025,mat.metal,-.45,.13 + i * .052,.262,.003)
    box(board,.085,.015,.025,mat.metal,.21,.13 + i * .052,.262,.003)
  }
  box(board,.45,.35,.06,mat.metal,.38,-.3,.262,.018)
  print(board,'SX1262',.54,.15,.38,-.3,.3,'#3b4d40',57)
  for(let i=0;i<13;i++) {
    const x=-.66+(i%5)*.08, y=-.18-Math.floor(i/5)*.18
    box(board,.045,.078,.035,i%4?mat.black:mat.gold,x,y,.25,.004)
  }
  for(let i=0;i<6;i++) {
    cylinder(board,.032,.065,mat.metal,.47+i%2*.13,.56+Math.floor(i/2)*.16,.27)
  }
  box(board,.34,.14,.1,mat.black,-.32,-.68,.28,.015)
  for(let i=0;i<5;i++)box(board,.015,.05,.02,mat.gold,-.44+i*.06,-.76,.27,.003)
  for(let i=0;i<7;i++) {
    line(board, [[-.65+i*.12,.83,.222],[-.65+i*.12,.76,.222],[-.5+i*.12,.7,.222]],mat.trace,.005)
    line(board, [[.08+i*.075,-.55,.222],[.08+i*.075,-.66,.222],[-.4+i*.08,-.77,.222]],mat.trace,.004)
  }
  print(board,'VERIDIAN // REV 01',1.1,.18,0,-.4,.229,'#b6c0a0',38)

  await yieldToBrowser()
  buildProductExterior(cover,solar,{box,cylinder,line,torus,print,screw},mat,grilleGeometry)
  await yieldToBrowser()
  // Radio antenna: flexible whip, gold SMA connector and mounting boss.
  box(radio,.16,.4,.35,mat.black,1.04,-.62,.02,.04)
  cylinder(radio,.09,.21,mat.gold,1.22,-.61,.02,'x')
  cylinder(radio,.09,.14,mat.black,1.36,-.55,.02,'y')
  cylinder(radio,.055,1.68,mat.black,1.36,.28,.02,'y')
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.055,16,12),mat.black);tip.position.set(1.36,1.12,.02);radio.add(tip)
  for(let i=0;i<5;i++)cylinder(radio,.073,.015,mat.rubber,1.36,-.39+i*.04,.02,'y')
  for(const x of [-.42,.05,.52]){
    const serial=print(power,'Li-ion 3.7V',.92,.14,x,-.55,.296,'#c8ded0',76);serial.rotation.z=Math.PI/2
    print(power,'+ ',.22,.12,x,-.1,.29,'#e4eddd',170)
  }
  await detailDevice(group,parts,{box,cylinder,line,torus,print,screw},mat)
  group.userData.parts=parts
  return group
}

const grilleResponse=await fetch('assets/acoustic-grille.bin')
if(!grilleResponse.ok)throw new Error('Could not load the acoustic grille')
const grilleBuffer=await grilleResponse.arrayBuffer(),grilleComponents=grilleBuffer.byteLength/8
const grilleGeometry=new THREE.BufferGeometry()
grilleGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(grilleBuffer,0,grilleComponents),3))
grilleGeometry.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(grilleBuffer,grilleComponents*4,grilleComponents),3))
const node = await createNode()
const pivot = new THREE.Group();pivot.add(node);scene.add(pivot)
const parts = node.userData.parts
await batchComponentMeshes(parts)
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
  {p:0,x:0,y:-.08,z:0,rx:-.14,ry:-.48,rz:-.16,s:1.04,dist:10.9},
  {p:.12,x:.2,y:-.06,z:0,rx:.04,ry:.66,rz:.16,s:1.04,dist:10.6},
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
  {p:0,x:0,y:-.4,z:0,rx:-.1,ry:-.5,rz:-.13,s:.85,dist:12.6},
  {p:.12,x:0,y:-.4,z:0,rx:.02,ry:.48,rz:.09,s:.84,dist:12.6},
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
  pivot.position.set(pose.x,pose.y+(reduced?0:Math.sin(t*.78)*.04),pose.z)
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
  const dt=Math.min(.12,last?(time-last)/1000:1/60);last=time
  const damp=1-Math.exp(-dt*12)
  if(reduced){scrollMotion.value=p=target;scrollMotion.velocity=0}else p=followProgress(scrollMotion,target,dt)
  mx=reduced?0:mix(mx,mouseX,damp);my=reduced?0:mix(my,mouseY,damp)
  bank=reduced?0:mix(bank,clamp(scrollMotion.velocity*.22,-.35,.35),1-Math.exp(-dt*7))
  if(!reduced&&time-readyAt>300)animationTime+=dt
  updateScene(animationTime)
  renderer.info.reset()
  renderer.render(scene,camera)
  profiler.frame(time,performance.now()-frameStarted,renderer.info.render.calls)
  if(!reduced||p!==target||resizePending)schedule()
}
async function start(){
  // Establish the current scroll position before revealing the model. In
  // particular, browser scroll restoration must never animate from zero.
  width=0;height=0;resize();scrollMotion.value=p=target;scrollMotion.velocity=0;updateScene(0)
  Object.values(parts).forEach(part=>part.visible=true)
  // Compile and upload all hardware while the static first-frame image is on
  // screen, including materials that are first exposed later in the teardown.
  await renderer.compileAsync(scene,camera)
  renderer.render(scene,camera)
  // Promote a complete, current frame. Keep the poster underneath until the
  // canvas has been painted, even when the visitor scrolls during preparation.
  await new Promise(requestAnimationFrame)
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
}
start().catch(error=>{
  console.error('Canopy renderer could not start',error)
  document.querySelector('.fallback').hidden=false
})
