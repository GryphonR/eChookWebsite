/* Small page behaviours: the mobile menu, "show all" toggles, and a compact news list on phones. */
(() => {
  const btn = document.querySelector('.menu-btn');
  const top = document.querySelector('.top');
  if (btn && top) {
    const set = open => { top.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', () => set(!top.classList.contains('open')));
    top.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  document.querySelectorAll('.more-btn').forEach(b => {
    const box = document.getElementById(b.getAttribute('aria-controls'));
    if (!box) return;
    const label = b.textContent;
    b.addEventListener('click', () => {
      const open = box.classList.toggle('open');
      b.setAttribute('aria-expanded', String(open));
      b.textContent = open ? 'Show less' : label;
    });
  });

  // News: image cards on wide screens, a compact list with small thumbnails on phones.
  const news = document.querySelector('echook-news');
  if (news) {
    const mq = matchMedia('(max-width: 700px)');
    const apply = () => {
      news.setAttribute('layout', mq.matches ? 'list' : 'cards');
      news.setAttribute('images', 'true');
      news.setAttribute('count', mq.matches ? '3' : '4');
    };
    apply();
    mq.addEventListener('change', apply);
  }
})();
