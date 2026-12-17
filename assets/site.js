function updateLocation() {
  const target = document.getElementById(window.location.hash.slice(1));
  if (target?.matches('details')) target.open = true;

}
window.addEventListener('hashchange', updateLocation);
updateLocation();

// Enhance photographs only. The original file links still work without JavaScript.
(() => {
  const photos = [...document.querySelectorAll(
    'main img.portrait, .story-prints img, .photo-view img, .event-photo img, .mentoring-photos img'
  )];
  if (!photos.length) return;
  const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const album = document.querySelector('.story-prints');
  const viewer = document.getElementById('origin-photo-dialog') || document.createElement('dialog');
  const supported = typeof viewer.showModal === 'function';
  let active = 0;
  let opener;
  let raised;
  let swipedUntil = 0;

  function lower() {
    if (!raised) return;
    raised.classList.remove('is-lifted');
    for (const prop of ['--grow', '--shift-x','--shift-y']) raised.style.removeProperty(prop);
    raised = null;
  }
  function lift(img) {
    lower();
    if (motion.matches || !mouse.matches || viewer.open) return;
    const target = img.closest('.story-prints figure') || img;
    const box = target.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    const edge = 12;
    const ratio = Math.min(box.width < 250 ? 1.34 : 1.17, (w - 2*edge)/box.width);
    if (ratio <= 1) return;
    const offset = (start, size, limit) => {
      const extra = size * (ratio - 1) / 2;
      return Math.min(limit - edge - (start + size + extra), Math.max(0, edge - (start - extra)));
    };
    target.style.setProperty('--grow', String(ratio));
    target.style.setProperty('--shift-x', offset(box.left,box.width,w) + 'px');
    target.style.setProperty('--shift-y', (box.height * ratio > h - 2*edge ? 0 : offset(box.top,box.height,h)) + 'px');
    target.classList.add('is-lifted');
    raised = target;
  }

  if (supported) {
    viewer.id ||= 'photo-viewer';
    viewer.className = 'photo-viewer';
    viewer.setAttribute('aria-label','Photo viewer');
    viewer.innerHTML = '<div class="pv-actions"><button type="button" data-prev aria-label="Previous photo">←</button><span class="pv-count"></span><button type="button" data-next aria-label="Next photo">→</button><button type="button" data-close autofocus>Close</button></div><img alt=""><p aria-live="polite"></p>';
    if (!viewer.isConnected) document.body.append(viewer);
    viewer.querySelector('[data-close]').onclick = () => viewer.close();
    viewer.querySelector('[data-next]').onclick = () => show(active + 1);
    viewer.querySelector('[data-prev]').onclick = () => show(active - 1);
    viewer.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') show(active + 1);
      if (e.key === 'ArrowLeft') show(active - 1);
    });
    viewer.addEventListener('click', e => {
      if (e.target !== viewer) return;
      const r = viewer.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) viewer.close();
    });
    viewer.addEventListener('close', () => {
      viewer.querySelector('img').removeAttribute('src');
      opener?.focus({preventScroll:true});
    });
  }
  function show(number) {
    active = (number + photos.length) % photos.length;
    const img = photos[active], big = viewer.querySelector('img');
    const largest = img.getAttribute('srcset')?.split(',').pop().trim().split(/\s+/)[0];
    const fallback = img.currentSrc || img.src;
    big.onerror = () => { big.onerror = null; big.src = fallback; };
    big.alt = img.alt;
    big.src = largest || fallback;
    viewer.querySelector('.pv-count').textContent = (active + 1) + ' / ' + photos.length;
    const caption = img.closest('figure')?.querySelector('figcaption');
    viewer.querySelector('p').textContent = caption && !img.closest('.mentoring-photos') ?
      caption.textContent.trim().split(' · LinkedIn')[0].replace(' Open for full size.', '') : img.alt;
  }
  function enable(control, getPhoto) {
    if (!supported) return;
    control.setAttribute('aria-haspopup','dialog');
    control.setAttribute('aria-controls',viewer.id);
    if (control.tagName !== 'A') {
      control.setAttribute('role','button');
      control.tabIndex = 0;
      control.setAttribute('aria-label',control === album ? 'Enlarge the current photo' : 'Enlarge photo. ' + getPhoto().alt);
    }
    function open() {
      lower();
      opener = control;
      show(photos.indexOf(getPhoto()));
      viewer.showModal();
    }
    control.addEventListener('keydown', e => {
      if ((e.key === ' ' || e.key === 'Enter') && control.tagName !== 'A') {
        e.preventDefault(); open();
      }
    });
    control.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      if (control === album && Date.now() < swipedUntil) return;
      open();
    });
  }

  for (const img of photos) {
    const figure = img.closest('.story-prints figure');
    const target = figure || img;
    target.classList.add('zoomable-photo');
    target.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && (!figure || figure.dataset.depth === '0')) lift(img);
    });
    target.addEventListener('pointerleave', () => { if (target === raised) lower(); });
    if (!figure) enable(img.closest('a') || img, () => img);
  }
  if (album) {
    let start;
    album.addEventListener('pointerdown', e => { start = [e.clientX, e.clientY]; });
    album.addEventListener('pointerup', e => {
      if (start && Math.hypot(start[0]-e.clientX, start[1]-e.clientY) > 8) {
        swipedUntil = Date.now()+350;
        lower();
      }
      start = null;
    });
    album.addEventListener('pointercancel', () => { start = null; });
    enable(album, () => album.querySelector('figure[data-depth="0"] img') || album.querySelector('img'));
  }
  window.addEventListener('resize',lower);
  window.addEventListener('scroll',lower,{ passive:true });
  motion.addEventListener('change',lower);
})();

