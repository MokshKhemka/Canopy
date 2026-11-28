import {readFileSync} from 'node:fs'

const land=JSON.parse(readFileSync(new URL('./world-points.json',import.meta.url),'utf8'))
const project=(latitude,longitude)=>[(longitude+180)/360*1000,(78-latitude)/160*550+5]
const landPath=land.filter(([,lat])=>lat>-58).map(([lon,lat])=>{
  const [x,y]=project(lat,lon)
  return `M${x.toFixed(1)} ${y.toFixed(1)}h.01`
}).join('')
const origin=project(30.05,78.2)
const destinations=[
  [[19,74],[23,85],[12,78],[26,91]],
  [[20,100],[1,104],[5,118],[7,81]],
  [[0,23],[-3,-63],[-2,37],[-20,145]],
]

export function renderExpansionMap(){
  const stages=[
    ['BEGIN','India','Start close to the landscape.'],
    ['GROW','Across Asia','Adapt from region to region.'],
    ['CONNECT','Global','Build a network across continents.'],
  ]
  return `<div class="expansion-player" data-expansion-map data-stage="0">
    <div class="expansion-topline"><span>PROPOSED EXPANSION</span><span data-expansion-region>INDIA</span></div>
    <div class="expansion-map-frame"><svg viewBox="0 0 1000 500" role="img" aria-label="An animated proposed expansion from India into Asia and then conservation landscapes across continents.">
      <defs><radialGradient id="expansion-halo"><stop stop-color="#c4dfa1" stop-opacity=".22"/><stop offset="1" stop-color="#c4dfa1" stop-opacity="0"/></radialGradient></defs>
      <g data-map-camera><path class="expansion-land" d="${landPath}"/><g class="expansion-grid" fill="none">${[70,170,270,370,470].map(y=>`<path d="M0 ${y}H1000"/>`).join('')}${[100,300,500,700,900].map(x=>`<path d="M${x} 0V500"/>`).join('')}</g>
        <circle cx="${origin[0]}" cy="${origin[1]}" r="90" fill="url(#expansion-halo)"/>
        ${destinations.map((group,stage)=>`<g class="spread-stage" data-reach="${stage}">${group.map(([lat,lon],index)=>{
          const [x,y]=project(lat,lon),height=stage===0?20:stage===1?65:115
          return `<path class="spread-route" pathLength="1" d="M${origin[0]} ${origin[1]}Q${(origin[0]+x)/2} ${Math.min(origin[1],y)-height} ${x} ${y}"/><g class="spread-point" style="--pulse-delay:${index*.4}s"><circle class="spread-halo" cx="${x}" cy="${y}" r="12"/><circle cx="${x}" cy="${y}" r="3.5"/></g>`
        }).join('')}</g>`).join('')}
        <circle class="spread-origin-halo" cx="${origin[0]}" cy="${origin[1]}" r="18"/><circle class="spread-origin" cx="${origin[0]}" cy="${origin[1]}" r="5"/>
        <text class="spread-origin-label" x="${origin[0]+13}" y="${origin[1]-13}">INDIA</text>
      </g>
    </svg></div>
    <div class="expansion-caption"><h3 data-expansion-title>A starting point in India.</h3><p data-expansion-copy>Local baselines. Field learning. A system shaped by its landscape.</p></div>
    <div class="expansion-timeline" role="group" aria-label="Proposed expansion timeline">${stages.map(([label,title,copy],index)=>`<button type="button" data-expansion-step="${index}" aria-pressed="${index===0}" style="--step-progress:0"><span class="expansion-progress" aria-hidden="true"><i></i></span><span class="expansion-phase">${label}</span><strong>${title}</strong><span class="expansion-step-copy">${copy}</span></button>`).join('')}</div>
  </div>`
}
