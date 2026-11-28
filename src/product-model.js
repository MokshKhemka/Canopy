import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {detailDevice} from './device-detail.js'
import {buildProductExterior} from './product-exterior.js'
import {batchComponentMeshes,yieldToBrowser} from './render-utils.js'

// Build-time factory: browsers load the prepared mesh instead of rebuilding it.
export async function createProductModel({grilleGeometry,textTexture,surfaceTexture}){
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

for(const [name,material] of Object.entries(mat))material.name=name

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

const node=await createNode()
node.name='Veridian'
const parts=node.userData.parts
await batchComponentMeshes(parts)
for(const [name,part] of Object.entries(parts))part.name=name
delete node.userData.parts
return {node,parts,mat}
}
