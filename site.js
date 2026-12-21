// folders: hover opens on desktop, tap toggles on touch; videos play only while open
const folders = document.querySelectorAll('[data-folder]');
const touch = matchMedia('(hover: none)').matches;

function setVideos(f, on) {
  f.querySelectorAll('video').forEach(v => {
    if (on) { v.preload = 'auto'; v.play().catch(() => {}); }
    else { v.pause(); }
  });
}

folders.forEach(f => {
  f.addEventListener('mouseenter', () => setVideos(f, true));
  f.addEventListener('mouseleave', () => { if (!f.classList.contains('open')) setVideos(f, false); });
  f.addEventListener('focus', () => setVideos(f, true));
  f.addEventListener('click', e => {
    if (!touch) return;
    if (!f.classList.contains('open')) {
      e.preventDefault();
      folders.forEach(o => { if (o !== f) { o.classList.remove('open'); setVideos(o, false); } });
      f.classList.add('open');
      setVideos(f, true);
    }
  });
  f.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target !== f) return;
      e.preventDefault();
      f.classList.toggle('open');
      setVideos(f, f.classList.contains('open'));
    }
  });
});

// on phones, the hero folder opens itself once so people see the move
if (touch) {
  const big = document.querySelector('.folder.big');
  if (big) setTimeout(() => big.classList.add('open'), 1400);
}

// delhi clock
const clock = document.querySelector('[data-clock]');
function tickClock() {
  if (!clock) return;
  const t = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date());
  clock.textContent = 'delhi ' + t;
}
tickClock(); setInterval(tickClock, 20000);

// count up the draftly numbers once, when they come into view
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const counters = document.querySelectorAll('[data-count]');
if (!reduce && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target; io.unobserve(el);
      const end = +el.dataset.count, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
      const t0 = performance.now(), dur = 1400;
      const step = now => {
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = pre + Math.round(end * e) + suf;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: .4 });
  counters.forEach(c => io.observe(c));
}

