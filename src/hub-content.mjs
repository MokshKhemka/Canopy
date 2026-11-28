import {siteContent} from './site-content.mjs'
import {renderExpansionMap} from './expansion-map.mjs'
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
const link=(href,label,secondary=false)=>`<a class="content-button${secondary?' button-secondary':''}" href="${href}">${label}</a>`
const rows=items=>`<div class="editorial-list">${items.map(([title,copy])=>`<article><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div>`
const cards=(items,className='benefit-grid')=>`<div class="${className}">${items.map(([label,title,copy])=>`<article>${label?`<span>${label}</span>`:''}<h3>${title}</h3><p>${copy}</p></article>`).join('')}</div>`
const section=(kicker,title,body,copy='',className='',id=kicker.toLowerCase().replace(/[^a-z0-9]+/g,'-'))=>`<section class="content-section ${className}" id="${id}"><div class="section-heading"><p class="section-kicker">${kicker}</p><h2>${title}</h2>${copy?`<p>${copy}</p>`:''}</div>${body}</section>`
const next=(kicker,title,href,label)=>`<section class="content-section next-section"><div><p class="section-kicker">${kicker}</p><h2>${title}</h2></div>${link(href,label)}</section>`

export function renderFooter(home=false){
  return `<footer class="site-footer${home?' footer-dark':''}"><div><a class="footer-wordmark" href="/">canopy</a><p>Team Canopy. Makers of Veridian.</p></div><div class="footer-links"><a href="/media.html#resources">Project resources</a>${siteContent.team.email?`<a href="mailto:${escape(siteContent.team.email)}">Contact</a>`:''}</div><p>Conrad Challenge<br>Energy & Environment</p></footer>`
}

export function renderDirectory(pages){
  const summaries={technology:'Follow a sound from the forest to a decision.',fieldwork:'Begin in Rajaji. See why a closer listen matters.',business:'Useful context. A model built around the field.',team:'Five people. Four countries. One shared question.',media:'The model, the overview and the thinking behind them.'}
  return `<section class="home-directory" aria-labelledby="explore-title"><div class="directory-heading"><p class="section-kicker">BEYOND THE MODEL</p><h2 id="explore-title">A closer look.<br>A wider view.</h2><p>Follow the signal into the landscape, the people and Veridian, the product from team Canopy.</p></div><div class="directory-links">${pages.map(page=>`<a href="/${page.slug}.html"><h3>${page.label}</h3><span>${summaries[page.slug]}</span></a>`).join('')}</div></section>${renderFooter(true)}`
}

function fieldMap(){
  return `<figure class="field-map landscape-art"><div class="map-heading"><span>RAJAJI NATIONAL PARK</span><span>Uttarakhand, India</span></div><svg viewBox="0 0 600 470" role="img" aria-label="Contour illustration evoking Rajaji’s Shivalik forest landscape."><g fill="none" stroke="#b9c995" stroke-opacity=".25">${Array.from({length:14},(_,i)=>`<path d="M${-120+i*24} 490C${80+i*17} 390 ${-50+i*23} 210 ${180+i*25} 180S${330+i*22} 40 ${420+i*22} -30"/>`).join('')}</g><circle cx="300" cy="205" r="80" fill="#bfd196" fill-opacity=".04"/><circle cx="300" cy="205" r="47" fill="#bfd196" fill-opacity=".08"/><circle cx="300" cy="205" r="23" fill="none" stroke="#bfd196" stroke-opacity=".5"/><circle cx="300" cy="205" r="5" fill="#d8e6b7"/><text x="300" y="316" text-anchor="middle" fill="#edf0e2" font-size="31">A landscape of relationships.</text><text x="300" y="349" text-anchor="middle" fill="#b9cba8" font-size="14" letter-spacing="1.5">THE SHIVALIK FORESTS</text></svg><figcaption>Landscape study / sound, habitat and context</figcaption></figure>`
}

function renderTeamGlobe(){
  const places=siteContent.team.locations
  return `<figure class="team-globe" data-team-globe><div class="globe-origin-heading"><h2>Where our team calls home.</h2><p>Each light marks one of our five teammates.</p></div><div class="globe-stage"><svg class="globe-fallback" viewBox="0 0 600 600" aria-hidden="true"><circle cx="300" cy="300" r="230"/><ellipse cx="300" cy="300" rx="100" ry="230"/><ellipse cx="300" cy="300" rx="190" ry="230"/><ellipse cx="300" cy="300" rx="230" ry="90"/><path d="M70 300H530"/></svg><canvas data-globe-canvas data-points="${escape(JSON.stringify(places))}" role="img" aria-label="Home locations of Canopy’s five teammates: ${escape(places.map(place=>place.label).join(', '))}." tabindex="0"></canvas><div class="globe-labels" aria-hidden="true">${places.map((place,index)=>`<span data-globe-label="${index}">${escape(place.label)}</span>`).join('')}</div></div><figcaption><span class="globe-legend-heading">OUR HOME BASES</span>${places.map(place=>`<span>${escape(place.label)}</span>`).join('')}</figcaption></figure>`
}

export function renderHeroAside(slug){
  if(slug==='technology')return `<figure class="product-hero"><img src="assets/product-poster-desktop.webp" width="1440" height="900" alt="Veridian, the solar-powered acoustic field node by team Canopy."><figcaption>Veridian / field node by Canopy</figcaption></figure>`
  if(slug==='fieldwork')return fieldMap()
  if(slug==='business')return renderBusinessModel()
  if(slug==='team')return renderTeamGlobe()
  return `<aside class="media-aside"><span class="section-kicker">CANOPY / RESOURCES</span><p>A forest, heard.<br>An idea, shared.</p><span>Explore · Understand · Share</span></aside>`
}

function technology(){
  const architecture=cards([
    ['IN THE FOREST','The node listens.','MEMS microphones capture the soundscape. An ESP32-S3 processes acoustic features at the source. Solar power and a rechargeable battery support the field design.'],
    ['ACROSS THE LANDSCAPE','The network connects.','An SX1262 radio sends lightweight alerts over LoRaWAN to a shared gateway. Useful signals travel without a continuous raw-audio stream.'],
    ['WITH THE FIELD TEAM','A person interprets.','Location, time and alert history come together in a review dashboard. A field practitioner decides what deserves a closer look.'],
  ],'architecture-flow connected-flow')
  const pipeline=`<div class="pipeline-demo" data-pipeline-demo><div class="pipeline-tabs" role="tablist" aria-label="Signal processing stages">${['Listen','Identify','Learn','Detect','Alert'].map((name,i)=>`<button type="button" role="tab" id="pipeline-tab-${i}" data-pipeline-step="${i}" aria-selected="${i===0}" aria-controls="pipeline-panel" tabindex="${i===0?'0':'-1'}">${name}</button>`).join('')}</div><div class="pipeline-panel" id="pipeline-panel" role="tabpanel" aria-labelledby="pipeline-tab-0" tabindex="0"><span class="pipeline-glyph" aria-hidden="true">◌</span><div><p class="section-kicker" data-pipeline-label>ACOUSTIC INPUT</p><h3 data-pipeline-title>Start with the soundscape.</h3><p data-pipeline-copy>Microphones capture the surrounding acoustic environment. Processing stays at the node, close to the source.</p></div></div></div><p class="flow-caption">Response timing. Frequency overlap. Daily rhythm. These relationships give a sound its ecological context.</p>`
  const demo=`<div class="signal-demo" data-signal-demo><div class="scenario-controls" role="group" aria-label="Choose an illustrative acoustic scenario"><button type="button" data-scenario="routine" aria-pressed="true">Dawn chorus</button><button type="button" data-scenario="rain" aria-pressed="false">Heavy rain</button><button type="button" data-scenario="overlap" aria-pressed="false">Unusual overlap</button></div><div class="signal-display"><div class="signal-plot"><div><span>RELATIVE ACOUSTIC ACTIVITY</span><span>Illustrative signal</span></div><svg viewBox="0 0 700 200" role="img" aria-label="Illustrative acoustic signal compared with a baseline band"><path d="M0 65H700V135H0Z" fill="currentColor" opacity=".07"/><path d="M0 100H700" stroke="currentColor" stroke-dasharray="4 7" opacity=".3"/><path data-signal-path d="M0 100H700" fill="none" stroke="currentColor" stroke-width="2"/></svg><p>Site baseline band</p></div><div class="signal-result" aria-live="polite"><span class="signal-badge" data-signal-badge>WITHIN BASELINE</span><h3 data-signal-title>A familiar dawn chorus.</h3><p data-signal-copy>Activity follows the expected pattern in this example.</p><p class="signal-context" data-signal-context>Context: time of day + site history</p></div></div></div>`
  const questions=`<div class="faq-list compact-questions">${[
    ['Why not flag every unusual sound?','Rain, wind and seasonal changes can all change the soundscape. The design considers that context before asking a person to investigate.'],
    ['Does every node need internet?','Local processing and LoRaWAN connect nodes to a shared gateway. The gateway handles the onward connection.'],
    ['What is the role of the field team?','An acoustic deviation starts a question. Local knowledge and human review give it meaning.'],
  ].map(([question,answer])=>`<details><summary>${question}</summary><p>${answer}</p></details>`).join('')}</div>`
  return section('THE SYSTEM','Listen close.<br>Connect the bigger picture.',architecture,'Three layers carry the signal from a microphone to the people who know the landscape.')+
    section('THE SIGNAL','A sound needs<br>something to compare it with.',pipeline,'Veridian’s design follows a call into its context, then compares it with the patterns of that place. Select a stage to follow the process.','','the-signal')+
    section('THE DECISION / INTERACTIVE DEMO','The difference<br>is in the context.',demo+questions,'The same rise in sound can mean different things. Switch between these illustrative scenarios to see why a baseline matters.','','signal-demo')+
    next('NOW PUT IT IN A LANDSCAPE','A signal means more<br>when you know the place.','/fieldwork.html','Explore Field & impact')
}

function fieldwork(){
  const listening=`<div class="listening-study" aria-label="Acoustic relationships"><svg viewBox="0 0 600 300" role="img" aria-label="Illustration of calls, responses and overlapping acoustic rhythms.">${[65,150,235].map((y,row)=>`<path d="M0 ${y}H600" stroke="currentColor" opacity=".12"/><path d="${Array.from({length:121},(_,i)=>`${i?'L':'M'}${i*5} ${(y+Math.sin(i*(.2+row*.08))*Math.sin(i*.08+row)*25).toFixed(1)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="8" y="${y-36}" fill="currentColor" font-size="11" letter-spacing="1.5">${['A CALL','A RESPONSE','A SHARED RHYTHM'][row]}</text>`).join('')}</svg><p>Illustrative soundscape relationships</p></div>`
  return section('THE LANDSCAPE','Begin with<br>Rajaji.',`<div class="reading-copy"><p>${escape(siteContent.fieldwork.overview)}</p><p>Here, a sound is part of a place. Time of day, weather, habitat and nearby activity all shape what a listening node hears.</p><a class="text-link" href="https://v1.wii.gov.in/nmcg/protected-areas-along-ganga/rajaji-national-park" target="_blank" rel="noopener">Explore the landscape</a></div>`,'','split-section')+
    section('WHY IT MATTERS','Hear the relationships<br>between the calls.',`<div class="field-story-grid"><div class="reading-copy"><p>Knowing which species are present tells an essential part of the story. The next layer is how they share a place: when they call, how they respond and how those patterns change.</p><p>Veridian explores that layer. A site’s familiar rhythms become a reference for noticing a change that deserves attention.</p><a class="text-link" href="https://www.nature.com/articles/s41467-023-41693-w" target="_blank" rel="noopener">The research behind acoustic monitoring</a></div>${listening}</div>`,'','','why-it-matters')+
    section('PROPOSED SPREAD','Rooted in India.<br>Built to reach further.',renderExpansionMap(),'Start with a landscape. Adapt to the next. Connect the learning across a wider living world.','expansion-section','proposed-spread')
}

function renderBusinessModel(){
  return `<figure class="business-model-visual"><p>VERIDIAN / BUSINESS MODEL</p><svg viewBox="0 0 500 340" role="img" aria-label="Field nodes connect to a gateway and an ongoing software service."><g class="model-grid" fill="none" stroke="currentColor" opacity=".08">${[80,160,240,320,400].map(x=>`<path d="M${x} 0V340"/>`).join('')}${[60,120,180,240,300].map(y=>`<path d="M0 ${y}H500"/>`).join('')}</g><g class="model-beams" fill="none"><path d="M95 90Q95 175 250 175"/><path d="M250 65V175"/><path d="M405 90Q405 175 250 175"/><path d="M250 175V260"/></g>${[[95,90],[250,65],[405,90]].map(([x,y])=>`<g transform="translate(${x} ${y})"><rect x="-22" y="-28" width="44" height="56" rx="6" fill="#304d36" stroke="#9ab681"/><path d="M-13 -15H13M-13 -7H13M-13 1H13" stroke="#a8c48c" opacity=".7"/><circle cy="15" r="3" fill="#d2e6b1"/></g>`).join('')}<circle cx="250" cy="175" r="18" fill="#cadaaa"/><path d="M241 179Q250 158 259 179Q250 171 241 179M250 174v11" stroke="#284a32" fill="none" stroke-width="1.4"/><rect x="100" y="245" width="300" height="72" rx="6" fill="#304d36" stroke="#66865b"/><path d="M120 291h28l12 -15 15 23 18 -32 15 19 17 -8 18 9 20 -19 14 17 21 -7 18 13h45" fill="none" stroke="#c7dda6" stroke-width="1.5"/><text x="250" y="225" text-anchor="middle" fill="#aec796" font-size="11" letter-spacing="1.5">CONTEXT + REVIEW</text></svg><figcaption><div><span>ONE-TIME SETUP</span><strong>Field hardware</strong></div><div><span>RECURRING SERVICE</span><strong>Site subscription</strong></div></figcaption></figure>`
}

function business(){
  const service=`<div class="service-preview" role="img" aria-label="Concept interface showing a soundscape chart and connected field workflows."><div class="service-preview-header"><strong>veridian</strong><span>SITE WORKSPACE</span></div><span class="service-preview-label">SOUNDSCAPE OVERVIEW</span><svg viewBox="0 0 500 150" aria-hidden="true"><path d="M0 45H500V110H0Z" fill="currentColor" opacity=".08"/><path d="M0 80H500" stroke="currentColor" opacity=".2" stroke-dasharray="3 5"/><path class="service-wave" d="M0 82L15 70 30 88 45 64 60 74 75 82 90 68 105 91 120 75 135 80 150 55 165 72 180 61 195 90 210 73 225 84 240 68 255 79 270 46 285 70 300 55 315 88 330 72 345 64 360 82 375 74 390 58 405 77 420 65 435 85 450 71 465 78 480 67 500 80" fill="none" stroke="currentColor" stroke-width="2"/></svg><div class="service-preview-tools"><span>Field network</span><span>Signal history</span><span>Human review</span></div><small>Interface concept</small></div>`
  const offer=`<div class="business-offers"><article class="business-offer hardware-offer"><div class="offer-visual"><img src="assets/product-poster-desktop.webp" width="1440" height="900" alt="The Veridian acoustic field node by Canopy."></div><div class="offer-copy"><span>THE PHYSICAL NETWORK</span><h3>Equip the landscape.</h3><p>Nodes, shared gateways and setup form the one-time hardware purchase.</p><div class="offer-includes">Sensing · Power · Connectivity</div></div></article><article class="business-offer software-offer"><div class="offer-visual">${service}</div><div class="offer-copy"><span>THE CONNECTED SERVICE</span><h3>Keep the insight moving.</h3><p>A recurring site subscription supports alert history, review tools and software updates.</p><div class="offer-includes">Context · Review · Ongoing support</div></div></article></div><div class="business-buyers"><span>DESIGNED FOR</span><p>Protected-area teams</p><p>Conservation organisations</p><p>Research programmes</p></div>`
  const growth=`<div class="business-growth">${[
    ['Start with practitioners.','Reach the people who understand the landscape and its everyday monitoring needs.'],
    ['Demonstrate field value.','Make the signal useful, the hardware dependable and the review workflow clear.'],
    ['Grow through networks.','Expand through conservation and research communities, carrying local learning into each new setting.'],
  ].map(([title,copy])=>`<article data-reveal><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div><div class="business-economics"><div><span>THE ECONOMICS</span><h3>What the model<br>has to cover.</h3></div><ul><li>Hardware & assembly</li><li>Installation & field support</li><li>Software, data & maintenance</li></ul></div>`
  return section('THE OFFER','One system.<br>Two connected layers.',offer,'The hardware brings listening into the landscape. The service keeps observations connected to a useful workflow.','business-offer-section')+
    section('THE ROUTE TO THE FIELD','Start with trust.<br>Grow through evidence.',growth,'A focused entry through field relationships, followed by a product and support model that can travel.','business-growth-section')
}

function team(){
  const team=siteContent.team
  return `<div class="global-team-line"><span>FIVE STUDENTS</span><span>FOUR COUNTRIES</span><span>ONE SHARED QUESTION</span></div>`+
    section('A SHARED SCREEN. AN UNFINISHED QUESTION.','Our story.',`<div class="reading-copy">${team.story.map(paragraph=>`<p>${escape(paragraph)}</p>`).join('')}<p class="team-story-signoff">The world is bigger than our time zones.<br>So is the reason we’re doing this.</p></div>`,'','split-section global-story','our-story')+
    `<div id="connect" class="team-closing-line">Across borders. For a living world.</div>`
}

function media(){
  const video=videoEmbed(siteContent.media.videoUrl)
  const pitch=`${video?`<div class="video-frame"><iframe src="${escape(video)}" title="Veridian innovation presentation by Canopy" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>`:`<figure class="pitch-slot" data-content-slot="innovation-video"><div><span class="outline-label">VERIDIAN / BY CANOPY</span><h3>A forest,<br>heard.</h3><p>One field node. A wider view of a living ecosystem.</p></div><img src="assets/product-poster-desktop.webp" width="1440" height="900" alt="Veridian field node design visualization."></figure>`}<div class="section-actions">${link('/#unpack','Explore the animated model')}${link('/technology.html#signal-demo','Try the signal demo',true)}</div>`
  const resources=`<div class="resource-list">${[['/assets/canopy-executive-overview.pdf','PDF / PROJECT OVERVIEW','Veridian at a glance.','The ecological question, the field node and its purpose.','Download PDF'],['/assets/canopy-brand-mark.svg','SVG / BRAND ASSET','The Canopy team mark.','The team’s tree symbol and wordmark in a scalable format.','Download SVG']].map(([href,label,title,copy,action])=>`<a href="${href}" download><div><span>${label}</span><h3>${title}</h3><p>${copy}</p></div><span class="resource-action">${action}</span></a>`).join('')}</div>`
  const references=`<div class="reference-list">${[['https://www.ipbes.net/global-assessment','The bigger picture','IPBES Global Assessment on biodiversity and ecosystem services, 2019.'],['https://www.nature.com/articles/s41467-023-41693-w','The sound of an ecosystem','Müller et al., Nature Communications, 2023. Research on soundscapes and forest recovery.'],['https://v1.wii.gov.in/nmcg/protected-areas-along-ganga/rajaji-national-park','The Rajaji landscape','Wildlife Institute of India. The setting behind the ecological question.']].map(([href,title,copy])=>`<a href="${href}" target="_blank" rel="noopener"><h3>${title}</h3><p>${copy}</p></a>`).join('')}</div>`
  return section('SEE THE IDEA','Start with<br>the system.',pitch,'','','pitch')+
    section('TAKE IT WITH YOU','The essentials.<br>Ready to share.',resources,'','','resources')+
    section('GO A LITTLE DEEPER','The thinking<br>behind the listening.',references,'','split-section','research-context')
}

function videoEmbed(value){
  if(!value)return ''
  try{
    const url=new URL(value),host=url.hostname.replace(/^www\./,'')
    if(host==='youtu.be'||host==='youtube.com'){
      const id=host==='youtu.be'?url.pathname.slice(1):url.searchParams.get('v')||url.pathname.split('/').pop()
      return /^[\w-]{11}$/.test(id||'')?`https://www.youtube-nocookie.com/embed/${id}`:''
    }
    if(host==='vimeo.com'&&/^\/\d+$/.test(url.pathname))return `https://player.vimeo.com/video${url.pathname}`
  }catch{}
  return ''
}

const renderers={technology,fieldwork,business,team,media}
export function renderHubContent(slug){return renderers[slug]()}
