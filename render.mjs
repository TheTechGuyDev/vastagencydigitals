// Turns the content into web pages. Used by build.mjs to make the live site and
// by the admin to show a true preview, so it must not use any Node features.

const RESERVED = ['admin', 'images', 'fonts', 'content', 'cgi-bin', '404', 'wp-content'];
export const slugOk = s => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 90 && !RESERVED.includes(s);
export const imageOk = n => /^[a-z0-9][a-z0-9-]{0,80}(\.(png|jpg|webp))?$/.test(n);
export const imageFile = n => n.includes('.') ? n : `${n}.webp`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shown = list => (list || []).filter(x => x && !x.hidden);
const lines = v => [].concat(v ?? []).filter(x => String(x).trim());
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : '';

// The logo's one flowing stroke, stretched across the page
const ribbon = '<svg class="ribbon" viewBox="0 0 1600 470" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M-80 60H30C78 60 100 84 118 128L214 352C250 440 384 440 420 352L522 116C558 34 690 34 726 116L826 352C862 440 996 440 1032 352L1134 116C1170 34 1302 34 1338 116L1438 352C1460 404 1500 420 1700 420"/></svg>';

// assets: { icons: {name: svg}, images: {name: [width, height]} }
// opts:   { root: path to the site root, imageUrl: name => url, preview: true inside the admin, link: slug => url }
export function createSite(data, assets, opts = {}) {
  const { site } = data;
  const pages = shown(data.pages), projects = shown(data.projects);
  const show = { phone: true, email: true, address: true, social: true, ...site.show };
  let root = opts.root ?? '', cur = '';

  const icon = n => assets.icons[n] || '';
  const href = slug => opts.link ? opts.link(slug) : (root + (slug ? slug + '/' : '')) || './';
  const page = slug => pages.find(p => p.slug === slug);
  const src = n => opts.imageUrl ? opts.imageUrl(n) : `${root}images/${imageFile(n)}`;
  const img = (n, alt, eager) => {
    const size = n && imageOk(n) && assets.images[n];
    if (!size) return '';
    return `<img src="${esc(src(n))}" alt="${esc(alt)}" width="${size[0]}" height="${size[1]}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
  };
  const paras = t => lines(t).map(x => `<p>${esc(x)}</p>`).join('');
  const heading = (s, tag = 'h2') => s.title || s.text ? `<div class="head">${s.title ? `<${tag}>${esc(s.title)}</${tag}>` : ''}${s.text ? `<p>${esc(s.text)}</p>` : ''}</div>` : '';
  const btn = (label, slug, cls = '') => label && page(slug) ? `<a class="btn ${cls}" href="${href(slug)}">${esc(label)}</a>` : '';
  const waNumber = String(site.whatsapp || '').replace(/\D/g, '');
  const waUrl = text => /^\d{8,15}$/.test(waNumber) ? `https://wa.me/${waNumber}?text=${encodeURIComponent(text || site.whatsappText || '')}` : '';
  const wa = (label, cls = '', text) => label && waUrl(text) ? `<a class="btn ${cls}" href="${esc(waUrl(text))}" target="_blank" rel="noopener">${esc(label)}</a>` : '';
  const tel = () => `<a href="tel:${esc(site.phone.replace(/[^+\d]/g, ''))}">${esc(site.phone)}</a>`;
  const mail = () => `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>`;
  const names = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', twitter: 'X (Twitter)', youtube: 'YouTube', tiktok: 'TikTok' };
  const socials = () => {
    const l = show.social ? Object.entries(site.social || {}).filter(([k, u]) => names[k] && safeUrl(u)) : [];
    return l.length ? `<ul class="social">${l.map(([k, u]) => `<li><a href="${esc(u)}" rel="noopener">${names[k]}</a></li>`).join('')}</ul>` : '';
  };

  // A project's picture, or its name on a green tile when it has none
  const screen = (p, eager) => `<span class="screen">${img(p.image, `${p.name} on screen`, eager) || `<span class="noimg">${esc(p.name)}</span>`}</span>`;
  const picked = ids => lines(ids).map(i => projects.find(p => p.id === i)).filter(Boolean);
  const toProject = p => page('project') ? `${href('project')}${opts.link ? '' : `#${p.id}`}` : '#';
  const tile = (p, eager) => `<li><a href="${esc(toProject(p))}" data-project="${esc(p.id)}">${screen(p, eager)}<span class="name">${esc(p.name)}</span><span class="kind">${esc(p.kind)}</span></a></li>`;

  const blocks = {
    hero: s => `<section class="hero"><div class="wrap"><h1>${esc(s.title)}</h1><div class="lead">${paras(s.text)}<div class="btns">${btn(s.button, s.link, 'yellow')}${btn(s.button2, s.link2, 'ghost')}</div></div></div>
      ${picked(s.projects).length ? `<div class="stage">${ribbon}<ul class="shelf" tabindex="0" aria-label="Recent projects">${picked(s.projects).map((p, i) => tile(p, i < 3)).join('')}</ul></div>` : ''}</section>`,

    banner: s => `<section class="banner"><div class="wrap"><h1>${esc(s.title)}</h1>${s.text ? `<p>${esc(s.text)}</p>` : ''}
      ${shown(s.stats).length ? `<dl class="stats">${shown(s.stats).map(x => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.number)}</dd></div>`).join('')}</dl>` : ''}</div></section>`,

    services: s => `<section class="section"><div class="wrap">${heading(s)}<ul class="services">${shown(s.items).map(v => `<li><h${s.title ? 3 : 2}>${esc(v.title)}</h${s.title ? 3 : 2}><p>${esc(v.text)}</p></li>`).join('')}</ul></div></section>`,

    work: s => { const l = picked(s.projects); return l.length ? `<section class="section leaf"><div class="wrap"><div class="row">${heading(s)}${btn(s.button, s.link, 'line')}</div><ul class="tiles">${l.map(p => tile(p)).join('')}</ul></div></section>` : ''; },

    projects: () => {
      const types = [...new Set(projects.map(p => p.type).filter(Boolean))];
      return `<section class="section list"><div class="wrap">${types.length > 1 ? `<div class="filter" role="group" aria-label="Show projects">${['All', ...types].map((t, i) => `<button type="button" data-filter="${i ? esc(t) : ''}" aria-pressed="${!i}">${esc(t)}</button>`).join('')}</div>` : ''}
      ${projects.map((p, i) => `<article class="project" id="${esc(p.id)}" data-type="${esc(p.type)}">${safeUrl(p.link) ? `<a class="pic" href="${esc(p.link)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${screen(p, i < 2)}</a>` : `<div class="pic">${screen(p, i < 2)}</div>`}
        <div><h2>${esc(p.name)}</h2><p class="kind">${esc(p.kind)}</p><p>${esc(p.text)}</p>${lines(p.points).length ? `<ul class="ticks">${lines(p.points).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${p.stack ? `<p class="stack"><strong>Built with</strong> ${esc(p.stack)}</p>` : ''}${safeUrl(p.link) ? `<a class="more" href="${esc(p.link)}" target="_blank" rel="noopener">Visit ${esc(p.name)}${icon('chevron-right')}</a>` : ''}</div></article>`).join('')}</div></section>`;
    },

    steps: s => `<section class="section"><div class="wrap">${heading(s)}<ol class="steps">${shown(s.items).map(v => `<li><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></li>`).join('')}</ol></div></section>`,

    points: s => `<section class="section"><div class="wrap side">${heading(s)}<ul class="points">${shown(s.items).map(v => `<li><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></li>`).join('')}</ul></div></section>`,

    text: s => `<section class="section"><div class="wrap side">${s.title ? `<div class="head"><h2>${esc(s.title)}</h2></div>` : '<div></div>'}<div class="prose">${paras(s.text)}</div></div></section>`,

    agency: s => `<section class="agency"><div class="wrap"><h2>${esc(s.title)}</h2><div>${paras(s.text)}${btn(s.button, s.link, 'dark')}</div></div></section>`,

    talk: s => `<section class="talk"><div class="wrap"><h2>${esc(s.title)}</h2>${s.text ? `<p>${esc(s.text)}</p>` : ''}<div class="btns">${wa(s.whatsapp, 'yellow')}${btn(s.button, s.link, 'ghost')}</div></div></section>`,

    plans: s => `<section class="section"><div class="wrap">${heading(s)}<ul class="plans">${shown(s.items).map(p => `<li${p.popular ? ' class="popular"' : ''}>${p.popular ? '<span class="tag">Most popular</span>' : ''}<h3>${esc(p.name)}</h3><p class="for">${esc(p.text)}</p><p class="price"><strong>${esc(p.price)}</strong> <span>${esc(p.per)}</span></p>
      ${wa(p.button, p.popular ? 'yellow' : '', `Hi Vast Agency, I am interested in the ${p.name} plan`)}<ul class="ticks">${lines(p.points).map(x => `<li>${esc(x)}</li>`).join('')}</ul></li>`).join('')}</ul></div></section>`,

    checklist: s => `<section class="section leaf"><div class="wrap side">${heading(s)}<ul class="dots">${lines(s.items).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></section>`,

    faq: s => `<section class="section leaf"><div class="wrap side">${heading(s)}<div class="faq">${shown(s.items).map((f, i) => `<details${i ? '' : ' open'}><summary>${esc(f.q)}${icon('chevron-down')}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></div></section>`,

    contact: s => {
      const f = { name: 'Name', email: 'Email', phone: 'Phone (optional)', service: 'What do you need?', other: 'Something else', message: 'Message', button: 'Send message', ...s.form };
      return `<section class="section"><div class="wrap contact"><div class="ways">${wa(s.whatsapp, '')}<ul>${show.phone && site.phone ? `<li>${icon('phone')}${tel()}</li>` : ''}${show.email && site.email ? `<li>${icon('mail')}${mail()}</li>` : ''}${show.address && site.address ? `<li>${icon('map-pin')}<span>${esc(site.address)}</span></li>` : ''}</ul>${socials()}</div>
    <form action="${root}contact.php" method="post" data-contact><h2>${esc(s.title)}</h2>
      <label for="c-name">${esc(f.name)}<input id="c-name" name="name" autocomplete="name" required maxlength="100"></label>
      <div class="pair"><label for="c-email">${esc(f.email)}<input id="c-email" name="email" type="email" autocomplete="email" required maxlength="150"></label>
      <label for="c-phone">${esc(f.phone)}<input id="c-phone" name="phone" type="tel" autocomplete="tel" maxlength="40"></label></div>
      <label for="c-service">${esc(f.service)}<select id="c-service" name="service">${[...lines(s.choices), f.other].map(x => `<option>${esc(x)}</option>`).join('')}</select></label>
      <label for="c-message">${esc(f.message)}<textarea id="c-message" name="message" rows="6" required maxlength="5000"></textarea></label>
      <label class="trap" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>
      <button class="btn" type="submit">${esc(f.button)}</button><p class="status" role="status"></p></form></div></section>`;
    },
  };

  const logo = (n, alt, lazy) => { const [w, h] = assets.images[n] || [560, 311]; return `<img src="${esc(src(n))}" alt="${esc(alt)}" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''}>`; };
  const client = cls => site.clientArea?.text && safeUrl(site.clientArea.url) ? `<a class="btn ${cls}" href="${esc(site.clientArea.url)}">${esc(site.clientArea.text)}</a>` : '';

  const header = () => `<a class="skip" href="#main">Skip to content</a><header class="top"><div class="wrap">
    <a class="logo" href="${href('')}" aria-label="${esc(site.name)}, home">${logo(site.logoDark, '')}</a>
    <button class="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">${icon('menu')}${icon('x')}</button>
    <nav id="menu" aria-label="Main"><ul>${pages.filter(p => !p.noMenu).map(p => `<li><a href="${href(p.slug)}"${p.slug === cur ? ' aria-current="page"' : ''}>${esc(p.nav)}</a></li>`).join('')}</ul>${client('')}</nav></div></header>`;

  const footLink = l => l.url ? (safeUrl(l.url) ? `<li><a href="${esc(l.url)}">${esc(l.label)}</a></li>` : '') : page(l.page) ? `<li><a href="${href(l.page)}">${esc(l.label)}</a></li>` : '';
  const footer = () => `<footer><div class="wrap cols"><div class="about">${logo(site.logoLight, site.name, true)}<p>${esc(site.tagline)}</p>${socials()}</div>
    ${shown(site.footer.columns).map(c => `<div><h2>${esc(c.title)}</h2><ul>${shown(c.links).map(footLink).join('')}</ul></div>`).join('')}
    ${site.footer.contact ? `<div><h2>${esc(site.footer.contactTitle)}</h2><ul>${show.phone && site.phone ? `<li>${tel()}</li>` : ''}${show.email && site.email ? `<li>${mail()}</li>` : ''}${show.address && site.address ? `<li>${esc(site.address)}</li>` : ''}</ul></div>` : ''}</div>
    <p class="wrap copy">${esc(site.footer.copyright.replace('{year}', new Date().getFullYear()))}</p></footer>
    <button class="to-top" type="button" aria-label="Back to top">${icon('arrow-up')}</button>`;

  const mark = (html, i) => opts.preview ? html.replace('<section', `<section data-s="${i}"`) : html;
  const pageBody = p => (p.sections || []).map((s, i) => s.hidden || !blocks[s.type] ? '' : mark(blocks[s.type](s), i)).join('\n');

  const colour = ['ink', 'green', 'leaf', 'yellow'].filter(k => /^#[0-9a-f]{6}$/i.test(site.colors?.[k] || '')).map(k => `--${k}:${site.colors[k]}`).join(';');
  const share = `${site.url}/images/${imageFile(site.share)}`;

  function doc({ title, description, slug, body, noindex }) {
    const url = `${site.url}/${slug ? slug + '/' : ''}`;
    const org = { '@context': 'https://schema.org', '@type': 'ProfessionalService', name: site.name, url: site.url, image: share, ...(show.phone && site.phone && { telephone: site.phone }), ...(show.email && site.email && { email: site.email }), ...(show.address && site.address && { address: site.address }) };
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#ffffff">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(site.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(share)}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(org).replace(/</g, '\\u003c')}</script>`}
<link rel="icon" href="${esc(src(site.icon))}">
<link rel="preload" href="${root}fonts/unbounded.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}style.css">
${colour ? `<style>:root{${colour}}</style>\n` : ''}</head>
<body>
${header()}
<main id="main" tabindex="-1">${body}</main>
${footer()}
${opts.preview ? '' : `<script src="${root}site.js"></script>\n`}</body>
</html>
`;
  }

  return {
    pages, posts: [],
    page(slug) {
      if (opts.root === undefined) root = slug ? '../' : '';
      cur = slug;
      const p = page(slug);
      return p ? doc({ ...p, body: pageBody(p) }) : this.missing(root || '/');
    },
    missing(base) {
      root = base; cur = '404';
      const m = site.missing;
      return doc({ title: `Page not found | ${site.name}`, description: 'Page not found', slug: '404', noindex: true, body: `<section class="banner"><div class="wrap"><h1>${esc(m.title)}</h1><p>${esc(m.text)}</p><div class="btns">${btn(m.button, '')}</div></div></section>` });
    },
  };
}
