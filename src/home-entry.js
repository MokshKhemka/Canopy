import {createPanelPresenter,presentStoryPanels,storyBlend,scrollPageTo} from './motion.js'

const root=document.documentElement,story=document.querySelector('.scroll-story'),stage=document.querySelector('.stage')
const panels=Object.fromEntries([...document.querySelectorAll('[data-panel]')].map(el=>[el.dataset.panel,el]))
const present=createPanelPresenter(panels)
const night=document.querySelector('.background-night'),moss=document.querySelector('.background-moss')
const poster=document.querySelector('.model-poster img')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let pending=0,span=1,start=0,live=false

function measure(){
  start=story.getBoundingClientRect().top+scrollY
  span=Math.max(1,story.offsetHeight-stage.offsetHeight)
}
function paintPoster(){
  pending=0
  if(live)return
  const progress=Math.min(1,Math.max(0,(scrollY-start)/span))
  presentStoryPanels(progress,present)
  const dark=storyBlend(.31,.395,progress)
  night.style.opacity=dark.toFixed(3)
  moss.style.opacity=storyBlend(.12,.25,progress).toFixed(3)
  root.style.setProperty('--contrast',dark>.5?'#e5e9d4':'#25362b')
  // Give immediate scroll feedback while the first live frame is prepared.
  // These are the opening pose's projected position and scale, not a scroll gate.
  const travel=storyBlend(0,.24,progress),mobile=stage.clientWidth<801
  poster.style.transform=mobile
    ?`translate(-50%,${6+travel*9}svh) scale(${.82-travel*.06}) rotate(${reduced?0:travel*8}deg)`
    :`translateX(calc(-50% + ${17+travel*3}vw)) scale(${.87+travel*.04}) rotate(${reduced?0:travel*8}deg)`
}
function schedulePoster(){if(!live&&!pending)pending=requestAnimationFrame(paintPoster)}
function resizePoster(){measure();schedulePoster()}
function openModel(){
  if(location.hash!=='#unpack')return
  measure();scrollPageTo(start+span*.54,{immediate:true});paintPoster()
}
function stopPoster(){
  live=true;cancelAnimationFrame(pending)
  removeEventListener('scroll',schedulePoster)
  removeEventListener('resize',resizePoster)
}
measure();openModel();paintPoster()
addEventListener('scroll',schedulePoster,{passive:true})
addEventListener('resize',resizePoster,{passive:true})
addEventListener('hashchange',openModel)
document.querySelectorAll('a[href="#unpack"]').forEach(link=>link.addEventListener('click',event=>{
  event.preventDefault();event.stopPropagation();measure()
  scrollPageTo(start+span*.54,{immediate:matchMedia('(prefers-reduced-motion: reduce)').matches})
}))
addEventListener('canopy:scene-ready',stopPoster,{once:true})
addEventListener('pageshow',()=>{if(!live){measure();paintPoster()}})

import('./scene.js?v=first-scroll-2').catch(error=>{
    console.error('Veridian could not load',error)
    document.querySelector('.fallback').hidden=false
})
