// one prompt -> a plan -> every platform + trial reels. everything is a function of time, so it can be scrubbed.
(() => {
  const root = document.querySelector('[data-film]'); if (!root) return;
  const stage = root.querySelector('[data-stage]'), playB = root.querySelector('[data-play]'), seek = root.querySelector('[data-seek]');
  const APPS = [{"c": "#e1306c", "q": "6 apps. one upload. save this.", "d": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"}, {"c": "#0866ff", "q": "posting everywhere used to take us all evening.", "d": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"}, {"c": "#ff0000", "q": "1 video, 6 platforms #shorts", "d": "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"}, {"c": "#000", "q": "do you still post one by one?", "d": "M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"}, {"c": "#0a66c2", "q": "how we post once and show up on six apps.", "d": "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"}, {"c": "#000", "q": "post once. show up everywhere.", "d": "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"}];
  const REEL = 'assets/reels/pg-6platforms.jpg', T = 24;
  const PROMPT = 'post this reel on every platform at 7pm. at the same time, test 3 different hooks as trial reels.';
  const STEPS = ['watching the reel', 'writing 3 hooks', 'a caption for each app', 'picking the slots'];
  const HOOKS = ['1 video, 6 platforms', 'you’re still posting by hand?', 'i post once. that’s it.'], BAR = [.42, .94, .58];
  const CAPS = [[.2, 5, 'you type <em>one prompt</em>'], [5.4, 10.2, 'it makes <em>the plan</em>'], [10.6, 14.4, 'schedules it <em>everywhere</em>'], [14.6, 19, 'and tests hooks <em>as trial reels</em>'], [19.4, 23.5, 'all live. <em>you did nothing.</em>']];
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const s = (t, a, b) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const pop = (t, a, d = .6) => { const x = cl((t - a) / d); return x === 0 ? 0 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };
  const mix = (a, b, k) => a + (b - a) * k;
  let W, H, L, tall, els = {}, cx, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LAND = { W: 1600, H: 900, cap: 74, box: [800, 480, 1], c1: [800, 505, 235], c2: [800, 500, 135],
    step: [[395, 370], [1205, 370], [395, 650], [1205, 650]], app: [[1155, 270], [1425, 270], [1155, 470], [1425, 470], [1155, 670], [1425, 670]],
    tr: [[140, 430], [350, 430], [560, 430]], tg: [350, 680], ck: 770 };
  const TALL = { W: 900, H: 1400, cap: 90, box: [450, 600, 1], c1: [450, 670, 220], c2: [450, 360, 118],
    step: [[215, 330], [685, 330], [215, 1010], [685, 1010]], app: [[160, 640], [450, 640], [740, 640], [160, 830], [450, 830], [740, 830]],
    tr: [[190, 1095], [450, 1095], [710, 1095]], tg: [450, 1300], ck: 180 };
  const mk = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; stage.appendChild(e); return e; };
  const put = (e, x, y, sc = 1, o = 1, r = 0) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${Math.max(0, sc).toFixed(3)}) rotate(${r}deg)`; e.style.opacity = o.toFixed(3); e.style.visibility = o < .01 ? 'hidden' : 'visible'; };
  const N = 850, pts = [...Array(N)].map((_, i) => { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996; return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, u: (i * .618) % 1, v: Math.floor(((i * .377) % 1) * 3) / 3, d: (i * .754) % 1 }; });

  function build() {
    tall = root.clientWidth < 620; L = tall ? TALL : LAND; W = L.W; H = L.H;
    root.classList.toggle('tall', tall); stage.innerHTML = ''; stage.style.width = W + 'px'; stage.style.height = H + 'px';
    mk('fx-gr'); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; stage.appendChild(cv); cx = cv.getContext('2d');
    els = {
      cap: mk('fx-cap'), box: mk('fx-box', `<p><span></span><i></i></p><div class="fx-row"><img src="${REEL}" alt=""><span>my-reel.mp4</span><b>↑</b></div>`),
      core: mk('fx-core', `<img src="${REEL}" alt=""><i></i>`), step: STEPS.map(x => mk('fx-stp', `<i></i>${x}`)),
      app: APPS.map(a => mk('fx-pl', `<svg viewBox="0 0 24 24" fill="${a.c}"><path d="${a.d}"/></svg><img src="${REEL}" alt=""><q>${a.q}</q><b></b>`)),
      tr: HOOKS.map(h => mk('fx-tr', `<img src="${REEL}" alt=""><u>Trial</u><p><span>${h}</span></p><small></small><s><i></i></s>`)),
      tg: mk('fx-tg', '<span>Share to everyone if it performs well</span><i></i>'), ck: mk('fx-ck'),
    };
    els.txt = els.box.querySelector('p span'); els.car = els.box.querySelector('p i'); els.snd = els.box.querySelector('b'); els.scan = els.core.querySelector('i');
    fit();
  }
  const fit = () => { stage.style.transform = `scale(${root.clientWidth / W})`; };
  const set = (e, v) => { if (e._v !== v) { e._v = v; e.innerHTML = v; } };
  const bez = (a, b, k) => { const m = tall ? [a[0], (a[1] + b[1]) / 2, b[0], (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, a[1], (a[0] + b[0]) / 2, b[1]], q = 1 - k; return [q * q * q * a[0] + 3 * q * q * k * m[0] + 3 * q * k * k * m[2] + k * k * k * b[0], q * q * q * a[1] + 3 * q * q * k * m[1] + 3 * q * k * k * m[3] + k * k * k * b[1]]; };

  function render(t) {
    const out = 1 - s(t, 23.3, 24), cap = CAPS.find(c => t >= c[0] && t < c[1]);
    if (cap) { set(els.cap, cap[2]); const i = s(t, cap[0], cap[0] + .5), o = 1 - s(t, cap[1] - .3, cap[1]); put(els.cap, 0, L.cap + (1 - i) * 40, 1, i * o); } else put(els.cap, 0, 0, 1, 0);
    // the prompt
    const typed = Math.floor(cl((t - .8) / 3.1) * PROMPT.length); set(els.txt, PROMPT.slice(0, typed)); els.car.style.opacity = t % .8 < .5 ? 1 : 0;
    const bi = pop(t, .1), bo = s(t, 4.75, 5.3); put(els.box, L.box[0], L.box[1], L.box[2] * (bi * (1 - bo * .25)), cl(bi) * (1 - bo));
    els.snd.style.transform = `scale(${1 - .25 * Math.sin(cl((t - 4.2) / .4) * Math.PI)})`;
    // the brain
    const mv = s(t, 10.1, 11), C = [mix(L.c1[0], L.c2[0], mv), mix(L.c1[1], L.c2[1], mv)], R = mix(L.c1[2], L.c2[2], mv) * (1 + .03 * Math.sin(t * 3));
    const ci = pop(t, 6); put(els.core, C[0], C[1], ci * mix(1, .62, mv), cl(ci) * out); els.scan.style.top = ((t * 70) % 270 - 50) + 'px'; els.scan.style.opacity = t < 10.2 ? 1 : 0;
    els.step.forEach((e, i) => { const a = 6.5 + i * .65, p = pop(t, a), o = 1 - s(t, 9.9, 10.4); put(e, mix(C[0], L.step[i][0], cl(p)), mix(C[1], L.step[i][1], cl(p)), p, cl(p) * o); e.classList.toggle('ok', t > a + .75); });
    // everywhere + trial reels
    const live = t > 19.6;
    els.app.forEach((e, i) => { const a = 11.1 + i * .3, p = pop(t, a), lv = t > 19.5 + i * .12; put(e, mix(C[0], L.app[i][0], cl(p)), mix(C[1], L.app[i][1], cl(p)), p * (1 + .06 * Math.sin(cl((t - 19.5 - i * .12) / .5) * Math.PI)), cl(p) * out); e.classList.toggle('live', lv); set(e.lastElementChild, lv ? 'posted ✓' : t > a + .9 ? 'scheduled · 7:00 pm' : 'adding…'); });
    els.tr.forEach((e, i) => {
      const a = 11.4 + i * .3, p = pop(t, a), win = i === 1 && t > 18.1, b = s(t, 14.6, 17.8) * BAR[i];
      put(e, mix(C[0], L.tr[i][0], cl(p)), mix(C[1], L.tr[i][1], cl(p)), p * (win ? 1 + .07 * pop(t, 18.1) : 1), cl(p) * out * (t > 18.1 && !win ? 1 - .5 * s(t, 18.1, 18.6) : 1));
      e.classList.toggle('win', win); e.querySelector('s i').style.transform = `scaleX(${b})`;
      set(e.querySelector('small'), win ? '<b>shared to everyone</b>' : t > 14.6 ? 'people who don’t follow you are watching' : 'scheduled as a trial');
    });
    const g = pop(t, 14.9); put(els.tg, L.tg[0], L.tg[1], g, cl(g) * out); els.tg.classList.toggle('on', t > 16);
    const k = s(t, 18.5, 19); set(els.ck, live ? '7:00 pm' : '6:59 pm'); put(els.ck, tall ? W / 2 : L.c2[0], L.ck - (tall ? 0 : 60), 1 + .15 * Math.sin(cl((t - 19.6) / .4) * Math.PI), k * out);
    // particles: the words break apart, become the brain, then travel out to each app
    cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter';
    if (t > 4.7) {
      const ry = t * .7, cy = Math.cos(ry), sy = Math.sin(ry), ct = Math.cos(.35), st = Math.sin(.35);
      for (const p of pts) {
        const m = s(t, 4.7 + p.d * .7, 5.9 + p.d * .7); if (t < 4.8 + p.d * .3) continue;
        let x = p.x * cy + p.z * sy, z = -p.x * sy + p.z * cy, y = p.y * ct - z * st; z = p.y * st + z * ct;
        const f = 1 / (1.9 - z * .6) * 1.9, sx = L.box[0] - 370 + p.u * 740, sq = L.box[1] - 100 + p.v * 130, w = Math.sin(m * Math.PI) * 90;
        const X = mix(sx, C[0] + x * R * f, m) + Math.sin(p.d * 40 + t * 2) * w, Y = mix(sq, C[1] + y * R * f, m) + Math.cos(p.u * 40 + t * 2) * w, q = 1.2 + (z + 1) * 1.5;
        cx.fillStyle = `rgba(${130 + z * 60 | 0},${165 + z * 50 | 0},255,${(.28 + (z + 1) * .32) * out})`; cx.fillRect(X, Y, q, q);
      }
      if (t > 6) for (let r = 0; r < 3; r++) { cx.strokeStyle = `rgba(140,170,255,${.42 * s(t, 6, 7) * out})`; cx.lineWidth = 1.5; cx.beginPath(); cx.ellipse(C[0], C[1], R * (1.22 + r * .13), R * (.34 + r * .09), t * .3 + r * 1.05, 0, 6.3); cx.stroke(); }
      const beam = (to, a, hue) => {
        const g = s(t, a - .4, a + .5); if (!g) return; const fade = (1 - s(t, 20.2, 21.4) * .75) * out;
        cx.strokeStyle = `hsla(${hue},95%,72%,${.3 * fade})`; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i <= 26; i++) { const p = bez(C, to, i / 26 * g); i ? cx.lineTo(...p) : cx.moveTo(...p); } cx.stroke();
        for (let j = 0; j < 7; j++) { const k = (t * .55 + j / 7) % 1; if (k > g) continue; const p = bez(C, to, k); cx.fillStyle = `hsla(${hue},100%,84%,${fade})`; cx.shadowColor = `hsl(${hue},100%,65%)`; cx.shadowBlur = 16; cx.beginPath(); cx.arc(p[0], p[1], 3.6, 0, 6.3); cx.fill(); } cx.shadowBlur = 0;
      };
      if (t > 6.2 && t < 10.5) L.step.forEach((p, i) => { const g = s(t, 6.4 + i * .65, 7 + i * .65) * (1 - s(t, 9.9, 10.4)); if (!g) return; cx.strokeStyle = `rgba(140,170,255,${.55 * g})`; cx.beginPath(); cx.moveTo(C[0], C[1]); cx.lineTo(mix(C[0], p[0], g), mix(C[1], p[1], g)); cx.stroke(); });
      L.app.forEach((p, i) => beam(p, 11.1 + i * .3, 226)); L.tr.forEach((p, i) => beam(p, 11.4 + i * .3, 190));
      if (t > 19.6) { const k = s(t, 19.6, 21.2); cx.strokeStyle = `rgba(150,185,255,${(1 - k) * .9})`; cx.lineWidth = 5; cx.beginPath(); cx.arc(C[0], C[1], R + k * 900, 0, 6.3); cx.stroke(); }
    }
  }
  let t = 0, on = !still, seen = false, last = 0, raf = 0;
  const paint = () => { render(t); seek.value = t / T * 1000; };
  const loop = now => { raf = 0; if (!on || !seen) return; t = (t + Math.min(.05, (now - last) / 1000)) % T; last = now; paint(); raf = requestAnimationFrame(loop); };
  const start = () => { if (on && seen && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const label = () => { playB.textContent = on ? '❚❚' : '▶'; playB.setAttribute('aria-label', on ? 'pause' : 'play'); };
  playB.addEventListener('click', () => { on = !on; label(); start(); });
  seek.addEventListener('input', () => { t = seek.value / 1000 * T; render(t); });
  build(); if (still) t = 18.9; paint(); label();
  addEventListener('resize', () => { if ((root.clientWidth < 620) !== tall) { build(); paint(); } else fit(); });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; start(); }, { threshold: .2 }).observe(root);
  root.seekTo = x => { on = false; label(); t = x; paint(); };
})();
