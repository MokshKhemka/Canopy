import * as THREE from 'three'
import { yieldToBrowser } from './render-utils.js'

export function surfaceTexture() {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(256,256)
  let seed=53
  for(let i=0;i<pixels.data.length;i+=4){seed=Math.imul(seed,1664525)+1013904223|0;const v=125+((seed>>>24)%30);pixels.data.set([v,v,v,255],i)}
  ctx.putImageData(pixels,0,0)
  const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(8,10)
  return texture
}

function rect(w,h,r){
  const s=new THREE.Shape(),x=-w/2,y=-h/2
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y)
  return s
}
function extrude(shape,depth,material){return new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:2,steps:1,curveSegments:16}),material)}

export async function detailDevice(group,parts,{box,cylinder,line,torus,print,screw},mat){
  for(const name of ['gasket','microphones','chassis','radioBoard','powerBoard','memory','fasteners']){parts[name]=new THREE.Group();group.add(parts[name])}
  const {gasket,microphones,chassis,radioBoard,powerBoard,memory,fasteners}=parts
  const cream=new THREE.MeshStandardMaterial({color:0xd5d5bd,roughness:.63})
  const solder=new THREE.MeshStandardMaterial({color:0xb8c1b8,roughness:.22,metalness:.94})
  const copper=new THREE.MeshStandardMaterial({color:0xb4814b,roughness:.34,metalness:.85})
  const darkPcb=new THREE.MeshPhysicalMaterial({color:0x103a2e,roughness:.4,metalness:.13,clearcoat:.28})

  const seal=rect(1.98,2.72,.17);seal.holes.push(rect(1.8,2.54,.12))
  const gasketMesh=extrude(seal,.035,mat.rubber);gasketMesh.position.set(0,-.12,.36);gasket.add(gasketMesh)

  // Stamped aluminium carrier with actual cut-outs and raised stand-offs.
  const plate=rect(1.7,2.38,.09)
  for(let row=0;row<5;row++)for(let col=0;col<4;col++){
    const hole=new THREE.Path();hole.absellipse(-.54+col*.36,-.7+row*.34,.09,.065,0,Math.PI*2,true);plate.holes.push(hole)
  }
  const tray=extrude(plate,.04,mat.metal);tray.position.set(0,-.12,-.14);chassis.add(tray)
  for(const x of [-.72,.72])for(const y of [-1.12,.86]){
    cylinder(chassis,.055,.18,mat.gold,x,y,-.01);cylinder(chassis,.021,.19,mat.black,x,y,0)
  }
  box(chassis,.07,2.2,.17,mat.metal,-.84,-.12,-.035,.018)
  box(chassis,.07,2.2,.17,mat.metal,.84,-.12,-.035,.018)
  await yieldToBrowser()

  // Dedicated two-channel acoustic daughterboard and its folded flex ribbon.
  box(microphones,1.38,.55,.045,darkPcb,0,.61,.34,.035)
  for(const x of [-.45,.45]){
    box(microphones,.245,.185,.075,mat.metal,x,.65,.4,.022)
    cylinder(microphones,.028,.009,mat.black,x,.65,.443)
    for(let i=0;i<3;i++)box(microphones,.035,.024,.012,solder,x-.075+i*.075,.52,.386,.004)
  }
  print(microphones,'L     ·     ACOUSTIC ARRAY     ·     R',1.23,.13,0,.79,.369,'#b9cba9',48)
  for(const x of [-.61,.61])screw(microphones,x,.42,.38,true)
  const ribbonCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.33,.31),new THREE.Vector3(0,.16,.47),new THREE.Vector3(0,-.1,.46),new THREE.Vector3(0,-.2,.29)])
  const ribbonPos=[],ribbonUv=[],ribbonIdx=[]
  for(let i=0;i<=24;i++){
    const v=ribbonCurve.getPoint(i/24)
    ribbonPos.push(v.x-.09,v.y,v.z,v.x+.09,v.y,v.z);ribbonUv.push(0,i/24,1,i/24)
    if(i<24){const k=i*2;ribbonIdx.push(k,k+1,k+2,k+1,k+3,k+2)}
  }
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(ribbonPos,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(ribbonUv,2));rg.setIndex(ribbonIdx);rg.computeVertexNormals()
  const ribbon=new THREE.Mesh(rg,new THREE.MeshPhysicalMaterial({color:0xa56d32,side:THREE.DoubleSide,metalness:.3,roughness:.46}));microphones.add(ribbon)
  for(let i=0;i<6;i++)line(microphones,ribbonCurve.getPoints(24).map(v=>[v.x-.065+i*.026,v.y,v.z+.004]),copper,.002)
  box(microphones,.25,.075,.085,cream,0,-.2,.36,.01)
  await yieldToBrowser()

  // A separate shielded radio card, gold RF pads and a real coax lead.
  box(radioBoard,1.05,.62,.045,darkPcb,.07,-.38,.29,.025)
  box(radioBoard,.65,.4,.075,mat.metal,-.03,-.36,.35,.025)
  print(radioBoard,'SX1262',.62,.16,-.03,-.34,.392,'#3e463e',97)
  print(radioBoard,'LoRa',.46,.12,-.03,-.48,.392,'#626958',76)
  for(let i=0;i<10;i++)box(radioBoard,.032,.06,.012,mat.gold,-.35+i*.085,-.72,.323,.002)
  cylinder(radioBoard,.065,.045,mat.gold,.5,-.17,.35)
  line(radioBoard,[[.5,-.17,.37],[.74,-.01,.48],[.91,.27,.5],[.88,.57,.36]],mat.black,.018)
  cylinder(radioBoard,.035,.045,mat.gold,.88,.57,.36)
  for(let i=0;i<5;i++)box(radioBoard,.035,.065,.03,i%2?solder:mat.black,.44,-.33-i*.07,.34,.004)

  // Power regulation has its own PCB, wound inductor, capacitors and USB-C.
  box(powerBoard,1.15,.63,.045,darkPcb,0,-.68,.02,.025)
  box(powerBoard,.25,.23,.13,mat.black,-.24,-.62,.1,.025)
  torus(powerBoard,.075,.013,copper,-.24,-.62,.175)
  for(let i=0;i<3;i++){
    cylinder(powerBoard,.067,.15,mat.black,.18+i*.16,-.57,.12)
    cylinder(powerBoard,.06,.009,solder,.18+i*.16,-.57,.201)
    box(powerBoard,.06,.009,.003,mat.black,.18+i*.16,-.57,.207,.001)
  }
  box(powerBoard,.31,.2,.055,mat.black,.15,-.82,.078,.015)
  for(let i=0;i<6;i++){
    box(powerBoard,.017,.06,.012,solder,.03+i*.048,-.95,.06,.002)
    box(powerBoard,.017,.06,.012,solder,.03+i*.048,-.69,.06,.002)
  }
  box(powerBoard,.34,.14,.18,mat.metal,-.29,-.97,.105,.045)
  box(powerBoard,.275,.088,.009,mat.black,-.29,-.97,.2,.03)
  box(powerBoard,.2,.016,.012,cream,-.29,-.97,.21,.006)
  for(let i=0;i<7;i++)box(powerBoard,.012,.023,.006,mat.gold,-.38+i*.03,-.975,.219,.002)
  print(powerBoard,'SOLAR / POWER',.93,.14,0,-.43,.053,'#b9cba9',53)
  line(powerBoard,[[-.49,-.54,.09],[-.68,-.46,.18],[-.7,-.21,.25],[-.55,-.07,.28]],mat.orange,.014)
  line(powerBoard,[[-.43,-.54,.09],[-.6,-.45,.18],[-.62,-.2,.24],[-.5,-.07,.28]],mat.black,.014)
  await yieldToBrowser()

  // Removable flash card and spring-loaded metal slot.
  box(memory,.57,.52,.06,mat.metal,.41,.15,.28,.018)
  box(memory,.49,.4,.06,mat.black,.41,.22,.32,.015)
  box(memory,.42,.33,.045,mat.black,.41,.4,.32,.025)
  print(memory,'microSD',.44,.13,.41,.43,.345,'#cbd1c7',75)
  print(memory,'LOCAL BUFFER',.45,.12,.41,.3,.345,'#9aa899',43)
  for(let i=0;i<7;i++)box(memory,.033,.1,.008,mat.gold,.24+i*.054,.06,.325,.002)
  for(const x of [.17,.65])box(memory,.04,.22,.08,solder,x,.15,.29,.008)

  // Tiny passives, connectors and a second IC fill the controller's usable space.
  for(let i=0;i<26;i++){
    const x=-.64+(i%7)*.095,y=-.24-Math.floor(i/7)*.12
    box(parts.board,.044,.065,.025,i%5?mat.black:cream,x,y,.249,.004)
    box(parts.board,.048,.012,.029,solder,x,y-.035,.25,.002)
    box(parts.board,.048,.012,.029,solder,x,y+.035,.25,.002)
  }
  box(parts.board,.34,.25,.05,mat.black,.35,-.65,.26,.008)
  print(parts.board,'PSRAM',.37,.11,.35,-.65,.288,'#a8b2a0',82)
  for(let i=0;i<8;i++){
    box(parts.board,.018,.055,.018,solder,.2+i*.043,-.81,.25,.002)
    box(parts.board,.018,.055,.018,solder,.2+i*.043,-.49,.25,.002)
  }
  for(let i=0;i<9;i++){
    cylinder(parts.board,.018,.009,mat.gold,-.6+i*.15,.91,.229, 'z',12)
    torus(parts.board,.025,.004,solder,-.6+i*.15,.91,.232)
  }
  box(parts.board,.41,.12,.08,cream,-.31,-.81,.28,.01)
  for(let i=0;i<5;i++)box(parts.board,.02,.045,.015,mat.gold,-.46+i*.075,-.81,.33,.002)
  // Copper edges and silkscreen registration marks reveal the board thickness.
  box(parts.board,1.54,.009,.075,copper,0,1.097,.18,.002)
  box(parts.board,.009,1.88,.075,copper,-.807,.13,.18,.002)
  print(parts.board,'CN / REV.03',.57,.15,-.42,.83,.223,'#cad1b7',70)
  await yieldToBrowser()

  // Independent enclosure screws withdraw before the faceplate moves.
  for(const x of [-.78,.78])for(const y of [-1.27,1.03]){
    screw(fasteners,x,y,.66)
    cylinder(fasteners,.018,.15,solder,x,y,.58,'z',16)
    for(let i=0;i<5;i++)torus(fasteners,.02,.003,solder,x,y,.515+i*.02)
  }
}