// automations: a working demo. type a dm or comment, watch it go through the rules and come back as a reply
const demo = document.querySelector('[data-demo]');
if (demo) {
  const thread = demo.querySelector('[data-thread]');
  const flow = demo.querySelector('[data-flow]');
  const form = demo.querySelector('[data-compose]');
  const input = form.querySelector('input');
  const sendBtn = form.querySelector('button');
  const slot = n => flow.querySelector(`[data-slot="${n}"]`);
  const node = n => flow.querySelector(`[data-node="${n}"]`);
  const pipe = n => flow.querySelector(`[data-pipe="${n}"]`);
  const meter = flow.querySelector('[data-meter]');
  const kind = flow.querySelector('[data-kind]');
  let mode = 'dm', busy = false, handled = 0, auto = true;
  const handles = ['@riya.k', '@dev.builds', '@studio.mira', '@ananya_s', '@kabir.eats', '@the.tara'];

  // the rules: first match wins. anything a bot could get wrong goes to a human.
  const rules = [
    { id: 'complaint', re: /(broken|damag|refund|cancel|wrong|late|not (received|delivered)|worst|scam|complain|angry|issue|problem|custom|wedding|bulk)/,
      out: 'hold', intent: 'complaint / custom', conf: 0,
      reply: () => 'held for you. this one needs a real person, so no bot reply went out.' },
    { id: 'price', re: /(price|pricing|cost|rate|kitna|kitne|charges|how much|₹|\brs\b|fees?)/,
      out: m => m === 'comment' ? 'dm' : 'reply', intent: 'price', conf: 94,
      reply: m => m === 'comment' ? 'sent you the price list in dms!' : 'hey! here’s the full price list → yourbrand.in/prices. want help picking one?' },
    { id: 'link', re: /(setup|link|guide|send|pdf|template|free|info)/,
      out: 'dm', intent: 'wants the link', conf: 97,
      reply: m => m === 'comment' ? 'check your dms 👀 link’s there.' : 'here you go → yourbrand.in/setup. shout if you get stuck.' },
    { id: 'collab', re: /(collab|partner|\bpr\b|sponsor|ugc|brand deal|work with|influencer)/,
      out: 'reply', intent: 'collab request', conf: 91,
      reply: () => 'love that! drop your details here → yourbrand.in/collab and the team replies within 24h.' },
    { id: 'faq', re: /(ship|deliver|cod|open|timing|hours|where|location|size|stock|available|return)/,
      out: 'reply', intent: 'faq', conf: 88,
      reply: () => 'we ship pan-india in 3–5 days, cod available. anything else?' },
    { id: 'love', re: /(love|amazing|fire|great|nice|wow|good|best|❤|🔥|😍)/,
      out: 'reply', intent: 'compliment', conf: 90,
      reply: () => 'thank youuu, this made our day 🤍' },
    { id: 'hi', re: /^(hi+|hello|hey+|hii+|yo|namaste)\b/,
      out: 'reply', intent: 'greeting', conf: 86,
      reply: () => 'hey! what can we help with: prices, collabs or an order?' },
  ];
  const fallback = { id: 'unsure', out: 'hold', intent: 'unclear', conf: 0,
    reply: () => 'not sure what this one wants, so it’s held for you. never guessed.' };

  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const bubble = (cls, text, meta) => {
    const li = document.createElement('li');
    li.className = 'msg ' + cls;
    if (cls === 'typing') li.innerHTML = '<i></i><i></i><i></i>';
    else {
      li.innerHTML = '<small></small><span></span>';
      li.querySelector('small').textContent = meta;
      li.querySelector('span').textContent = text;
    }
    thread.appendChild(li);
    while (thread.children.length > 9) thread.removeChild(thread.firstChild);
    return li;
  };
  const light = (el, on = true) => el && el.classList.toggle('lit', on);
  const go = p => { p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); };
  const setMode = m => {
    mode = m;
    demo.querySelectorAll('[data-mode]').forEach(b => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    input.placeholder = m === 'dm' ? 'type a dm…' : 'type a comment…';
    kind.textContent = m;
  };

  async function run(text, m = mode) {
    if (!text.trim()) return;
    busy = true; setMode(m);
    const t = text.trim().toLowerCase();
    const rule = rules.find(r => r.re.test(t)) || fallback;
    const out = typeof rule.out === 'function' ? rule.out(m) : rule.out;
    const who = handles[handled % handles.length];
    const t0 = performance.now();

    flow.classList.remove('run');
    flow.querySelectorAll('.lit').forEach(n => light(n, false));
    meter.style.width = '0';
    bubble('inb', text.trim(), `${m} · ${who}`);
    light(node('in')); slot('in').textContent = `“${text.trim()}”`;
    await wait(450); go(pipe(1));
    await wait(400); light(node('in'), false); light(node('brain'));
    slot('brain').textContent = 'reading… keywords · intent · tone';
    await wait(650);
    meter.style.width = rule.conf ? rule.conf + '%' : '18%';
    slot('brain').textContent = rule.conf ? `intent: ${rule.intent} · ${rule.conf}% sure` : `intent: ${rule.intent} · not sure`;
    await wait(500); go(pipe(2));
    await wait(350); light(node('brain'), false); flow.classList.add('run'); light(node(out));
    const typing = out !== 'hold' ? bubble('typing') : null;
    await wait(out !== 'hold' ? 700 : 300);
    typing && typing.remove();
    const secs = ((performance.now() - t0) / 1000).toFixed(1);
    const label = out === 'hold' ? 'held · flagged for you' : out === 'dm' ? `${m === 'comment' ? 'comment → dm' : 'dm'} · ${secs}s` : `auto-reply · ${secs}s`;
    bubble(out === 'hold' ? 'held' : 'outb', rule.reply(m), label);
    handled++;
    slot('log').textContent = `${handled} handled · last: ${out === 'hold' ? 'held for a human' : 'replied in ' + secs + 's'}`;
    await wait(900);
    busy = false;
  }
  let chain = Promise.resolve();
  const send = (text, m) => { chain = chain.then(() => run(text, m)); };

  form.addEventListener('submit', e => { e.preventDefault(); auto = false; send(input.value, mode); input.value = ''; });
  input.addEventListener('focus', () => { auto = false; });
  demo.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { auto = false; setMode(b.dataset.mode); }));
  demo.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', () => { auto = false; send(b.dataset.say, b.dataset.m); }));

  // until someone tries it, it plays itself while on screen
  const script = [['price kya hai?', 'dm'], ['setup', 'comment'], ['do you guys do collabs?', 'dm'], ['can i get this customised for my wedding?', 'dm'], ['this is so good 🔥', 'comment']];
  let k = 0, timer = null;
  const tick = () => { if (!auto) { clearInterval(timer); timer = null; return; } if (busy) return; const [s, m] = script[k++ % script.length]; send(s, m); };
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && auto && !timer) { tick(); timer = setInterval(tick, 4600); }
    else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
  }), { threshold: .3 }).observe(demo);
}

// about collage: the logos and cutouts move at different depths with the mouse
const collage = document.querySelector('[data-collage]');
if (collage && !reduce && !touch) {
  collage.addEventListener('pointermove', e => {
    const r = collage.getBoundingClientRect();
    collage.style.setProperty('--px', (((e.clientX - r.left) / r.width - .5) * 22).toFixed(1));
    collage.style.setProperty('--py', (((e.clientY - r.top) / r.height - .5) * 22).toFixed(1));
  });
  collage.addEventListener('pointerleave', () => { collage.style.setProperty('--px', 0); collage.style.setProperty('--py', 0); });
}

