import { renderHubContent, renderHeroAside, renderDirectory, renderFooter } from './hub-content.mjs'

export const pages = [
  {
    slug:'technology',label:'Technology',title:'From the forest.<br>To a clearer picture.',
    description:'Follow a sound through Veridian, from the acoustic field node to a human decision.',
    introduction:'A call becomes a pattern. A pattern becomes a question worth investigating. Here is how Veridian connects the two.',
  },
  {
    slug:'fieldwork',label:'Field & impact',title:'A living forest.<br>A closer listen.',
    description:'Rajaji, the ecological question behind Veridian and the value of a closer listen.',
    introduction:'A landscape full of relationships. A soundscape that carries their traces. A better starting point for the people protecting it.',
  },
  {
    slug:'business',label:'Business',title:'A network to own.<br>Insight to build on.',
    description:'Veridian’s hardware and subscription model, customers and route to growth.',
    introduction:'A one-time field network. An ongoing intelligence service. Built around the organisations protecting our forests.',
  },
  {
    slug:'team',label:'Team',title:'Across borders.<br>For one planet.',
    description:'Five students across four countries, connected by a shared ecological question.',
    introduction:'Five students, based across France, India, Dubai and the United States. Different home bases. One shared ambition for the living world.',
  },
  {
    slug:'media',label:'Resources',title:'The idea,<br>in focus.',hidden:true,
    description:'Explore Veridian’s presentation, interactive model and project resources from team Canopy.',
    introduction:'See the system. Explore the thinking. Take the essentials with you.',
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
  <link rel="stylesheet" href="styles.css?v=first-scroll-2">
  <script src="site.js?v=structure-1" defer></script>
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
