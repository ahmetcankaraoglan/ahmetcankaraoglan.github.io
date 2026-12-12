// An interactive halftone, a synthetic transaction network and a geographic globe.
// Draw in consistent artboard units. Cache the static dots independently of the moving layers.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const ink = '#171714', orange = '#ff5119';
  const range = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  function random(seed) {
    return () => (seed = seed * 16807 % 2147483647) / 2147483647;
  }
  function layer(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function dot(ctx, x, y, r) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, tau);
  }
  function ellipse(ctx, a, b, r, h, tilt, start = 0, end = tau) {
    ctx.beginPath();
    ctx.ellipse(a, b, r, h, tilt, start, end);
    ctx.stroke();
  }

  function screenPrint(rows) {
    const dice = random(4037);
    const step = 2.5;
    const marks = [], dust = [];
    for (let row = 0; row < rows.length; row++) {
      const [start, data] = rows[row];
      if (!data) continue;
      const samples = atob(data);
      for (let col = 0; col < samples.length; col++) {
        const value = samples.charCodeAt(col);
        if (value === 255) continue;
        const py = row * step + 80 + (dice() - .5) * 1.56;
        const px = (start + col) * step + (py * .24 % step) + (dice() - .5) * 1.56;
        const density = range((190 - value) / 162);
        const x = 420 + 1.135 * (px - 393);
        const y = (py - 68) * 1.125 + 16;
        const edge = range((Math.abs(x - 420) - 123) / 240);
        const dissolve = range((y - 485) / 300 + edge * .72);
        const falloff = range((y - 548) / 202);
        const side = range((x - 516) / 95) * range((490 - y) / 132);
        const f = Math.pow(dissolve, 2.7) + .46 * side + .18 * range((130 - y) / 110);
        if (dice() < falloff ** 1.85 + .25 * edge) continue;
        const force = f * dice() ** 3;
        const xx = x + (dice() - .43) * force * 184;
        const yy = y + (dice() - .6) * force * 103;
        const d = range((757 - yy) / 80) * range(xx / 90) * range((840 - xx) / 90);
        const radius = Math.pow(density, .83) * step * .762 * (.88 + dice() * .24) * Math.sqrt(d) * (1 - .42 * dissolve);
        if (radius > .14) marks.push([xx, yy, radius]);
        if (dice() < .48 * f + .028) {
          const r = dice() ** 2 * 182;
          const dx = xx + Math.sign(x - 416) * (r + dice() * 30);
          const dy = yy - r * .74 + (dice() - .5) * 138;
          if (Math.hypot((dx - 420) / 138, (dy - 299) / 214) < 1) continue;
          if (dy < 23 || dy > 737 || dx < 18 || dx > 819) continue;
          dust.push([dx,dy, .34 + dice() ** 3 * 1.79, dice() * tau, dice() < .16]);
        }
      }
    }
    return {marks, dust};
  }

  function makePortrait(rows) {
    const {marks, dust} = screenPrint(rows);
    const plate = layer(1680, 1536);
    const print = plate.getContext('2d');
    print.scale(2, 2);
    print.fillStyle = ink;
    for (let i = 0; i < marks.length; i += 900) {
      print.beginPath();
      for (let j = i; j < i + 900 && j < marks.length; j++) dot(print, ...marks[j]);
      print.fill();
    }
    // Cache a filtered print at the actual device resolution to avoid moiré.
    let filtered;
    return (ctx, t, pointer) => {
      if (!filtered || filtered.width !== ctx.canvas.width || filtered.height !== ctx.canvas.height) {
        filtered = layer(ctx.canvas.width, ctx.canvas.height);
        const resize = filtered.getContext('2d');
        let sample = plate;
        while (sample.width > 2 * filtered.width) {
          const next = layer(sample.width / 2, sample.height / 2);
          next.getContext('2d').drawImage(sample, 0, 0, next.width, next.height);
          sample = next;
        }
        resize.imageSmoothingQuality = 'high';
        resize.drawImage(sample, 0, 0, filtered.width, filtered.height);
      }
      const {x, y, hover} = pointer;
      const tilt = -.39 + .023 * Math.sin(t * .55) + (y - 380) * hover * .00024;
      const orbit = a => [415 + 389 * Math.cos(a) * Math.cos(tilt) - 114 * Math.sin(a) * Math.sin(tilt),
        403 + 389 * Math.cos(a) * Math.sin(tilt) + 114 * Math.sin(a) * Math.cos(tilt)];
      const track = (start, end) => {
        ctx.lineWidth = 1.85;
        ctx.strokeStyle = orange;
        ellipse(ctx, 415, 403, 389, 114, tilt, start, end);
        const a = (.53 + t * .31) % tau;
        if (a >= start && a < end) {
          ctx.fillStyle = orange;
          ctx.beginPath();
          dot(ctx, ...orbit(a), 8);
          ctx.fill();
        }
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,0,840,768);
      ctx.moveTo(265,170);
      ctx.lineTo(581,170);
      ctx.lineTo(565,329);
      ctx.lineTo(542,416);
      ctx.lineTo(302,416);
      ctx.lineTo(274,336);
      ctx.closePath();
      ctx.clip("evenodd");
      track(Math.PI, tau);
      ctx.restore();
      const reach = hover * 88;
      ctx.save();
      if (reach > 1) {
        ctx.beginPath();
        ctx.rect(0,0,840,768);
        dot(ctx,x,y,reach);
        ctx.clip('evenodd');
      }
      ctx.drawImage(filtered, 0, 0, 840, 768);
      ctx.restore();
      if (reach > 1) {
        ctx.beginPath();
        ctx.fillStyle = ink;
        for (const [px, py, r] of marks) {
          const dx = px - x, dy = py - y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance > reach + 2) continue;
          const push = range(1 - distance / reach);
          const a = Math.atan2(dy, dx) + push * 1.45;
          const d = distance + push * push * 38 * hover;
          dot(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (1 - .22 * push));
        }
        ctx.fill();
      }
      for (const accent of [false, true]) {
        ctx.fillStyle = accent ? orange : ink;
        ctx.beginPath();
        for (const [px, py, r, phase, color] of dust) {
          if (color !== accent) continue;
          const drift = Math.sin(phase + t * .85);
          const k = Math.max(0, 1 - Math.hypot(x - px, y - py) / 180) * hover;
          dot(ctx, px + drift * 4 + k * (px - x), py + Math.cos(t + phase) * 5 + k * (py - y), r);
        }
        ctx.fill();
      }
      track(0, Math.PI);
    };
  }
  // 1-degree land mask sampled from Natural Earth 1:110m land polygons, public domain.
  const land = atob('B///////////////////////////////////////////////////////////B///////////////////////////////////////////////////////////B///////////////////////////////////////////////////////////B///////////////////////////////////////////////////////////B///////////////////////////////////////////////////////////B//8AAB/////////////////////////////////////////////////////AAYAAD/////////////////////////////////////////////////////wAAAAAf///////////////f////////////////////////////////////4AAAAAAf//////////////4Af7/////////////////////////////////+AAAAAAAA/////////////AAAQAB////////////////////////////////4AAAAAAAAP///////////AAGA/4AB///////////////////////////////4AAAAADh////////////8AAAAP4B/////////////////////////////////gAAAAAP/////////////4AAABgA/////////////////////////////////gAAAAAIB///////////+AAAAAAAB////////////////////////////////AAAAAAAAP////////////wAAAAAAAf//////////////////////////////AAAAAAAAAH////8Y//////gAAAAAAB//////////////////////////////wAAAAAAAAAAAGCAD//////4AAAAAAAf/////////////////////////////8AAAAAAAAAAAAAAHwBAAAP8AAAAAAAP//////////////////////////////gAAAAAAAAAAAAAD0AAAP34AAAAAAAB/////////////j////////////////wAAAAAAAAAAAAAAAAAAB34AAAAAAAAAAf//////////h///////////////+AAAAAAAAAAAAAAAAAAABvwAAAAAAAAAAAgngD//////g//////////////wAAAAAAAAAAAAAAAAAAAAAPgAAAAAAAAAAAAAAAMH////wB////////////8AAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAAAAAAAAP///gAf//////////wAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAAAf4AAAAMAH//w////AAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAHgAAAAAABgCAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB6AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf4AAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAP+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAAAAAAAAAAH+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAL/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAcAAAAAAAAAAAAAAAAAAP/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAOAAAAAAAAAAAAAAAAAAH+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABYAAAHAAAAAAAAAAAAAAAAAAH/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAH/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAH//gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAewAAABAAAAAAAAAAAAAAAAAAH//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/8AAABAAAAAAAAAAAAAAAAAAD//gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+AAACAAAAAAAAAAAAAAAAAAD//gAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAB/+AAAEAAAAAAAAAAAAAAAAAAB//+AAAAAAAAAAAB4AAAAAAAAAAAAAAA8AAL//AAAAAAAAAAAAAAAAAAAAAAB///AAAAAAAAAAAB/wAAAAAAAAAAAAAA/4Af//AAAAAAAAAAAAAAAAAAAAAAB///gAAAAAAAAAAB/8AAAAAAAAAAAAAA//h///gAAAAAAAAAAAAAAAAAAAAAB///wAAAAAAAAAAD/+AAAAAAAAAAAAAA//////wAAAAAAAAAAAAAAAAAAAAAB///wAAAAAAAAAAD/+AAAAAAAAAAAAAB//////wAAAAAAAAAAAAAAAAAAAAAB///4AAAAAAAAAAH//AAAAAAAAAAAAAB//////wAAAAAAAAAAAAAAAAAAAAAB///8AAAAAAAAAAP//gAAAAAAAAAAAAB//////wAAAAAAAAAAAAAAAAAAAAAA///8AAAAAAAAAAP//gAAAAAAAAAAAAD//////wAAAAAAAAAAAAAAAAAAAAAA///8AAAAAAAAAAf//gAAAAAAAAAAAAD//////wAAAAAAAAAAAAAAAAAAAAAA///+AAAAAAAAAAf//wAYAAAAAAAAAAD//////gAAAAAAAAAAAAAAAAAAAAAA////AAAAAAAAAAf//8A8AAAAAAAAAAD//////AAAAAAAAAAAAAAAAAAAAAAA////4AAAAAAAAAf//8A8AAAAAAAAAAD/////+AAAAAAAAAAAAAAAAAAAAAAA////+AAAAAAAAAf//8A+AAAAAAAAAAB/////8AAIAAAAAAAAAAAAAAAAAAAA/////AAAAAAAAA///8A+AAAAAAAAAAAf////8AAQAAAAAAAAAAAAAAAAAAAA/////AAAAAAAAB///4AeAAAAAAAAAAAD////4AAAAAAAAAAAAAAAAAAAAAAA/////gAAAAAAAB///8AfAAAAAAAAAAAA////gAAAAAAAAAAAAAAAAAAAAAAA/////gAAAAAAAD///+AfAAAAAAAAAAAAf///gAAAAAAAAAAAAAAAAAAAAAAD/////gAAAAAAAD////gfAAAAAAAAAAAAf/+PAAAAAAAAAAAAAAAAAAAAAAAP/////wAAAAAAAD////4PAAAAAAAAAAAAH/8PAAAAAAAAAAAAAAAAAAAAAAAf/////wAAAAAAAB////4DgAAAAAAAAAAAH/wPAAAEAAAAAAAAAAAAAAAAAAA//////wAAAAAAAB////4DgAAAAAAAAAAABPwMAAAAAAAAAAAAAAAAAAAAAAA//////wAAAAAAAB////4BAAAAAAAAAAAAAH4MAAAAAAAAAAAAAAAAAAAAAAB//////4AAAAAAAA////4AAAAAAAAAAAAAABoMAAAAAAAAAAAAAAAAAAAAAAB//////4AAAAAAAA////4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//////+AAAAAAAA////wAAAAAAAAAAAACIAAAOAAAAAAAAAAAAAAAAAAAAAD//////+AAAAAAAB////wAAAAAAAAAAAAQGAAcYAEAAAAAAAAAAAAAAAAAAAH///////AAAAAAAA////wAAAAAAAAAAAeAAAD84AQAAAAAAAAAAAAAAAAAAAH///////AAAAAAAB////wAAAAAAAAAAH4AAAB/wBAAAAAAAAAAAAAAAAAAAAf//////+AAAAAAAB////gAAAAAAAAAAMAAAAB/2EAAAAAAAAAAAAAAAAAAAAf//////8AAAAAAAD////wAAAAAAAAAAwACQAD/AgAAAAAAAAAAAAAAAAAAAAf//////wAAAAAAAD////wAAAAAAAAABwBCgBf+AQAAAAAAAAAAAAAAAAAAAAP//////gAAAAAAAH////4AAAAAAAAAD4fngZv4AAAAAAAAAAAAAAAAAAAAAAP/////wAAAAAAAAP////8AAAAAAAAAHgfjABnAAAAAAAAAAAAAAAAAAAAAAAP/////AAAAAAAAAf////+AAAAAAAAAHA/ygHgAAAAAAAAAAAAAAAAAAAAAAAP////wAAAAAAAAAP////+AAAAAAAAAPA/yAgAAAAAAAAAAAAAAAAAAAAAAAAH////4AAAAAAAAAP/////gAAAAAAAAeA/5AgAAAAAAAAAAAAAAAAAAAAAAAAD////wAAAAAAAAAP/////wAAAAAAAAdgPwAAAAAAAAAAAAAAAAAAAAAAAAAAB////wAAAAAAAAAP/////4AAAAAAAAzAHwAAAAAAAAAAAAAAAAAAAAAAAAAAB////gAAAAAAAAAf/////8AAAAAAABnADwAAAAAAAAAAAAAAAAAAAAAAAAAAB////AAAAAAAeYD//////+AAAAAAADHAB4AAAAAAAAAAAAAAAAAAAAAAAAAAB///kAAAAAAA//H//////+AAAAAAAAGAAQEAAAAAAAAAAAAAAAAAAAAAAAAAB///AAAAAAAB//////////AAAAAwAAIAAAGAAAAAAAAAAAAAAAAAAAAAAAAAT//+AAAAAAAH//////////gAAAAwAAYAAAeAAAAAAAAAAAAAAAAAAAAAAAABO//8AAAAAAAH//////////gAAAGwAAQQAICAAAAAAAAAAAAAAAAAAAAAAAAGAf/wAAAAAAAP//////////gAAAHAAAQYAEQAAAAAAAAAAAAAAAAAAAAAAAAGAfwAAAAAAAAf/////////DwAAAPAAAQ+AAsAAAAAAAAAAAAAAAAAAAAAAAAOACgAAAAAAAA//////////AQAAAPAAAR/AAEAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAA/////////+wAAAAfgAAf/ABIAAAAAAAAAAAAAAAAAAAAAAAH+AAAAAAAAAAA/////////8+AAAAfgAAf/ABwAAAAAAAAAAAAAAAAAAAAAAAP+AAAAAAAAAAB/////////5/gAAAfgAA/+ABAAAAAAAAAAAAAAAAAAAAAAAG/IAAAAAAAAAAA/////////x/4AAA/gAE/+ADAAAAAAAAAAAAAAAAAAAAAAA//AAAAAAAAAAAA/////////h/+AAA/4AH/8ABgAAAAAAAAAAAAAAAAAAAAAD//ABAGAAAAAAAA/////////j//gAA/8AH/4ABgAAAAAAAAAAAAAAAAAAAAAP8HgADgAAAAAAAA/////////D//wAB/+AP/xgAAAAAAAAAAAAAAAAAAAAAAAf8DgBwAAAAAAAAA/////////H//wAB//gf/4gAAAAAAAAAAAAAAAAAAAAAAAf4DwDgAAAAAAAAB/////////P//4AF//wf/8gAAAAAAAAAAAAAAAAAAAAAAAf4ACOAAAAAAAAAA////////+P//8AP//+///8AAAAAAAAAAAAAAAAAAAAAAI/4ABwAAAAAAAAAA////////8f//8AP///////hAAAAAAAAAAAAAAAAAAAAAJ/4AAAAAAAAAAAAAf///////8f//wA////////xAAAAAAAAAAAAAAAAAAAAAz/4AACAAAAAAAAAAP///////4//xgB////////8AAAAAAAAAAAAAAAAAAAAAn/4AAQAAAAAAAAAAP///////5//gP/////////8AAAAAAAAAAAAAAAAAAAADP/4AAwAAAAAAAAAAH///////z//Df/////////+AAAAAAAAAAAAAAAAAAAADf/8AAwAAAAAAAAAAD///////7/+P///////////AAAAAAAAAAAAAAAAAAAAC//+AAwAAAAAAAAAAA/////////+f///////////AAAAAAAAAAAAAAAAAAAAE///+FgAAAAAAAAAAAf////////+f///////////AAAAAAAAAAAAAAAAAAAAN/////gAAAAAAAAAAAf///8f7f//////////////AAAAAAAAAAAAAAAAAAAAP/////wAAAAAAAAAAAf///w+AH//////////////AEAAAAAAAAAAAAAAAAAAf/////4AAAAAAAAAAAP//8AAAD/////////////+ANAAAAAAAAAAAAAAAAAA//////+AAAAAAAAAAAH//4AAAD/////////////+AHoAAAAAAAAAAAAAAAAD///////AAAAAAAAAAAD//4ABgT/////////////8Bh/AAAAAAAAAAAAAAAAH///////gAAAAAAAAAAAB/4AAAB/////////////+BwPgAAAAAAAAAAAAAAAP///////AAAAAAAAAAAL4DcQIP///////////////hwHgAAAAAAAAAAAAAAAP///////AAAAAAAAAAAP8AB4Of//////////////4HgAgAAAAAAAAAAAAAAAf///////gAAAAAAAAAAf8AAEcf//////////////wDAAwAAAAAAAAAAAAAAA////////wAAAAAAAAAAf+AQI6f//////////////8/AAwAAAAAAAAAAAAAAA////////8AAAAAAAAAAP+AQ8/z////////////////wAQAAAAAAAAAAAAAAA/////////gAAAAAAAAAf/wTw/wMD//////////////4AwAAAAAAAAAAAAAAA/////////AAAAAAAAAAf/wHD/wAH//////////////9AeAAAAAAAAAAAAAAA/////////jAAAAAAAAAAH/uP/4AP///////////////wPAAAAAAAAAAAAAAAf////////5wAAAAAAAAAH/+//8M////////////////4IAAAAAAAAAAAAAAAf/////////mAAAAAAAAAH////+I////////////////8AAAAAAAAAAAAAAAA//////////gDAAAAAAAAP//////f///////////////+MAAAAAAAAAAAAAAAv////////+B/AAAAAAAA////////////////////////IAAAAAAAAAAAAAABv////////zA+AAAAAAAAH///////////////////////sAAAAAAAAAAAAAAO/////////8AYAAAAAAAAB///////////////////////mAAAAAAAAAAAAAAH///////////YAAAAAAAA+///////////////////////kAAAAAAAAAAAAAAH///////j///4AAAAAAAZ/H//////////////////////8ABgAAAAAAAAAAAf///////j///4AAAAAAAc+H//////////////////////8ABgAAAAAAAAAAG////////H///gAAAAAAAcMAff///////////////////9gAD4AAAAAEAAAAA////////D///AAAAAAAAF4ASAf//////////////////wAAD8AAAAAAwAAAD///////gA//8AAAAAAAABgAbgP//////////////////8AAD+AAAAAAMgAAH//////+AA//4AAAAAAAADwAZ4P//////////////////+AAB/AAAAAAHAAAP//////wAB//wAAAAAAAABgAD4B///////////////////gAA+AAAAAD/gAD///////AAD/jgAAAAAAAAAAD38D///////////////////4AwOAAAAAv/3A////////AAB/hAAAAAAAAAAAD/+GD////////////////////4DwAAAAf/7/////////AAB/gAAD8AAAAAAAD/8P/////////////////////+M/4AAAf///////////gAL8AAAH8AAAAAAAD/8P//////////////////////+f/AAAP///////////8AAB7AAP8AAAAAAAA/+P/////////////////////////AAAA///////////+OwD+AAf/AAA/AAAAP/n/+///////////////////////APA/////////////uD/8AA//AAA/4AAAD/w/5H//////////////////////A/5/////////////wAPzwB//8ABnwAAAB///4H//////////////////////B+AH/////////////gH/gB///gAAAAAAA////8T///+f////////////////BgAf///////4D8N/Pgn+AB///wAAAAAAAP///4Yf///f////////////////AAAP///+///h+MG9Hg/4AAf///4AAAAAAD//+AAAB8ef//////////////+fAAAD///ABsAf//L4H7/4AD/////AAAAAAAf+AAAAAA+//////////////wAQBAAAHAAAAAQf/wDw//+AAA////7gAAAAAABYAAADgB+/////////7///hAAAAAAAAAAAAB8/9w8D//wAAH////+AAAAAAAAAAAAPAAeXv///////gA/8AAAAAAAAAAAAAA/sDAz53vAAAH/////AAAAAAAAAAAAHgAIAf//////vgAAAAAAAAAAAAAAAAA/wAAA4AAAAAP/////wAAAAAAAAAAAB4AAAAf///gAAAAAAAAAAAAAAAAAAAAAA/Azv/4AAA//////wAAAAAAAAAAAA+AAAAf///4AAAD+eAAAAAAAAAAAAAAMPGD4cAAAAD//////4AAAAAAAAAAAAD+AAAAO//8AAAD4AAAAAAAAAAAAAAADwAADB/6B////////8AAAAAMAAAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAAA4BkAH+H////////4AAAAA+MAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAcAfn/AP///////4AAAAD/wAAAAAAAAAAAD3gAAAAAAAAAAAAAAAAAAAAAAAAAD/v//H///////+AAAAAN/wAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAA5///4////////4AAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAD////j+////xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/+AAAP//+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
  function globe() {
    const rad = Math.PI / 180;
    const marks = [];
    const vector = (lon, lat) => [
      Math.sin(lon * rad) * Math.cos(lat * rad), Math.sin(lat * rad),
      Math.cos(lon * rad) * Math.cos(lat * rad)
    ];
    for (let y = -89; y < 90; y += 1.22) {
      for (let x = -180; x < 180; x += 1.22 / Math.cos(y * rad)) {
        const i = (Math.round(y) + 90) * 360 + Math.floor(x + 180);
        if ((land.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1) marks.push(vector(x,y));
      }
    }
    const cities = [[-71.06,42.36,'BOSTON'],[28.98,41.01,'İSTANBUL']];
    const [bos, ist] = cities.map(([x,y]) => vector(x,y));
    return (ctx,t,ptr) => {
      const lon = rad * (20 + Math.sin(t * .48) * 8) + ptr.rotation + (ptr.x - 420) * .0009 * ptr.hover;
      const lat = rad * (28 + Math.cos(t * .52) * 4) + (ptr.y - 384) * .0006 * ptr.hover;
      const s = Math.sin(lon), c = Math.cos(lon), a = Math.sin(lat), b = Math.cos(lat);
      const point = ([x,y,z]) => {
        const mid = z * c - x * s;
        return [420 + 314 * (x*c + z*s), 387 - 314 * (y*b - mid*a), mid*b + y*a];
      };
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#15151155';
      ellipse(ctx,420,387,314,314,0);
      ctx.beginPath();
      for (let y = -75; y <= 75; y += 15) {
        let skip = true;
        for (let x = -180; x <= 180; x += 3) {
          const [u,v,d] = point(vector(x,y));
          if (d < 0) {skip=true; continue;}
          if (skip) ctx.moveTo(u,v); else ctx.lineTo(u,v);
          skip = false;
        }
      }
      for (let x=-180;x<180;x+=15) {
        let skip = true;
        for (let y=-90;y<=90;y+=3) {
          const [u,v,d] = point(vector(x,y));
          if (d<0) {skip=true; continue;}
          if (skip) ctx.moveTo(u,v); else ctx.lineTo(u,v);
          skip=false;
        }
      }
      ctx.strokeStyle = '#15151121';
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (const m of marks) {
        const [u,v,z] = point(m);
        if(z > 0) dot(ctx,u,v,1.2+1.17*z);
      }
      ctx.fill();
      const route = p => {
        const v = bos.map((n,i)=>n*(1-p)+ist[i]*p);
        const h = (1 + .29*Math.sin(Math.PI*p)) / Math.hypot(...v);
        return point(v.map(n=>n*h));
      };
      ctx.strokeStyle=orange;
      ctx.fillStyle=orange;
      ctx.lineWidth=3;
      ctx.beginPath();
      let skip=true;
      for (let j=0;j<=120;j++) {
        const [x,y,z] = route(j/120);
        if(z<0) { skip=true; continue; }
        if (skip) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        skip=false;
      }
      ctx.stroke();
      const [x,y,z] = route((.5 + t*.18)%1);
      if(z>0) { ctx.beginPath(); dot(ctx,x,y,7);ctx.fill(); }
      [bos,ist].forEach((m,i)=>{
        const [x,y,z] = point(m);
        if(z<.05) return;
        ctx.fillStyle=orange; ctx.strokeStyle='#f8f6ef'; ctx.lineWidth=3;
        ctx.beginPath(); dot(ctx,x,y,10);ctx.fill();ctx.stroke();
        const tx = range(x+(i?13:-13),105,728);
        ctx.font = '600 16px monospace';
        ctx.textAlign = i?'left':'right';
        ctx.strokeStyle='#f8f6ef';ctx.lineWidth=6;
        ctx.strokeText(cities[i][2], tx,y-15);
        ctx.fillStyle=ink;ctx.fillText(cities[i][2],tx,y-15);
      });
    };
  }

  function network() {
    const dice=random(1863);
    const golden = 2.39996323;
    const graph=[];
    for(let i=0;i<620;i++) {
      const a=i*golden;
      const z=1-2*(i+.5)/620;
      const r=Math.sqrt(1-z*z);
      const d=(.46+.54*Math.cbrt(dice()))*318;
      graph.push([r*Math.cos(a)*d,r*Math.sin(a)*d,z*d]);
    }
    const links=[];
    graph.forEach(([x,y,z],i)=>{
      const near=[];
      graph.forEach(([a,b,c],j)=>{
        if(i!==j)near.push([(x-a)**2+(y-b)**2+(z-c)**2,j]);
      });
      for(const [,j] of near.sort((a,b)=>a[0]-b[0]).slice(0,7)){
        if(i<j)links.push([i,j]);
      }
    });
    const focus = [166, 200, 255, 310, 399, 488];
    return (ctx,t,p) => {
      const angle=.84+t*.118+p.rotation+(p.x-420)*p.hover*.0012;
      const tilt=.28+(p.y-384)*p.hover*.0015;
      const cos=Math.cos(angle),sin=Math.sin(angle),s=Math.sin(tilt),c=Math.cos(tilt);
      const v=graph.map(([x,y,z])=>{
        const u=x*cos-z*sin, w=x*sin+z*cos;
        const scale=930/(1050-w*c-y*s);
        return [420+u*scale,378+(y*c-w*s)*scale,scale];
      });
      ctx.lineWidth=1;
      for(let band=0;band<3;band++){
        ctx.beginPath();
        for(const [i,j] of links){
          const [x,y,d]=v[i];
          if((d<.82?0:d<1?1:2)!==band)continue;
          ctx.moveTo(x,y);ctx.lineTo(v[j][0],v[j][1]);
        }
        ctx.strokeStyle=['#16161126','#16161177','#161611bd'][band];
        ctx.stroke();
      }
      ctx.fillStyle=ink;
      ctx.beginPath();
      v.forEach(([x,y,d],i)=>dot(ctx,x,y,(i%9===0?6:2.8)*d*d));
      ctx.fill();
      ctx.beginPath();
      for(const i of focus)ctx.lineTo(v[i][0],v[i][1]);
      ctx.lineWidth=3;
      ctx.strokeStyle=orange;ctx.stroke();
      ctx.fillStyle=orange;
      for(const i of focus) {
        const [x,y,d]=v[i];
        ctx.beginPath();dot(ctx,x,y,10*d);ctx.fill();
        ctx.lineWidth=1.7;
        ellipse(ctx,x,y,17*d,17*d,0);
      }
      const k = t*.75%(focus.length-1);
      const ix = Math.floor(k), progress=k-ix;
      const [x,y]=v[focus[ix]], [a,b]=v[focus[ix+1]];
      ctx.beginPath();dot(ctx,x+(a-x)*progress,y+(b-y)*progress,5);ctx.fill();
    };
  }

  // Mount exhibits
  const root = document.querySelector('.cover');
  if (!root) return;
  const canvas = root.querySelector('canvas');
  const img = root.querySelector('.fallback');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = root.querySelector('.motion');
  const stories = [...root.querySelectorAll('.feature')];
  const labels = [
    canvas.getAttribute('aria-label'),
    'Illustrative network of linked accounts with a highlighted transaction path',
    'Globe showing a flight between Boston and İstanbul'
  ];
  const pointer = { x:420,y:384,hover:0,rotation:0 };
  const artwork = [null,network(),globe()];
  let selected=0, active=false, visible=true, paused=reduce.matches, last=0, time=0, frame=0;
  let shutter=null;
  const gallery = document.querySelector('.album-book');
  const prints = [...gallery.querySelectorAll('.print')];
  const work = document.querySelector('.work-floor');
  const cases = [...work.querySelectorAll('.panel')];
  const entries = [...work.querySelectorAll('[data-project]')];
  let photo=0, project=0;

  function count(container, i, n) {
    const label=container.querySelector('.counter');
    label.querySelector('span').textContent=String(i+1).padStart(2,'0');
    label.style.setProperty('--read', ((i+1)*100/n)+'%');
  }
  function controls(container, change) {
    container.querySelector('.turn').hidden = false;
    container.querySelectorAll('[data-step]').forEach(btn => {
      btn.addEventListener('click',()=>change(Number(btn.dataset.step)));
    });
    container.addEventListener('keydown', e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||!e.target.closest('.turn'))return;
      if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
        e.preventDefault();
        change(e.key==='ArrowRight'?1:-1);
      }
    });
  }
  function swipe(el, change) {
    let start=null;
    el.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || e.button!==0) return;
      start=[e.clientX,e.clientY];
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointercancel',()=>{start=null;});
    el.addEventListener('pointerup',e=>{
      if (!start) return;
      const dx=e.clientX-start[0],dy=e.clientY-start[1];
      if(Math.abs(dx)>40 && Math.abs(dx)>1.45*Math.abs(dy))change(dx<0?1:-1);
      start=null;
    });
  }
  function turnPhoto(step) {
    photo=(photo+step+prints.length)%prints.length;
    prints.forEach((print,i)=>{
      const depth=(i-photo+prints.length)%prints.length;
      print.dataset.depth=depth;
      print.inert=depth!==0;
      print.setAttribute('aria-hidden',String(depth!==0));
    });
    count(gallery,photo,prints.length);
  }
  controls(gallery,turnPhoto);
  const stack=gallery.querySelector('.stack');
  stack.querySelectorAll('img').forEach(pic=>pic.draggable=false);
  swipe(stack,turnPhoto);

  function showCase(i) {
    if (project===i)return;
    project=i;
    cases.forEach((panel,j)=>{
      panel.hidden=j!==i;
      entries[j].classList.toggle('active',i===j);
    });
    count(work,i,cases.length);
    if(i===1) {
      const paper=cases[i].querySelector('canvas');
      const graph=paper.getContext('2d');
      graph.setTransform(paper.width/840,0,0,paper.height/768,0,0);
      graph.clearRect(0,0,840,768);
      artwork[1](graph,3,{x:0,y:0,rotation:0,hover:0});
    }
  }
  entries.forEach((link,i)=>{
    link.addEventListener('pointerenter', e=>{ if(e.pointerType==='mouse')showCase(i); });
    link.addEventListener('focus',()=>showCase(i));
  });
  controls(work,step=>showCase((project+step+cases.length)%cases.length));

  function draw(now) {
    frame=0;
    if (!visible || document.hidden || !artwork[selected]) return;
    if (!paused && !shutter && now-last<30) { schedule(); return; }
    if (!paused) time+=Math.min(50,now-last)/1000;
    last=now;
    pointer.hover+=((active&&!paused?1:0)-pointer.hover)*.24;
    if (paused) pointer.hover=0;
    ctx.setTransform(canvas.width/840,0,0,canvas.height/768,0,0);
    ctx.clearRect(0,0,840,768);
    artwork[selected](ctx,time,pointer);
    if (shutter) {
      const progress=range((now-shutter.start)/680);
      // A staggered set of narrow strips releases the previous print.
      const width=canvas.width/28;
      ctx.setTransform(1,0,0,1,0,0);
      for(let i=0;i<28;i++) {
        const amount=range(progress*1.52-(shutter.dir===1?i:27-i)*.019);
        const raised=canvas.height*amount*amount*(3-2*amount);
        if(raised>=canvas.height-1)continue;
        const x=Math.floor(i*width);
        ctx.fillStyle='#f8f7f2';
        ctx.fillRect(x,0,Math.ceil(width)+1,canvas.height-raised);
        ctx.drawImage(shutter.image,x,raised,Math.ceil(width)+1,canvas.height-raised,x,0,Math.ceil(width)+1,canvas.height-raised);
      }
      if(progress>=1)shutter=null;
    }
    if(!paused || shutter)schedule();
  }
  function schedule() {
    if(!frame && visible && !document.hidden)frame=requestAnimationFrame(draw);
  }
  function turn(step) {
    if(step && !paused && !reduce.matches && artwork[selected]) {
      const old=layer(canvas.width,canvas.height);
      old.getContext('2d').drawImage(canvas,0,0);
      shutter={image:old,start:performance.now(),dir:step};
    }
    selected=(selected+step+artwork.length)%artwork.length;
    stories.forEach((story,i)=>story.hidden=i!==selected);
    canvas.setAttribute('aria-label',labels[selected]);
    canvas.hidden=!artwork[selected];
    img.hidden=!canvas.hidden;
    count(root,selected,artwork.length);
    active=false;
    pointer.hover=0;
    time=0;
    schedule();
  }
  function setPaused(value) {
    paused=value;
    motion.dataset.paused=String(value);
    motion.setAttribute('aria-label',value?'Play animation':'Pause animation');
    if (value)shutter=null;
    root.closest('main').classList.toggle('paused',value);
    schedule();
  }
  const stage = root.querySelector('.stage');
  function sizeArt() {
    const scale = Math.min(stage.clientWidth / 840, stage.clientHeight / 768);
    const density = Math.min(2, scale * (window.devicePixelRatio || 1));
    const width = Math.round(840 * density), height = Math.round(768 * density);
    if (!width || !height || (canvas.width === width && canvas.height === height)) return;
    shutter = null;
    canvas.width = width;
    canvas.height = height;
    schedule();
  }
  sizeArt();
  if ('ResizeObserver' in window) new ResizeObserver(sizeArt).observe(stage);
  else window.addEventListener('resize', sizeArt);
  if (ctx && typeof portraitRows !== 'undefined') {
    artwork[0] = makePortrait(portraitRows);
  }
  root.querySelector('.control').hidden = false;
  setPaused(paused);
  turn(0);
  controls(root, turn);
  swipe(stage, turn);
  motion.addEventListener('click',()=>setPaused(!paused));
  reduce.addEventListener('change',e=>setPaused(e.matches));
  canvas.addEventListener('pointermove',e=>{
    if(paused||e.pointerType==='touch')return;
    const rect=canvas.getBoundingClientRect();
    const scale=Math.min(rect.width/840,rect.height/768);
    pointer.x=420+(e.clientX-rect.left-rect.width/2)/scale;
    pointer.y=384+(e.clientY-rect.top-rect.height/2)/scale;
    active=true;
  });
  canvas.addEventListener('pointerleave',()=>active=false);
  document.addEventListener('visibilitychange',schedule);
  if ('IntersectionObserver' in window) {
    const io=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible)schedule();
    });
    io.observe(root);
  }
})();
