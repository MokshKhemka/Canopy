import landPoints from './world-points.json'

const figure=document.querySelector('[data-team-globe]')
if(figure){
  const canvas=figure.querySelector('canvas'),context=canvas.getContext('2d')
  if(context){
    const radians=Math.PI/180
    const vector=(latitude,longitude)=>{
      const lat=latitude*radians,lon=longitude*radians
      return [Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)]
    }
    const land=landPoints.map(([lon,lat])=>vector(lat,lon))
    const places=JSON.parse(canvas.dataset.points).map(place=>vector(place.latitude,place.longitude))
    const labels=[...figure.querySelectorAll('[data-globe-label]')]
    const arcs=places.slice(1).map(destination=>{
      const origin=places[0]
      const angle=Math.acos(Math.max(-1,Math.min(1,origin.reduce((sum,value,i)=>sum+value*destination[i],0))))
      return Array.from({length:65},(_,i)=>{
        const t=i/64,height=1+Math.sin(t*Math.PI)*.14
        const a=Math.sin((1-t)*angle)/Math.sin(angle),b=Math.sin(t*angle)/Math.sin(angle)
        return origin.map((value,j)=>(a*value+b*destination[j])*height)
      })
    })
    const grid=[]
    for(let latitude=-60;latitude<=60;latitude+=30)grid.push(Array.from({length:121},(_,i)=>vector(latitude,i*3)))
    for(let longitude=0;longitude<180;longitude+=30)grid.push(Array.from({length:121},(_,i)=>vector(i*3-180,longitude)))
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    let width=0,height=0,radius=0,rotation=.08,paused=motion.matches,visible=false,dragging=false
    let frame=0,lastTime=0,lastPaint=0,motionTime=0,dragX=0
    const tilt=.17,tiltCos=Math.cos(tilt),tiltSin=Math.sin(tilt)
    let rotationCos=1,rotationSin=0
    function project(point){
      const x=point[0]*rotationCos+point[2]*rotationSin,z=point[2]*rotationCos-point[0]*rotationSin
      const y=point[1]*tiltCos-z*tiltSin,depth=point[1]*tiltSin+z*tiltCos
      return [width/2+x*radius,height*.48-y*radius,depth]
    }
    function line(points,colour,back=false){
      context.beginPath();let drawing=false
      for(const point of points){
        const [x,y,z]=project(point),show=back?z<0:z>=0
        if(show){if(drawing)context.lineTo(x,y);else context.moveTo(x,y);drawing=true}else drawing=false
      }
      context.strokeStyle=colour;context.stroke()
    }
    function draw(){
      if(!width)return
      rotationCos=Math.cos(rotation);rotationSin=Math.sin(rotation)
      context.clearRect(0,0,width,height)
      const x=width/2,y=height*.48
      const halo=context.createRadialGradient(x,y,radius*.75,x,y,radius*1.3)
      halo.addColorStop(0,'#adcb7b16');halo.addColorStop(1,'#adcb7b00')
      context.fillStyle=halo;context.fillRect(0,0,width,height)
      const sphere=context.createRadialGradient(x-radius*.4,y-radius*.5,0,x,y,radius)
      sphere.addColorStop(0,'#3a5940');sphere.addColorStop(.65,'#294633');sphere.addColorStop(1,'#183428')
      context.beginPath();context.arc(x,y,radius,0,Math.PI*2);context.fillStyle=sphere;context.fill()
      context.strokeStyle='#bed69755';context.lineWidth=.7;context.stroke()
      for(const circle of grid){line(circle,'#a8c98a0c',true);line(circle,'#b8d39824')}
      for(let bucket=0;bucket<5;bucket++){
        context.beginPath()
        for(const point of land){
          const [px,py,z]=project(point)
          if(Math.min(4,Math.floor((z+1)*2.5))!==bucket)continue
          const size=z>0?Math.max(.85,radius*.006):.7
          context.moveTo(px+size,py);context.arc(px,py,size,0,Math.PI*2)
        }
        context.fillStyle=['#b5d39812','#b5d3981b','#c7dfa65a','#cee3b48c','#d5e7bdbd'][bucket];context.fill()
      }
      context.lineWidth=1
      arcs.forEach((arc,index)=>{
        line(arc,'#d1e4a915',true);line(arc,'#d1e4a975')
        const packet=arc[Math.floor((motionTime*.00008+index*.23)%1*64)]
        const [px,py,z]=project(packet)
        if(z>0){context.beginPath();context.arc(px,py,2,0,Math.PI*2);context.fillStyle='#eff4ce';context.fill()}
      })
      for(const [index,point] of places.entries()){
        const [px,py,z]=project(point)
        const side=px>width*.6?-1:1,offset=[-17,21,-19,-17,21][index]
        labels[index].style.transform=`translate(${px+side*13}px,${py+offset}px) translate(${side<0?'-100%':'0'},-50%)`
        labels[index].style.opacity=String(Math.max(0,Math.min(1,(z-.08)*4)))
        context.globalAlpha=z>0?1:.16
        context.beginPath();context.arc(px,py,11,0,Math.PI*2);context.fillStyle='#d0e6a71b';context.fill()
        context.beginPath();context.arc(px,py,4,0,Math.PI*2);context.fillStyle='#eff1c2';context.fill()
        context.beginPath();context.arc(px,py,6.5,0,Math.PI*2);context.strokeStyle='#d7e8b26b';context.lineWidth=.6;context.stroke()
      }
      context.globalAlpha=1
    }
    function loop(now){
      frame=0
      if(!visible||document.hidden||paused)return
      const delta=lastTime?Math.min(50,now-lastTime):0;lastTime=now
      if(!dragging)rotation+=delta*.000045
      motionTime+=delta
      if(now-lastPaint>32){draw();lastPaint=now}
      frame=requestAnimationFrame(loop)
    }
    function sync(){
      cancelAnimationFrame(frame);frame=0;lastTime=0
      draw()
      if(visible&&!document.hidden&&!paused)frame=requestAnimationFrame(loop)
    }
    new ResizeObserver(entries=>{
      const rect=entries[0].contentRect;width=rect.width;height=rect.height;radius=Math.min(width,height)*.405
      const ratio=Math.min(devicePixelRatio||1,1.75)
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
      context.setTransform(ratio,0,0,ratio,0,0);draw()
    }).observe(canvas)
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{rootMargin:'60px'}).observe(figure)
    document.addEventListener('visibilitychange',sync)
    motion.addEventListener('change',()=>{paused=motion.matches;sync()})
    canvas.addEventListener('pointerdown',event=>{dragging=true;dragX=event.clientX;canvas.setPointerCapture(event.pointerId)})
    canvas.addEventListener('pointermove',event=>{
      if(!dragging)return
      rotation+=(event.clientX-dragX)*.007;dragX=event.clientX;draw()
    })
    const endDrag=()=>{dragging=false}
    canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag)
    canvas.addEventListener('keydown',event=>{
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
        event.preventDefault();rotation+=event.key==='ArrowLeft'?-.2:.2;draw()
      }
    })
    figure.classList.add('globe-ready');sync()
  }
}