// glass keys drift a little with the mouse
if (!reduce && !touch) {
  const keys = document.querySelectorAll('.key');
  addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    keys.forEach((k, n) => {
      const d = (n % 2 ? -1 : 1) * (14 + n * 4);
      k.style.setProperty('--mx', (x * d).toFixed(1) + 'px');
      k.style.setProperty('--my', (y * d).toFixed(1) + 'px');
    });
  }, { passive: true });
}


// by hand vs automated: the same five jobs land on both phones at the same moment
const vs = document.querySelector('[data-vs]');
if (vs) {
  const svg = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
  const I = {
    back: svg('<path d="M15 4l-8 8 8 8"/>'), down: svg('<path d="M5 9l7 7 7-7"/>'), plus: svg('<path d="M12 4v16M4 12h16"/>'),
    edit: svg('<path d="M20 13v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h5"/><path d="M10 14l1-4 8-8 3 3-8 8z"/>'),
    cam: svg('<path d="M3 8a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>'),
    find: svg('<circle cx="11" cy="11" r="7.5"/><path d="M17 17l4 4"/>'), menu: svg('<path d="M3 6h18M3 12h18M3 18h18"/>'),
    home: svg('<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>'), reel: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8.5l6 3.5-6 3.5z"/>'),
    send: svg('<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>'), heart: svg('<path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/>'),
    grid: svg('<rect x="3" y="3" width="18" height="18"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>'),
    tag: svg('<path d="M4 5h4l4-3 4 3h4v16H4z"/><circle cx="12" cy="11" r="2.5"/><path d="M7.500 18c1-3 8-3 9 0"/>'),
    clip: svg('<path d="M4 3h16v18H4z M10 8v8l6-4z" fill-rule="evenodd"/>'),
    ver: '<svg class="i-ver" viewBox="0 0 24 24"><path d="M12 1l3 2.500 3.800-.4 1 3.700 3.200 2-1.500 3.400 1.500 3.500-3.200 2-1 3.700-3.800-.4L12 23l-3-2.500-3.800.4-1-3.700-3.200-2 1.500-3.500L1 8.800l3.200-2 1-3.700 3.800.4z"/><path d="M7.500 12.200l3 3 6-6.200" fill="none" stroke="#fff" stroke-width="2.200"/></svg>',
  };
  const ME = 'assets/pg-face.jpg', C = ['#6d7cff', '#ff7aa8', '#1aa87a', '#f0a020', '#8a5cf0'];
  const N = ['riya.k', 'dev.builds', 'ananya_s', 'kabir.eats', 'the.tara'];
  const R = ['pg-6platforms', 'pg-500k', 'pg-20posts', 'pg-2channels', 'piyush-4'];
  const scenes = [
    { view: 'inbox', unread: true, say: ['price kya hai?', 'do you do collabs?', 'which mic is this?', 'where do i start?', 'loved this reel!'],
      ok: ['You: sent you the details!', 'You: yes! what’s the idea?', 'You: here’s the link', 'You: start with this one', 'You: thank youu'], sum: 'replied' },
    { view: 'comments', say: ['link pls', 'LINK', 'send the link', 'link??', 'need this'], sum: 'links sent' },
    { view: 'inbox', tag: true, unread: true, say: ['how much for a video?', 'can we collab?', 'can we get on a call?', 'need this for my brand', 'what are your rates?'], sum: 'leads saved' },
    { view: 'inbox', say: ['Seen 3d ago', 'You: any update? · 5d', 'Seen on Monday', 'said “next week” · 8d', 'Seen 4d ago'],
      ok: Array(5).fill('You: hey, still up for this?'), sum: 'followed up' },
    { view: 'profile', sum: 'posted' },
  ];
  const av = i => `<span class="i-av st" style="--c:${C[i]}"><s>${N[i][0].toUpperCase()}</s></span>`;
  const status = '<div class="i-sb"><span data-clock2>9:00</span><span><i></i></span></div>';
  const nav = on => `<div class="i-nv">${I.home}${I.reel}${I.send}${I.find}<img class="${on}" src="${ME}" alt=""></div>`;
  const views = {
    inbox: s => status + `<div class="i-hd">${I.back}<b>piyush.glitch ${I.down}</b>${I.edit}</div><div class="i-se">${I.find}Search</div>
      <div class="i-tb"><span>Primary</span><span>General</span><span>Requests</span></div><div class="i-ls">` +
      s.say.map((m, i) => `<div class="i-dm${s.unread ? ' un' : ''}" data-job>${av(i)}<p><span>${N[i]}</span><em>${m}${s.unread ? ' · 1m' : ''}</em></p><span class="i-rt">${I.cam}</span></div>`).join('') + '</div>' + nav(''),
    comments: s => `<div class="i-vid"><img src="assets/reels/pg-6platforms.jpg" alt=""></div><div class="i-sh"><h4>Comments</h4><div class="i-ls">` +
      s.say.map((m, i) => `<div class="i-cm" data-job>${av(i)}<p><b>${N[i]} <small>1m</small></b><span>${m}</span><span class="i-rp">Reply</span></p>${I.heart}</div>`).join('') +
      `</div><div class="i-cp"><img src="${ME}" alt=""><span data-cp>Add a comment…</span></div></div>`,
    profile: () => status + `<div class="i-hd">${I.plus}<b>piyush.glitch ${I.ver}</b>${I.menu}</div>
      <div class="i-pf"><span class="i-av st"><img src="${ME}" alt=""></span><div><b>Piyush Singh</b><div class="i-nm"><span><strong data-posts>803</strong>posts</span><span><strong>116K</strong>followers</span><span><strong>1,909</strong>following</span></div></div></div>
      <div class="i-bio">Founder <i>@draftly.space</i><br>I break down how I build &amp; grow products</div>
      <div class="i-bt"><span>Edit profile</span><span>Share profile</span></div>
      <div class="i-gt"><span>${I.grid}</span><span>${I.reel}</span><span>${I.tag}</span></div><div class="i-gr">` +
      R.map(() => '<div data-job>draft</div>').join('') + `<div><img src="assets/reels/pg-zelva.jpg" alt="">${I.clip}</div></div>` + nav('on'),
  };
  const tabs = [...vs.querySelectorAll('.vs-tabs button')];
  const sides = ['p-man', 'p-bot'].map(k => {
    const el = vs.querySelector('.' + k);
    return { body: el.querySelector('[data-body]'), sum: el.querySelector('[data-done]') };
  });
  let at = 0, timers = [], on = false;
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const count = (side, n, s) => { side.sum.textContent = `${n} of 5 ${s.sum}`; };
  function build(s, side) { side.body.innerHTML = views[s.view](s); side.jobs = [...side.body.querySelectorAll('[data-job]')]; count(side, 0, s); }
  function mark(side, i, s, state) {
    const j = side.jobs[i], ok = state === 'ok';
    if (s.view === 'inbox') {
      const em = j.querySelector('em');
      if (s.tag) { if (ok) { j.querySelector('p span').insertAdjacentHTML('beforeend', '<span class="i-tag">Lead</span>'); j.classList.remove('un'); } }
      else if (ok) { em.textContent = s.ok[i] + ' · now'; j.classList.remove('un'); }
      else em.innerHTML = '<u>Draft:</u> hey, so…';
    } else if (s.view === 'comments') {
      const cp = side.body.querySelector('[data-cp]');
      if (ok) { const r = j.querySelector('.i-rp'); r.className = 'i-rp yes'; r.innerHTML = `<img src="${ME}" alt="">check your dms 🤍`; cp.textContent = 'Add a comment…'; }
      else cp.textContent = `@${N[i]} hey, i’ll se`;
    } else if (ok) {
      j.innerHTML = `<img src="assets/reels/${R[i]}.jpg" alt="">${I.clip}`;
      side.body.querySelector('[data-posts]').textContent = 804 + i;
    } else j.textContent = 'uploading…';
    if (ok) { count(side, i + 1, s); if (s.view === 'inbox' && !reduce) { j.classList.add('hit'); later(() => j.classList.remove('hit'), 700); } }
  }
  function play(n) {
    stop(); at = n;
    const s = scenes[n], [man, bot] = sides;
    tabs.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', i === n); });
    const bar = tabs[n].parentElement;
    bar.scrollTo({ left: tabs[n].offsetLeft - bar.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
    sides.forEach(x => build(s, x));
    if (reduce) { mark(man, 0, s, 'ok'); for (let i = 0; i < 5; i++) mark(bot, i, s, 'ok'); return; }
    for (let i = 0; i < 5; i++) later(() => mark(bot, i, s, 'ok'), 1100 + i * 420);
    later(() => mark(man, 0, s, 'now'), 1100);
    later(() => mark(man, 0, s, 'ok'), 4100);
    later(() => mark(man, 1, s, 'now'), 4700);
    for (let m = 1; m < 7; m++) later(() => vs.querySelectorAll('[data-clock2]').forEach(c => { c.textContent = '9:0' + m; }), m * 1000);
    later(() => play((n + 1) % scenes.length), 7200);
  }
  tabs.forEach((b, i) => b.addEventListener('click', () => play(i)));
  play(0); stop();
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !on) { on = true; play(at); }
    else if (!e.isIntersecting && on) { on = false; stop(); }
  }), { threshold: .15 }).observe(vs);
}
