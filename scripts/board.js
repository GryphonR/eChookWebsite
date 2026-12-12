/* Draws the circuit-board traces in the hero: one trace from the chip to each first-row
   category card, plus faint background traces. Like a real board, no two traces cross or
   touch: live traces get their own chip pin and nest outward, and background traces are
   only placed where they keep clear of everything already drawn. */
(() => {
  const svg = document.getElementById('board');
  const hero = document.getElementById('hero');
  const routes = document.getElementById('routes');
  if (!svg || !hero || !routes) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PITCH = 8;      // chip pin spacing
  const CHAM = 10;      // 45 degree chamfer size
  const LEVEL = 12;     // vertical spacing between nested live traces
  const CLEAR = 9;      // minimum gap between any two traces

  // Shortest distance between segments ab and cd (0 if they cross).
  const segDist = (a, b, c, d) => {
    const pt = (p, s, e) => {
      const dx = e.x - s.x, dy = e.y - s.y, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, ((p.x - s.x) * dx + (p.y - s.y) * dy) / L)) : 0;
      return Math.hypot(p.x - (s.x + t * dx), p.y - (s.y + t * dy));
    };
    const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
    if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) return 0;
    return Math.min(pt(a, c, d), pt(b, c, d), pt(c, a, b), pt(d, a, b));
  };
  const toSegs = pts => pts.slice(1).map((p, i) => [pts[i], p]);
  const toPath = pts => 'M' + pts.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L');

  const draw = () => {
    const H = hero.getBoundingClientRect();
    const W = H.width, Ht = H.height;
    const rr = routes.getBoundingClientRect();
    const lb = hero.querySelector('.lede').getBoundingClientRect().bottom - H.top;
    const top = rr.top - H.top, gap = top - lb;
    const hubY = lb + gap * 0.38, hubX = W / 2;
    const cw = 64, ch = 26;
    const sy = hubY + ch / 2 + 8;

    // first-row pads only, left to right (pads hidden by CSS on small screens are skipped)
    let pads = [...routes.querySelectorAll('.pad')].filter(p => p.offsetWidth).map(p => {
      const r = p.getBoundingClientRect();
      return { x: r.left - H.left + r.width / 2, y: r.top - H.top + r.height / 2 };
    });
    const minY = Math.min(...pads.map(p => p.y));
    pads = pads.filter(p => p.y - minY < 4).sort((a, b) => a.x - b.x);

    // each pad gets its own pin, in the same left-to-right order
    const n = pads.length;
    pads.forEach((p, i) => { p.pin = hubX + (i - (n - 1) / 2) * PITCH; });

    // outer traces turn first (highest), inner ones nest below them
    pads.filter(p => p.x < p.pin - 2).forEach((p, k) => { p.level = k; });
    pads.filter(p => p.x > p.pin + 2).reverse().forEach((p, k) => { p.level = k; });

    const live = [];
    const used = [];
    pads.forEach(p => {
      const endY = p.y - 7;
      let pts;
      if (p.level === undefined) {
        pts = [{ x: p.pin, y: sy }, { x: p.pin, y: endY }];
      } else {
        const dir = p.x < p.pin ? -1 : 1;
        const turn = Math.min(sy + 6 + p.level * LEVEL, endY - 2 * CHAM - 4);
        pts = [
          { x: p.pin, y: sy },
          { x: p.pin, y: turn },
          { x: p.pin + dir * CHAM, y: turn + CHAM },
          { x: p.x - dir * CHAM, y: turn + CHAM },
          { x: p.x, y: turn + 2 * CHAM },
          { x: p.x, y: endY }
        ];
      }
      live.push(pts);
      used.push(...toSegs(pts));
    });

    // keep the background traces off the chip and its pins
    const bx0 = hubX - cw / 2 - 10, bx1 = hubX + cw / 2 + 10, by0 = hubY - ch / 2 - 10, by1 = sy;
    used.push(
      [{ x: bx0, y: by0 }, { x: bx1, y: by0 }], [{ x: bx1, y: by0 }, { x: bx1, y: by1 }],
      [{ x: bx1, y: by1 }, { x: bx0, y: by1 }], [{ x: bx0, y: by1 }, { x: bx0, y: by0 }]
    );

    let out = '';
    // faint background traces in the gap above the cards, seeded so the board looks the same each time
    let s = 7;
    const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const clearOf = segs => segs.every(a => used.every(b => segDist(a[0], a[1], b[0], b[1]) >= CLEAR));
    let placed = 0;
    for (let tries = 0; tries < 200 && placed < 16; tries++) {
      const y = lb + 14 + rnd() * Math.max(0, gap - 44), x = rnd() * W;
      const len = 40 + rnd() * 160, d = rnd() > .5 ? 1 : -1;
      if (y + 14 > top - 12) continue;
      const pts = [
        { x, y },
        { x: x + len * .6 * d, y },
        { x: x + len * .6 * d + 14 * d, y: y + 14 },
        { x: x + len * d + 14 * d, y: y + 14 }
      ];
      const segs = toSegs(pts);
      segs.push([{ x: x - 4, y }, { x: x + 4, y }]); // room for the via
      if (!clearOf(segs)) continue;
      used.push(...segs);
      placed++;
      out += `<path class="trace dim" d="${toPath(pts)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="none" stroke="#3a2430" stroke-width="2"/>`;
    }

    // chip with pins
    for (let i = -3; i <= 3; i++) out += `<path d="M${hubX + i * PITCH} ${hubY - ch / 2}v-8M${hubX + i * PITCH} ${hubY + ch / 2}v8" stroke="#555" stroke-width="2"/>`;
    const paths = live.map(toPath);
    paths.forEach(p => { out += `<path class="trace" d="${p}"/>`; });
    out += `<rect x="${hubX - cw / 2}" y="${hubY - ch / 2}" width="${cw}" height="${ch}" rx="3" fill="#1f1f1f" stroke="#555"/><circle cx="${hubX - cw / 2 + 7}" cy="${hubY - ch / 2 + 7}" r="2" fill="#666"/>`;
    if (!still) paths.forEach((p, i) => {
      out += `<circle r="4" class="pulse"><animateMotion dur="${2.6 + i * .4}s" begin="${i * .7}s" repeatCount="indefinite" path="${p}"/></circle>`;
    });
    svg.setAttribute('viewBox', `0 0 ${W} ${Ht}`);
    svg.innerHTML = out;
  };
  const ro = new ResizeObserver(draw);
  ro.observe(hero);
  draw();
})();
