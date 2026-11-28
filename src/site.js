import Lenis from 'lenis'

(() => {
  const nav=document.querySelector('#site-navigation')
  const active=nav?.querySelector('[aria-current="page"]')
  if(!nav||!active)return
  function revealActiveTab(){
    const left=active.offsetLeft,right=left+active.offsetWidth
    if(left<nav.scrollLeft||right>nav.scrollLeft+nav.clientWidth){
      nav.scrollLeft=Math.max(0,left-(nav.clientWidth-active.offsetWidth)/2)
    }
  }
  requestAnimationFrame(revealActiveTab)
  document.fonts?.ready.then(revealActiveTab)
  addEventListener('resize',revealActiveTab,{passive:true})
})()
;


const scrolling=new Lenis({
  autoRaf:true,
  lerp:.13,
  smoothWheel:true,
  syncTouch:false,
  anchors:true,
  stopInertiaOnNavigate:true,
  prevent:node=>node instanceof HTMLElement&&node.matches('nav,[data-lenis-prevent],textarea,input,select,[contenteditable="true"]'),
})

addEventListener('canopy:scroll-request',event=>{
  event.preventDefault()
  scrolling.scrollTo(event.detail.top,{immediate:event.detail.immediate})
})
addEventListener('pageshow',()=>{scrolling.resize();scrolling.reset()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)scrolling.reset()})

// Content demos and section motion belong to the inner pages.
if(document.body.classList.contains('inner-page')){
(() => {
  const pipeline=document.querySelector('[data-pipeline-demo]')
  if(pipeline){
    const steps=[
      ['ACOUSTIC INPUT','Start with the soundscape.','Microphones capture the surrounding acoustic environment. Processing stays at the node, close to the source.','◌'],
      ['ACOUSTIC CONTEXT','Give a call its context.','The classification design connects relevant calls with ecological roles, so an event can be considered alongside what surrounds it.','≋'],
      ['SITE-SPECIFIC BASELINE','Learn what is typical here.','Expected species, response timing, frequency occupancy and temporal patterns help define the normal acoustic behaviour of a site.','∿'],
      ['ANOMALY REVIEW','Look for a change in the pattern.','The scoring design compares acoustic features with the baseline, accounting for weather, time, noise and sensor quality.','⊙'],
      ['HUMAN VERIFICATION','Share a signal worth reviewing.','Lightweight alert data travels via LoRaWAN to a gateway and dashboard. A ranger reviews the context and decides whether to investigate.','⌁'],
    ]
    const tabs=[...pipeline.querySelectorAll('[role="tab"]')]
    function select(index,focus=false){
      const step=steps[index]
      tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1})
      pipeline.querySelector('[data-pipeline-label]').textContent=step[0]
      pipeline.querySelector('[data-pipeline-title]').textContent=step[1]
      pipeline.querySelector('[data-pipeline-copy]').textContent=step[2]
      pipeline.querySelector('.pipeline-glyph').textContent=step[3]
      pipeline.querySelector('[role="tabpanel"]').setAttribute('aria-labelledby',tabs[index].id)
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        pipeline.querySelector('.pipeline-panel>div').animate([{opacity:.2,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:300,easing:'ease-out'})
      }
      if(focus)tabs[index].focus()
    }
    tabs.forEach((tab,index)=>{
      tab.addEventListener('click',()=>select(index))
      tab.addEventListener('keydown',event=>{
        const next=event.key==='ArrowRight'?(index+1)%tabs.length:event.key==='ArrowLeft'?(index+tabs.length-1)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:null
        if(next!==null){event.preventDefault();select(next,true)}
      })
    })
  }
  const signal=document.querySelector('[data-signal-demo]')
  if(signal){
    const scenarios={
      routine:['WITHIN BASELINE','A familiar dawn chorus.','In this example, activity follows the usual pattern for the site. A familiar signal adds to the record.','Context: time of day + site history'],
      rain:['ENVIRONMENTAL CONTEXT','More sound. A weather explanation.','Rain raises broad acoustic energy. Considering the weather gives this change a different meaning.','Context: rain + broad-frequency noise'],
      overlap:['HUMAN REVIEW','A pattern worth a closer look.','Overlap persists beyond the example baseline. It becomes a question for a person to investigate.','Context: frequency overlap + site baseline'],
    }
    function selectScenario(name){
      const data=scenarios[name]
      signal.querySelectorAll('[data-scenario]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.scenario===name)))
      for(const [i,key] of ['badge','title','copy','context'].entries())signal.querySelector('[data-signal-'+key+']').textContent=data[i]
      signal.dataset.activeScenario=name
      const points=[]
      for(let i=0;i<=140;i++){
        const x=i*5,base=Math.sin(i*.58)*13+Math.sin(i*1.7)*7
        const extra=name==='rain'?Math.sin(i*2.3)*27+Math.cos(i*.9)*15:name==='overlap'&&i>65?Math.sin(i*1.2)*34+Math.cos(i*.34)*20:0
        points.push((i?'L':'M')+x+' '+(100+base+extra).toFixed(1))
      }
      const path=signal.querySelector('[data-signal-path]')
      path.setAttribute('d',points.join(' '))
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const length=path.getTotalLength()
        path.animate([{strokeDasharray:String(length),strokeDashoffset:String(length),opacity:.3},{strokeDasharray:String(length),strokeDashoffset:'0',opacity:1}],{duration:750,easing:'ease-out'})
      }
    }
    signal.querySelectorAll('[data-scenario]').forEach(button=>button.addEventListener('click',()=>selectScenario(button.dataset.scenario)))
    selectScenario('routine')
  }
})();

