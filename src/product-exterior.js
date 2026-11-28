import * as THREE from 'three'

function outline(w,h,r){
  const shape=new THREE.Shape(),x=-w/2,y=-h/2
  shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r)
  shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
  shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r)
  shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y)
  return shape
}

function panel(parent,w,h,r,depth,material,x,y,z,bevel=.015){
  const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(outline(w,h,r),{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,steps:1,curveSegments:16}),material)
  mesh.position.set(x,y,z);parent.add(mesh);return mesh
}

// Triangulate the perforated grille at build time, rather than blocking the
// browser's first paint while it works through hundreds of tiny cut-outs.
export function createAcousticGrilleGeometry(){
  const shape=outline(1.48,.5,.07)
  for(let row=0;row<9;row++)for(let col=0;col<30;col++){
    const x=-.681+col*.047+(row%2)*.0235,y=-.19+row*.047
    if(Math.abs(x)>.7)continue
    const hole=new THREE.Path();hole.absarc(x,y,.0125,0,Math.PI*2,true);shape.holes.push(hole)
  }
  return new THREE.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:false,curveSegments:7})
}

export function buildProductExterior(cover,solar,{box,cylinder,line,torus,print,screw},mat,grilleGeometry){
  const alloy=new THREE.MeshPhysicalMaterial({color:0x333e38,metalness:.72,roughness:.28,clearcoat:.24})
  const grilleMat=new THREE.MeshStandardMaterial({color:0x3b4740,metalness:.72,roughness:.38})
  const emblemMat=new THREE.MeshStandardMaterial({color:0xbbc6a3,metalness:.33,roughness:.48})
  const frontMat=mat.shell.clone();frontMat.color.setHex(0x354b3c);frontMat.roughness=.44;frontMat.clearcoat=.22

  // Continuous front shell with a tight reveal instead of stacked rectangular rims.
  panel(cover,2.04,2.82,.2,.18,alloy,0,-.12,.405,.025)
  panel(cover,1.94,2.72,.17,.027,mat.rubber,0,-.12,.594,.009)
  panel(cover,1.89,2.67,.15,.024,frontMat,0,-.12,.607,.017)

  // One recessed, perforated metal acoustic window houses the two MEMS channels.
  panel(cover,1.64,.66,.12,.018,mat.rubber,0,.65,.644,.012)
  panel(cover,1.5,.52,.08,.009,mat.black,0,.65,.664,.002)
  const grille=new THREE.Mesh(grilleGeometry,grilleMat)
  grille.position.set(0,.65,.684);cover.add(grille)
  box(cover,.032,.43,.015,alloy,0,.65,.704,.006)
  for(const x of [-.76,.76])for(const y of [.43,.87]){
    cylinder(cover,.015,.012,mat.metal,x,y,.696,'z',16)
    cylinder(cover,.005,.014,mat.black,x,y,.702,'z',10)
  }
  // The slim brow protects the acoustic opening and catches the studio rim light.
  box(cover,1.77,.055,.085,alloy,0,1.035,.666,.018)
  print(cover,'DUAL CHANNEL / PASSIVE ACOUSTICS',1.55,.12,0,1.16,.651,'#b2bfa4',47)

  // Small relief emblem, restrained lettering and a separate status strip.
  const leaf=new THREE.Shape()
  leaf.moveTo(-.13,-.09);leaf.bezierCurveTo(-.17,.06,.02,.22,.17,.18)
  leaf.bezierCurveTo(.18,.02,.02,-.14,-.13,-.09)
  const emblem=new THREE.Mesh(new THREE.ExtrudeGeometry(leaf,{depth:.005,bevelEnabled:false,curveSegments:24}),emblemMat)
  emblem.position.set(0,-.18,.654);cover.add(emblem)
  line(cover,[[-.16,-.31,.662],[-.07,-.22,.662],[.04,-.09,.662],[.12,.04,.662]],mat.shell,.006)
  print(cover,'canopy',1.28,.34,0,-.55,.657,'#dbe0c5',176)
  print(cover,'VERIDIAN / BIOACOUSTIC',1.28,.14,0,-.79,.657,'#b3c1a6',54)
  panel(cover,1.43,.14,.05,.01,mat.rubber,0,-1.12,.65,.004)
  cylinder(cover,.018,.012,mat.led,-.54,-1.12,.671,'z',20)
  print(cover,'FIELD READY',.64,.11,-.16,-1.12,.668,'#afbd9d',71)
  print(cover,'CANOPY / 01',.5,.1,.46,-1.12,.668,'#778b75',62)

  // Moulded corner protection wraps onto the sides rather than sitting on the face.
  for(const x of [-1,1])for(const y of [-1.36,1.12]){
    box(cover,.16,.27,.26,mat.rubber,x*.957,y,.464,.05)
    box(cover,.27,.12,.22,mat.rubber,x*.875,y+(y>0?.08:-.08),.46,.035)
    box(cover,.035,.17,.025,alloy,x*1.033,y,.536,.008)
  }
  // Service catches: metal pivots, a dark spring clip, and a small burnt-orange tab.
  for(const x of [-1,1])for(const y of [-.65,.39]){
    box(cover,.16,.28,.17,mat.black,x*1.036,y,.39,.035)
    box(cover,.11,.18,.05,alloy,x*1.073,y,.49,.022)
    cylinder(cover,.031,.15,mat.metal,x*1.07,y+.105,.43,'x',24)
    box(cover,.052,.12,.032,mat.orange,x*1.082,y-.025,.528,.01)
    line(cover,[[x*1.105,y-.07,.5],[x*1.118,y-.11,.5],[x*1.01,y-.13,.5]],mat.metal,.009)
  }

  // Twin articulated hinge brackets and a thin anodised solar frame.
  solar.position.set(0,1.64,-.015)
  for(const x of [-.38,.38]){
    box(solar,.115,.25,.37,alloy,x,-.13,0,.025)
    cylinder(solar,.109,.15,alloy,x,.015,0,'x',48)
    cylinder(solar,.057,.16,mat.metal,x,.015,0,'x',40)
  }
  cylinder(solar,.05,.88,mat.black,0,.015,0,'x',40)
  const solarPanel=new THREE.Group();solarPanel.rotation.x=.58;solarPanel.position.y=.17;solar.add(solarPanel)
  box(solarPanel,2.59,.075,1.58,alloy,0,0,0,.027)
  box(solarPanel,2.49,.019,1.48,mat.rubber,0,.045,0,.013)
  const cellMaterials=Array.from({length:6},(_,i)=>{
    const m=mat.solar.clone();m.color.setHex(0x102635);m.color.offsetHSL(i*.001,0,(i%3)*.006);m.envMapIntensity=1.15;return m
  })
  for(let x=0;x<6;x++)for(let z=0;z<3;z++){
    const cx=-1.025+x*.41,cz=-.475+z*.475
    box(solarPanel,.397,.011,.46,cellMaterials[x],cx,.061,cz,.011)
    for(let j=0;j<7;j++)box(solarPanel,.384,.001,.0012,mat.solarLine,cx,.0675,cz-.195+j*.064,.0003)
    for(const offset of [-.085,.085])box(solarPanel,.002,.0018,.45,mat.metal,cx+offset,.068,cz,.0005)
  }
  for(const x of [-1.23,1.23])for(const z of [-.715,.715])cylinder(solarPanel,.022,.009,mat.metal,x,.047,z,'y',24)
  // The underside remains designed when the scroll reveals the back of the panel.
  box(solarPanel,1.62,.07,.11,mat.rubber,0,-.062,.44,.02)
  box(solarPanel,.49,.08,.31,mat.black,0,-.079,-.15,.025)
  line(solarPanel,[[.18,-.11,-.12],[.44,-.16,-.1],[.5,-.18,.22],[.28,-.17,.45]],mat.black,.014)
  const underside=print(solarPanel,'CANOPY / SOLAR',1.1,.18,0,-.047,.13,'#81927e',69)
  underside.rotation.x=Math.PI/2
}