const localTime = document.querySelector('.local-time');
if (localTime) {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
  const tick = () => { localTime.textContent = fmt.format(new Date()); };
  tick();
  localTime.closest('.footer-time').hidden = false;
  setInterval(tick, 30000);
}

document.querySelectorAll('.route-pin').forEach(link => {
  const sync = () => link.hash === window.location.hash ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current');
  window.addEventListener('hashchange', sync); sync();
});

const flight = document.querySelector('.flight');
if (flight) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FLAP = 'ABCDEFGHIJKLMNOPRSTUVYZ0123456789';
  const NS = 'http://www.w3.org/2000/svg';
  const rows = [...flight.querySelectorAll('.fb-row')];
  const cells = [];
  rows.forEach((row, r) => {
    let k = 0;
    row.querySelectorAll('.fb-g').forEach(g => {
      const w = Number(g.style.getPropertyValue('--w'));
      const text = g.textContent.trim().padEnd(w, ' ');
      g.textContent = '';
      g.setAttribute('aria-hidden', 'true');
      [...text].forEach(ch => {
        const cell = document.createElement('span');
        cell.className = 'fb-cell';
        cell.textContent = ch;
        g.append(cell);
        cells.push({ cell, ch, settle: 250 + r * 220 + (k++) * 28, seed: k * 13 + r * 31 });
      });
    });
  });

  const S = 374 / 760;
  const q2c = (p0, q, p1) => [p0, [p0[0] + 2 / 3 * (q[0] - p0[0]), p0[1] + 2 / 3 * (q[1] - p0[1])], [p1[0] + 2 / 3 * (q[0] - p1[0]), p1[1] + 2 / 3 * (q[1] - p1[1])], p1];
  const legs = [
    { ox: 0, c: q2c([455.3, 258.9], [449, 236], [513.8, 208.6]) },
    { ox: 0, c: q2c([513.8, 208.6], [343, 173], [189.3, 134.1]) },
    { ox: 384, c: [[664.9, 286.9], [490, 78], [227, 72], [136.9, 277.9]] },
    { ox: 384, c: [[136.9, 277.9], [278, 153], [487, 134], [664.9, 286.9]], dashed: true }
  ].map(l => ({ ...l, c: l.c.map(([x, y]) => [l.ox + x * S, 8 + y * S]) }));
  const bez = (c, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]); };
  const dPath = (c, upto) => { let d = ''; for (let k = 0; k <= 50 * upto; k++) { const [x, y] = bez(c, k / 50); d += (k ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return d; };
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };

  const svg = flight.querySelector('.fb-lines');
  const routes = legs.map(l => {
    svg.append(el('path', { d: dPath(l.c, 1), fill: 'none', stroke: '#cdd5d0', 'stroke-width': 1.2, 'stroke-dasharray': '2 4' }));
    const p = el('path', { d: '', fill: 'none', stroke: l.dashed ? '#345f70' : '#a54b33', 'stroke-width': 1.8, 'stroke-linecap': 'round' });
    if (l.dashed) p.setAttribute('stroke-dasharray', '4 6');
    svg.append(p);
    return p;
  });
  [[legs[0].c[0], 'GZT', -34, 14], [legs[0].c[3], 'EZS', 8, -6], [legs[1].c[3], 'IST', 8, -6], [legs[2].c[3], 'BOS', 8, -6], [legs[2].c[0], 'IST', -30, -6]].forEach(([at, code, dx, dy]) => {
    svg.append(el('circle', { cx: at[0], cy: at[1], r: 3.6, fill: '#fff', stroke: '#97442d', 'stroke-width': 1.6 }));
    const t = el('text', { x: at[0] + dx, y: at[1] + dy, 'font-size': 11, 'font-weight': 700, 'font-family': 'ui-monospace, Menlo, monospace', fill: '#151b23', stroke: '#f7f8f6', 'stroke-width': 3, 'paint-order': 'stroke' });
    t.textContent = code;
    svg.append(t);
  });
  const halo = el('circle', { r: 10, fill: '#97442d', opacity: 0 });
  const plane = el('path', { d: 'M7 0 L-5 -5 L-2 0 L-5 5 Z', fill: '#97442d', opacity: 0 });
  svg.append(halo, plane);

  let raf, next, chain = false;
  const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const show = (active, e) => {
    rows.forEach((row, i) => row.classList.toggle('is-active', i === active));
    legs.forEach((l, i) => {
      const upto = i < active ? 1 : i === active ? e : 0;
      routes[i].setAttribute('d', upto ? dPath(l.c, upto) : '');
      routes[i].setAttribute('opacity', i === active ? 1 : .55);
      routes[i].setAttribute('stroke-width', i === active ? 2.4 : 1.8);
    });
    if (active < 0) { halo.setAttribute('opacity', 0); plane.setAttribute('opacity', 0); return; }
    const c = legs[active].c, [x, y] = bez(c, e), [x2, y2] = bez(c, Math.min(1, e + .01));
    halo.setAttribute('cx', x); halo.setAttribute('cy', y); halo.setAttribute('opacity', .14);
    plane.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + (Math.atan2(y2 - y, x2 - x) * 180 / Math.PI) + ')');
    plane.setAttribute('opacity', 1);
  };
  const fly = (i, keepGoing) => {
    cancelAnimationFrame(raf); clearTimeout(next);
    chain = keepGoing;
    const start = performance.now(), dur = reduced ? 1 : 1500;
    const step = now => {
      const p = Math.min(1, (now - start) / dur);
      show(i, ease(p));
      if (p < 1) raf = requestAnimationFrame(step);
      else if (chain && i < legs.length - 1) next = setTimeout(() => fly(i + 1, true), 1100);
    };
    raf = requestAnimationFrame(step);
  };
  const flip = () => {
    const start = performance.now(), end = Math.max(...cells.map(c => c.settle)) + 60;
    const tick = () => {
      const t = performance.now() - start;
      cells.forEach(c => { c.cell.textContent = t >= c.settle ? c.ch : FLAP[(Math.floor(t / 60) * 7 + c.seed) % FLAP.length]; });
      if (t < end) setTimeout(tick, 55); else fly(0, true);
    };
    tick();
  };
  rows.forEach((row, i) => row.addEventListener('click', () => fly(i, false)));
  if (reduced) { show(legs.length - 1, 1); }
  else {
    show(-1, 0);
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { io.disconnect(); flip(); }
    }, { threshold: .35 });
    io.observe(flight);
  }
}

