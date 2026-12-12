// The navigation stays visible if scripts are disabled.
const header = document.querySelector('.masthead');
const toggle = header.querySelector('.menu-toggle');
const mobileHeader = window.matchMedia('(max-width: 50rem)');
const setMenu = open => toggle.setAttribute('aria-expanded', String(open));
const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

toggle.hidden = false;
toggle.addEventListener('click', () => setMenu(!isOpen()));
mobileHeader.addEventListener('change', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && isOpen()) {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
window.addEventListener('pageshow', () => setMenu(false));

const sectionLinks = document.querySelectorAll('.topic-nav a');
function updateLocation() {
  const target = document.getElementById(window.location.hash.slice(1));
  if (target?.matches('details') && !target.open) {
    target.open = true;
    target.scrollIntoView();
  }
  sectionLinks.forEach(link => {
    if (link.hash === window.location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', updateLocation);
updateLocation();

const photoLink = document.querySelector('.photo-view');
const photoDialog = document.getElementById('origin-photo-dialog');
if (photoLink && typeof photoDialog?.showModal === 'function') {
  const displayedPhoto = photoLink.querySelector('img');
  const enlargedPhoto = photoDialog.querySelector('img');
  photoDialog.addEventListener('click', event => {
    if (event.target === photoDialog) photoDialog.close();
  });
  photoLink.setAttribute('aria-haspopup', 'dialog');
  photoLink.setAttribute('aria-controls', photoDialog.id);
  photoLink.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    enlargedPhoto.src = photoLink.href;
    enlargedPhoto.alt = displayedPhoto.alt;
    photoDialog.showModal();
  });
}

const clock = document.querySelector('.clock');
if (clock) {
  const local = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const tick = () => { clock.textContent = local.format(new Date()); };
  tick();
  clock.hidden = false;
  setInterval(tick, 1000);
}

const contact = document.querySelector('.contact-sheet');
if (contact?.showModal) {
  const link = contact.querySelector('a[href^="mailto:"]');
  const status = contact.querySelector('.copy-message');
  document.querySelectorAll('[data-contact]').forEach(trigger => {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      status.textContent = '';
      contact.showModal();
    });
  });
  contact.addEventListener('click', e => {
    if (e.target !== contact) return;
    const r = contact.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) contact.close();
  });
  contact.querySelector('.copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link.textContent.trim());
      status.textContent = 'Email address copied.';
    } catch {
      window.getSelection().selectAllChildren(link);
      status.textContent = 'Email selected. Use your device’s Copy command.';
    }
  });
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !calm.matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      if (entry.boundingClientRect.top > 0) entry.target.classList.add('revealed');
    }
  }, { threshold: .08 });
  document.querySelectorAll('.section-head,.about-copy,.album-book,.press li,.inside .project,.activity-list > li').forEach(el=>reveal.observe(el));
}

const flight = document.querySelector('.flight');
if (flight) {
  flight.querySelector('.board-hint').hidden = false;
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

  let raf, next, flipping, chain = false;
  const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const show = (active, e) => {
    rows.forEach((row, i) => {
      row.classList.toggle('is-active', i === active);
      row.setAttribute('aria-pressed', String(i === active));
    });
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
      if (t < end) flipping = setTimeout(tick, 55); else fly(0, true);
    };
    tick();
  };
  let observer;
  rows.forEach((row, i) => row.addEventListener('click', () => {
    // A selection during the departure animation takes priority over autoplay.
    observer?.disconnect();
    clearTimeout(flipping);
    cells.forEach(({ cell, ch }) => { cell.textContent = ch; });
    fly(i, false);
  }));
  if (reduced || !('IntersectionObserver' in window)) { show(legs.length - 1, 1); }
  else {
    show(-1, 0);
    observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { observer.disconnect(); flip(); }
    }, { threshold: .35 });
    observer.observe(flight);
  }
}

const bindingDemo = document.querySelector('.binding-demo');
if (bindingDemo) {
  bindingDemo.querySelector('.binding-tabs').hidden = false;
  const views = [
    { titleFirst: false, chair: 'Deniz', note: 'Deniz is board chair and Selin is a board member.' },
    { titleFirst: true, chair: 'Deniz', note: 'The title column moved to the left. Deniz is still the chair.' },
    { titleFirst: false, chair: 'Selin', note: 'The names stayed in place. Swapping the titles makes Selin the chair.' }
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