// Motion runs only while its section is on screen.
(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const motionTargets=document.querySelectorAll('.immersive-hero,.product-hero,.connected-flow,.pipeline-demo,.signal-display,.business-model-visual,.service-preview')
  const ambientObserver=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('in-motion',entry.isIntersecting)),{threshold:.12})
  motionTargets.forEach(target=>ambientObserver.observe(target))
  if(!reduced.matches){
    const targets=document.querySelectorAll('[data-reveal],.hub-page>.content-section>.section-heading,.business-offer,.global-story .reading-copy')
    const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('is-revealed')
        if(entry.boundingClientRect.top>100)entry.target.animate([{opacity:.65,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}],{duration:550,easing:'cubic-bezier(.2,.7,.2,1)'})
        revealObserver.unobserve(entry.target)
      }
    }),{threshold:.08,rootMargin:'0px 0px -20px 0px'})
    targets.forEach(target=>{target.setAttribute('data-reveal','');revealObserver.observe(target)})
  }
  const player=document.querySelector('[data-expansion-map]')
  if(!player)return
  const steps=[...player.querySelectorAll('[data-expansion-step]')]
  const content=[
    ['INDIA','A starting point in India.','Local baselines. Field learning. A system shaped by its landscape.'],
    ['ACROSS ASIA','Adapt to the next landscape.','Extend region by region, learning the rhythms of each new habitat.'],
    ['WIDER ECOSYSTEMS','A wider world of listening.','Connect conservation settings across continents, with local context at every step.'],
  ]
  let stage=reduced.matches?2:0,elapsed=0,last=0,frame=0,visible=false,manual=false
  const duration=6000
  function progress(){steps.forEach((step,index)=>step.style.setProperty('--step-progress',index<stage?'1':index===stage?String(manual||reduced.matches?1:elapsed/duration):'0'))}
  function showStage(index){
    stage=index;player.dataset.stage=String(stage)
    const [region,title,copy]=content[stage]
    player.querySelector('[data-expansion-region]').textContent=region
    player.querySelector('[data-expansion-title]').textContent=title
    player.querySelector('[data-expansion-copy]').textContent=copy
    steps.forEach((step,i)=>step.setAttribute('aria-pressed',String(i===stage)))
    progress()
  }
  function loop(now){
    frame=0
    if(!visible||document.hidden||manual||reduced.matches)return
    elapsed+=last?Math.min(80,now-last):0;last=now
    if(elapsed>=duration){elapsed=0;showStage((stage+1)%content.length)}
    progress();frame=requestAnimationFrame(loop)
  }
  function sync(){
    cancelAnimationFrame(frame);last=0
    if(visible&&!document.hidden&&!manual&&!reduced.matches)frame=requestAnimationFrame(loop)
  }
  steps.forEach((step,index)=>step.addEventListener('click',()=>{manual=true;elapsed=0;showStage(index);sync()}))
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;player.classList.toggle('map-in-view',visible)
    if(!visible)manual=false
    sync()
  },{threshold:.15}).observe(player)
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',()=>{elapsed=0;manual=false;showStage(reduced.matches?2:0);sync()})
  showStage(stage)
})()

}