const bindingDemo = document.querySelector('.binding-demo');
if (bindingDemo) {
  const views = [
    { titleFirst: false, chair: 'Deniz', note: 'Deniz is board chair and Selin is a board member.' },
    { titleFirst: true, chair: 'Deniz', note: 'The title column moves first. Same assignment, so the answer must not change.' },
    { titleFirst: false, chair: 'Selin', note: 'Same names and titles on the page, but they change owners. The answer must change.' }
  ];
  const buttons = [...bindingDemo.querySelectorAll('[data-view]')];
  const rowsEls = [...bindingDemo.querySelectorAll('tr')];
  const render = i => {
    const v = views[i];
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    rowsEls.forEach(tr => {
      const cells = [...tr.children];
      const name = cells.find(c => c.dataset.col === 'name'), title = cells.find(c => c.dataset.col === 'title');
      if (v.titleFirst) tr.prepend(title); else tr.prepend(name);
      if (tr.dataset.person) {
        const chair = tr.dataset.person === v.chair;
        title.textContent = chair ? 'Board Chair' : 'Board Member';
        tr.classList.toggle('is-chair', chair);
      }
    });
    bindingDemo.querySelector('.binding-result').textContent = v.chair === 'Deniz' ? 'Deniz A.' : 'Selin K.';
    bindingDemo.querySelector('.binding-note').textContent = v.note;
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => render(i)));
  render(0);
}
