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
      ['BIRDSONG','Listen to the forest.','Microphones capture bird vocalisations, creating acoustic observations that can be compared over time.','◌'],
      ['AI RECOGNITION','Identify the species.','AI recognition associates bird calls with a species, turning a recording into a species-level observation.','≋'],
      ['REPEATED OBSERVATIONS','Compare like with like.','Follow detections of the same species over time, alongside time of day, season and recording conditions.','∿'],
      ['EARLY CHANGE','Notice a sustained drop.','A persistent reduction in detections becomes a signal for closer attention, rather than a claim that one quiet recording proves decline.','⊙'],
      ['HUMAN REVIEW','Give people a reason to look closer.','Conservation teams review the evidence and local conditions before deciding what field follow-up is needed.','⌁'],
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
      routine:['FAMILIAR PATTERN','A species heard regularly.','Detections vary within the familiar range across repeated observations.','Compare the same species under comparable recording conditions.'],
      rain:['CHECK THE CONDITIONS','A quieter recording, with context.','Rain and noise can make calls harder to detect. A temporary dip needs a recording-quality check before it is interpreted as a species change.','Recording conditions matter alongside the detection record.'],
      decline:['PRIORITY FOR REVIEW','A sustained drop deserves attention.','Repeated detections fall below the familiar range. Veridian brings the pattern to people who can investigate what has changed.','A change in detections is an early-warning signal, not a population count.'],
    }
    function selectScenario(name){
      const data=scenarios[name]
      signal.querySelectorAll('[data-scenario]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.scenario===name)))
      for(const [i,key] of ['badge','title','copy','context'].entries())signal.querySelector('[data-signal-'+key+']').textContent=data[i]
      signal.dataset.activeScenario=name
      const points=[]
      for(let i=0;i<=140;i++){
        const x=i*5,base=Math.sin(i*.58)*13+Math.sin(i*1.7)*7
        const extra=name==='rain'&&i>45&&i<85?48+Math.sin(i*2.3)*8:name==='decline'&&i>60?Math.min(64,(i-60)*1.5):0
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
})()

}
