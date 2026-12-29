{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Menu
  const nav = $('#menu'), burger = $('.burger');
  const setMenu = on => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); document.body.style.overflow = on ? 'hidden' : ''; };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', e => { if (e.target.closest('#menu a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width: 941px)').addEventListener('change', () => setMenu(false));

  // Projects filter
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-filter]'); if (!b) return;
    $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('.project').forEach(p => { p.hidden = !!b.dataset.filter && p.dataset.type !== b.dataset.filter; });
  });

  // Back to top
  const up = $('.to-top');
  addEventListener('scroll', () => up.classList.toggle('on', scrollY > 900), { passive: true });
  up.addEventListener('click', () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }));

  // Contact form
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-contact]'); if (!form) return;
    e.preventDefault();
    const out = $('.status', form), btn = $('button', form);
    const say = (t, bad) => { out.textContent = t; out.classList.toggle('bad', !!bad); };
    if (window.previewOnly || location.hostname.endsWith('.github.io')) return say('This is a preview, so nothing was sent. The form sends once the site is live.');
    btn.disabled = true; say('Sending…');
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const j = await res.json();
      if (j.ok) form.reset();
      say(j.message, !j.ok);
    } catch { say('The message was not sent. Check your connection and try again.', true); }
    btn.disabled = false;
  });
}
