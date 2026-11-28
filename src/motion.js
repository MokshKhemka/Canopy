const clamp01=value=>Math.min(1,Math.max(0,value))
export function storyBlend(start,end,value){
  const t=clamp01((value-start)/(end-start))
  return t*t*(3-2*t)
}

// The loading poster and live renderer use the same text transitions. A wheel
// event must never hide the opening composition while WebGL is still preparing.
export function presentStoryPanels(progress,panel){
  panel('hero',1-storyBlend(.115,.18,progress),-storyBlend(.10,.18,progress)*35)
  panel('listen',storyBlend(.15,.205,progress)*(1-storyBlend(.29,.345,progress)),(1-storyBlend(.15,.205,progress))*30-storyBlend(.29,.345,progress)*30)
  panel('unpack',storyBlend(.32,.375,progress)*(1-storyBlend(.66,.71,progress)))
  panel('transmit',storyBlend(.69,.745,progress)*(1-storyBlend(.835,.885,progress)),(1-storyBlend(.69,.745,progress))*30)
  panel('together',storyBlend(.875,.935,progress),(1-storyBlend(.875,.935,progress))*30)
}

export function createPanelPresenter(panels){
  const previous=new Map()
  return (name,alpha,dy=0)=>{
    const el=panels[name],opacity=alpha.toFixed(3),position=dy.toFixed(1),visible=alpha>.5
    const last=previous.get(name)
    if(!last||last.opacity!==opacity)el.style.opacity=opacity
    if(!last||last.position!==position)el.style.transform=`translate3d(0,${position}px,0)`
    if(!last||last.visible!==visible){el.classList.toggle('is-active',visible);el.setAttribute('aria-hidden',visible?'false':'true')}
    previous.set(name,{opacity,position,visible})
  }
}

// A cancelable request keeps native fallback scrolling available if the optional
// wheel smoothing bundle has not loaded yet.
export function scrollPageTo(top,{immediate=false}={}){
  const request=new CustomEvent('canopy:scroll-request',{cancelable:true,detail:{top,immediate}})
  if(dispatchEvent(request))scrollTo({top,behavior:immediate?'instant':'smooth'})
}


// Zero acceleration at either end keeps the release and return from snapping.
export function smoothProgress(start,end,value){
  const t=clamp01((value-start)/(end-start))
  return t*t*t*(t*(t*6-15)+10)
}

export function separationTravel(progress){
  const remaining=progress-1
  return 1+1.8*remaining**3+.8*remaining**2
}

// Exact critically damped response. Velocity carries through wheel events and
// direction changes, and the response is independent of display refresh rate.
export function followProgress(state,target,dt,frequency=22){
  const offset=state.value-target
  const momentum=state.velocity+frequency*offset
  const decay=Math.exp(-frequency*dt)
  state.value=target+(offset+momentum*dt)*decay
  state.velocity=(state.velocity-frequency*momentum*dt)*decay
  if(state.value<0||state.value>1){state.value=clamp01(state.value);state.velocity=0}
  if(Math.abs(state.value-target)<.000005&&Math.abs(state.velocity)<.0001){state.value=target;state.velocity=0}
  return state.value
}

// Monotone cubic interpolation preserves the authored poses while carrying
// velocity across section boundaries. It avoids the stop/start of applying a
// separate smoothstep to every camera segment, and cannot overshoot scale/distance.
export function createPoseSampler(keys){
  const fields=Object.keys(keys[0]).filter(key=>key!=='p')
  const spans=keys.slice(1).map((key,i)=>key.p-keys[i].p)
  const slopes={}
  for(const field of fields){
    const delta=spans.map((span,i)=>(keys[i+1][field]-keys[i][field])/span)
    slopes[field]=keys.map((_,i)=>{
      if(i===0)return delta[0]
      if(i===keys.length-1)return delta[delta.length-1]
      if(delta[i-1]*delta[i]<=0)return 0
      const a=2*spans[i]+spans[i-1],b=spans[i]+2*spans[i-1]
      return (a+b)/(a/delta[i-1]+b/delta[i])
    })
  }
  let index=0
  return (progress,out)=>{
    while(index<keys.length-2&&progress>keys[index+1].p)index++
    while(index>0&&progress<keys[index].p)index--
    const a=keys[index],b=keys[index+1],span=spans[index]
    const t=Math.max(0,Math.min(1,(progress-a.p)/span)),t2=t*t,t3=t2*t
    for(const field of fields)out[field]=(2*t3-3*t2+1)*a[field]+(t3-2*t2+t)*span*slopes[field][index]+(-2*t3+3*t2)*b[field]+(t3-t2)*span*slopes[field][index+1]
    return out
  }
}
