(() => {
  'use strict';

  const tau = 2 * Math.PI;
  function dot(ctx, x, y, radius) {
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, tau);
  }

  // Each study uses the same 300 × 220 drawing space and the site's own palette.
  function circular(ctx, t, colors) {
    const { ink, paper, muted, rule, link, route, font } = colors;
    const sheet = (x, y, rotation, fill) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.translate(-68, -86);
      ctx.fillStyle = fill;
      ctx.shadowColor = ink + '24';
      ctx.shadowBlur = 13;
      ctx.shadowOffsetY = 5;
      ctx.fillRect(0, 0, 136, 172);
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = ink + '20';
      ctx.lineWidth = .6;
      ctx.strokeRect(0, 0, 136, 172);
    };
    sheet(166, 110, .205, link);
    ctx.restore();
    sheet(155, 109, .04, rule);
    ctx.restore();
    sheet(143, 110, -.15, paper);
    ctx.fillStyle = muted;
    ctx.font = '600 7px ' + font;
    ctx.fillText('DOC / 01', 12, 19);
    ctx.fillStyle = ink;
    for (let i = 0; i < 28; i += 3) ctx.fillRect(96 + i, 12, i % 2 ? 1.8 : .9, 8);
    ctx.font = '600 12px ' + font;
    ctx.fillText('Signature circular', 12, 41);
    ctx.fillStyle = muted + '85';
    [112, 97, 107, 68].forEach((w, i) => ctx.fillRect(12, 51 + 5 * i, w, 1.15));
    ctx.fillStyle = link + '10';
    ctx.fillRect(12, 77, 112, 20);
    ctx.strokeStyle = link;
    ctx.lineWidth = .85;
    ctx.strokeRect(12, 77, 112, 20);
    ctx.fillStyle = link;
    ctx.font = '600 8px ' + font;
    ctx.textAlign = 'center';
    ctx.fillText('Two signatures required', 68, 90);
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = '600 8px ' + font;
    ctx.fillText('Alex R.', 12, 113);
    ctx.fillText('Sam K.', 74, 113);
    ctx.fillStyle = muted;
    ctx.font = '7px ' + font;
    ctx.fillText('Board Chair', 12, 123);
    ctx.fillText('Director', 74, 123);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(13, 150);
    ctx.bezierCurveTo(54, 111, 22, 149, 26, 153);
    ctx.bezierCurveTo(30, 156, 46, 117, 35, 142);
    ctx.bezierCurveTo(29, 158, 45, 136, 44, 144);
    ctx.bezierCurveTo(44, 149, 48, 141, 59, 141);
    ctx.moveTo(17, 145);
    ctx.lineTo(40, 140);
    ctx.moveTo(96, 135);
    ctx.bezierCurveTo(70, 137, 98, 144, 88, 150);
    ctx.bezierCurveTo(73, 161, 66, 149, 95, 143);
    ctx.bezierCurveTo(100, 142, 90, 153, 105, 138);
    ctx.bezierCurveTo(116, 126, 94, 149, 105, 146);
    ctx.lineTo(122, 139);
    ctx.stroke();
    ctx.fillStyle = rule;
    ctx.fillRect(12, 158, 48, .9);
    ctx.fillRect(74, 158, 48, .9);
    const scan = 86 + 72 * Math.sin(t * tau / 6 - .52);
    const glow = ctx.createLinearGradient(0, scan - 16, 0, scan + 2);
    glow.addColorStop(0, route + '00');
    glow.addColorStop(1, route + '29');
    ctx.fillStyle = glow;
    ctx.fillRect(0, scan - 16, 136, 16);
    ctx.fillStyle = route;
    ctx.fillRect(-9, scan, 154, 1.5);
    ctx.fillRect(-10, scan - 2, 5, 5);
    ctx.fillRect(141, scan - 2, 5, 5);
    ctx.restore();
  }

  // Synthetic graph. Compute neighbourhoods once and project the rotating points each frame.
  function createGraph() {
    let seed = 1863;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const count = 244;
    const nodes = Array.from({ length: count }, (_, i) => {
      const a = i * 2.39996323;
      const z = 1 - 2 * (i + .5) / count;
      const r = Math.sqrt(1 - z * z);
      const d = (.48 + .52 * Math.cbrt(random())) * 99;
      return [Math.cos(a) * r * d, Math.sin(a) * r * d, z * d];
    });
    const edges = [];
    nodes.forEach(([x, y, z], i) => {
      const distances = nodes.map(([a, b, c], j) => [(a-x)**2 + (b-y)**2 + (c-z)**2, j]);
      for (const [, j] of distances.sort((a,b) => a[0] - b[0]).slice(1, 8)) {
        if (i < j) edges.push([i, j]);
      }
    });
    const path = [19, 16, 37, 76, 178, 149];
    return (ctx, t, colors) => {
      const angle = .84 + t * tau / 24;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const points = nodes.map(([x, y, z]) => {
        const u = x * cos - z * sin, v = x * sin + z * cos;
        const scale = 300 / (324 - .96 * v - .28 * y);
        return [150 + u * scale, 110 + (.96 * y - .28 * v) * scale, scale];
      });
      ctx.lineWidth = .65;
      for (const [i, opacity] of ['31','62','9a'].entries()) {
        ctx.beginPath();
        for (const [from, to] of edges) {
          const [x,y,d] = points[from];
          if ((d < .85 ? 0 : d < 1 ? 1 : 2) !== i) continue;
          ctx.moveTo(x,y);
          ctx.lineTo(points[to][0], points[to][1]);
        }
        ctx.strokeStyle = colors.ink + opacity;
        ctx.stroke();
      }
      ctx.beginPath();
      points.forEach(([x,y,d], i) => dot(ctx, x, y, (i % 9 === 0 ? 2.7 : 1.35) * d * d));
      ctx.fillStyle = colors.ink;
      ctx.fill();
      ctx.beginPath();
      for (const i of path) ctx.lineTo(points[i][0], points[i][1]);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = colors.route;
      ctx.stroke();
      for (const i of path) {
        const [x, y, d] = points[i];
        ctx.fillStyle = colors.paper;
        ctx.beginPath();
        dot(ctx, x, y, 6 * d);
        ctx.lineWidth = 1.15;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        dot(ctx, x, y, 3.95 * d);
        ctx.fillStyle = colors.route;
        ctx.fill();
      }
      const step = (t % 6) * (path.length - 1) / 6;
      const i = Math.floor(step);
      const [x,y] = points[path[i]], [a,b] = points[path[i + 1]];
      ctx.beginPath();
      dot(ctx, x + (a-x)*(step-i), y + (b-y)*(step-i), 2.25);
      ctx.fill();
    };
  }

  function futureOps(ctx, t, colors) {
    const { ink, paper, link, route } = colors;
    // A new scan settles onto the stack while the processed page exits below.
    const cycle = (t % 3) / 3;
    const ease = v => .5 - .5 * Math.cos(Math.PI * Math.max(0, Math.min(v, 1)));
    const move = ease((cycle - .12) / .73);
    ctx.save();
    ctx.translate(150, 114);
    ctx.rotate(-.155);
    for (let i = 11; i >= 0; i--) {
      const level = i + move - 1;
      const arriving = i === 0 ? 1 - move : 0;
      const leaving = i === 11 ? move : 0;
      const offset = arriving * 42 - leaving * 42;
      ctx.save();
      ctx.globalAlpha = 1 - arriving - leaving;
      ctx.translate(offset, -48 + 9.5 * level - offset * .67);
      ctx.transform(1, 0, -.64, 1, 0, 0);
      ctx.translate(-69, -36);
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, 138, 72);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.45;
      ctx.strokeRect(0, 0, 138, 72);
      ctx.fillStyle = link;
      ctx.fillRect(6, 63, 40, 4);
      if (i < 2) {
        ctx.fillStyle = paper;
        ctx.fillRect(1, 1, 136, 70);
        ctx.fillStyle = link;
        ctx.fillRect(11, 9, 16, 12);
        ctx.fillStyle = ink;
        ctx.fillRect(34, 10, 48, 3);
        ctx.fillRect(34, 16, 36, 2);
        ctx.fillStyle = route;
        ctx.fillRect(108, 10, 18, 4);
        ctx.fillStyle = ink;
        for (let x = 11; x < 125; x += 4) ctx.fillRect(x, 29, x % 3 ? 1.55 : 3, 22);
        ctx.fillStyle = link;
        ctx.fillRect(11, 59, 50, 3);
        ctx.fillRect(98, 59, 28, 3);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function startProjects(section) {
    const drawings = { signora: circular, graphsage: createGraph(), futureops: futureOps };
    const style = getComputedStyle(section);
    const read = key => style.getPropertyValue('--' + key).trim();
    const colors = {
      ink: read('ink'), muted: read('muted'), paper: read('paper'), link: read('link'),
      rule: read('rule'), route: read('map-route'), font: style.fontFamily
    };
    const canvases = new Map();
    for (const canvas of section.querySelectorAll('canvas[data-drawing]')) {
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.scale(2, 2);
      canvases.set(canvas, { ctx, paint: drawings[canvas.dataset.drawing] });
      canvas.hidden = false;
    }
    if (!canvases.size) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const button = section.querySelector('.work-motion');
    const visible = new Set(canvases.keys());
    let paused = reduced.matches;
    let frame = 0, last = 0, elapsed = 0;
    function render(canvas) {
      const { ctx, paint } = canvases.get(canvas);
      ctx.clearRect(0, 0, 300, 220);
      ctx.save();
      paint(ctx, elapsed, colors);
      ctx.restore();
    }
    function animate(now) {
      if (now - last >= 1000 / 30) {
        elapsed += Math.min(80, now - last) / 1000;
        last = now;
        visible.forEach(render);
      }
      frame = requestAnimationFrame(animate);
    }
    function update() {
      cancelAnimationFrame(frame);
      if (paused || !visible.size || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
    function setPaused(value) {
      paused = value;
      button.classList.toggle('paused', paused);
      button.title = paused ? 'Play project animations' : 'Pause project animations';
      button.setAttribute('aria-label', button.title);
      update();
    }
    visible.forEach(render);
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        for (const {isIntersecting, target} of entries) {
          if (isIntersecting) visible.add(target);
          else visible.delete(target);
        }
        update();
      });
      for (const canvas of canvases.keys()) observer.observe(canvas);
    }
    document.addEventListener('visibilitychange', update);
    button.hidden = false;
    button.addEventListener('click', () => setPaused(!paused));
    reduced.addEventListener('change', e => setPaused(e.matches));
    setPaused(paused);
  }

  function startAlbum(album) {
    const stack = album.querySelector('.story-prints');
    const photos = [...stack.querySelectorAll('figure')];
    const controls = album.querySelector('.story-controls');
    const counter = controls.querySelector('span');
    const pad = n => String(n).padStart(2, '0');
    let index = 0, start = null;
    function turn(step) {
      index = (index + step + photos.length) % photos.length;
      photos.forEach((photo, i) => {
        photo.dataset.depth = (i - index + photos.length) % photos.length;
        photo.setAttribute('aria-hidden', String(i !== index));
      });
      counter.textContent = pad(index + 1) + ' / ' + pad(photos.length);
    }
    controls.hidden = false;
    controls.querySelectorAll('button').forEach(button => {
      button.addEventListener('click', () => turn(Number(button.dataset.step)));
    });
    controls.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        turn(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    stack.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      start = { id: e.pointerId, x: e.clientX, y: e.clientY };
      stack.setPointerCapture(e.pointerId);
    });
    stack.addEventListener('pointercancel', () => { start = null; });
    stack.addEventListener('pointerup', e => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) turn(dx < 0 ? 1 : -1);
      start = null;
    });
  }

  startAlbum(document.querySelector('.story-album'));
  startProjects(document.getElementById('selected-work'));
})();
