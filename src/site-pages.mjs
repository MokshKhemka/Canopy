import { renderHubContent, renderHeroAside, renderDirectory, renderFooter } from './hub-content.mjs'

export const pages = [
  {
    slug:'technology',label:'Technology',title:'From the forest.<br>To a clearer picture.',
    description:'How Veridian uses birdsong, AI recognition and repeated observations to flag early signs of threatened-species decline.',
    introduction:'Listen for birdsong. Identify the species. Follow its detections over time. Bring a sustained change to the people who can investigate.',
  },
  {
    slug:'fieldwork',label:'Field & impact',title:'Hear the change.<br>Look closer, earlier.',
    description:'Why earlier signs of threatened-species decline matter, and how Veridian connects acoustic observations to conservation decisions.',
    introduction:'A threatened species needs attention before its absence becomes obvious. Veridian uses repeated listening to help conservation teams spot a change worth investigating.',
  },
  {
    slug:'business',label:'Business',title:'A network to own.<br>Insight to build on.',
    description:'The conservation teams Veridian serves and the hardware and monitoring service behind the project.',
    introduction:'Small sensors for the landscape. Species records for the people protecting it. A hardware and service model built around conservation work.',
  },
  {
    slug:'team',label:'Team',title:'Across borders.<br>For one planet.',
    description:'Canopy is a five-student team across four countries, building Veridian for the Conrad Challenge.',
    introduction:'We are Canopy, the team behind Veridian. Five students across France, India, Dubai and the United States, building a way to notice threatened-species decline earlier.',
  },
  {
    slug:'media',label:'Resources',title:'The idea,<br>in focus.',hidden:true,
    description:'Download Veridian’s project overview and Canopy brand mark, and explore the research and hardware behind the project.',
    introduction:'The project overview, the Canopy mark and the sources behind our approach. The essentials, together in one place.',
  },
]

export function renderHomeDirectory(){return renderDirectory(pages.filter(page=>!page.hidden))}

export function renderHeader(active='home'){
  const links=[{slug:'home',label:'Home',href:'/'},...pages.filter(page=>!page.hidden).map(page=>({...page,href:`/${page.slug}.html`}))]
  return `<header class="site-header" data-site-header>
    <a class="brand" href="${active==='home'?'#top':'/'}" aria-label="Canopy home"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 22Q16 1 27 22Q16 13 5 22Z"/><path d="M16 16v12"/></svg>canopy</a>
    <nav class="site-navigation" id="site-navigation" aria-label="Main navigation">
      ${links.map(link=>`<a href="${link.href}"${link.slug===active?' aria-current="page"':''}>${link.label}</a>`).join('\n      ')}
    </nav>
    <span class="challenge-label">Conrad Challenge</span>
    <span class="header-product-label"><span>OUR INNOVATION</span><strong>Veridian</strong></span>
  </header>`
}

export function renderPage(page){
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#edf0e2">
  <meta name="description" content="${page.description}">
  <title>${page.label} | ${page.slug==='team'?'Canopy':'Veridian by Canopy'}</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23263428'/%3E%3Cpath d='M17 39Q32 9 47 39Q32 27 17 39' fill='%23d9e6b0'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="styles.css?v=species-1">
  <script src="site.js?v=species-1" defer></script>
  ${page.slug==='team'?'<script src="globe.js?v=3" defer></script>':''}
</head>
<body class="inner-page" data-page="${page.slug}">
  <a class="skip" href="#page-content">Skip to content</a>
  ${renderHeader(page.slug)}
  <main class="content-page hub-page" id="page-content">
    <section class="page-hero immersive-hero"><div class="hero-atmosphere" aria-hidden="true"></div><div class="page-intro">
      <p class="page-kicker">${page.slug==='team'?'CANOPY / THE TEAM':`VERIDIAN / ${page.label.toUpperCase()}`}</p>
      <h1>${page.title.split('<br>').map(line=>`<span class="hero-title-line">${line}</span>`).join('<br>')}</h1>
      <p class="page-introduction">${page.introduction}</p>
      ${page.slug==='technology'?'<div class="section-actions"><a class="content-button button-secondary" href="/#unpack">Explore the 3D model</a></div>':''}
    </div>${renderHeroAside(page.slug)}</section>
    ${renderHubContent(page.slug)}
  </main>
  ${renderFooter()}
</body>
</html>`
}
