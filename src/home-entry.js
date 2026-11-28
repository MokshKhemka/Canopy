import {createPanelPresenter,presentStoryPanels,storyBlend,scrollPageTo} from './motion.js'

const root=document.documentElement,story=document.querySelector('.scroll-story'),stage=document.querySelector('.stage')
const panels=Object.fromEntries([...document.querySelectorAll('[data-panel]')].map(el=>[el.dataset.panel,el]))
const present=createPanelPresenter(panels)
const night=document.querySelector('.background-night'),moss=document.querySelector('.background-moss')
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

requestAnimationFrame(()=>requestAnimationFrame(()=>{
  import('./scene.js?v=motion-9').catch(error=>{
    console.error('Veridian could not load',error)
    document.querySelector('.fallback').hidden=false
  })
}))
