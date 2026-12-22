// folders: hover opens on desktop, tap toggles on touch; videos play only while open
document.documentElement.classList.add('js');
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

  // the inbox brain: scores every intent (english, hinglish, typos), remembers the chat, and always has something useful to say
  const norm = s => ' ' + s.toLowerCase().replace(/[’']/g, '').replace(/(.)\1{2,}/g, '$1$1').replace(/[^\p{L}\p{N}₹$%+*/.\-❤🔥😍😂😭🤍💙🙏👏✨]+/gu, ' ').trim() + ' ';
  const near = (a, b) => { // one typo allowed in words of 5+ letters
    if (a === b) return true; if (b.length < 5 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
    let i = 0, j = 0, miss = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (++miss > 1) return false; if (a[i + 1] === b[j] && a[i] === b[j + 1]) { i += 2; j += 2; } else if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } }
    return miss + (a.length - i) + (b.length - j) <= 1;
  };
  const pick = a => a[handled % a.length];
  const mem = { topic: '', name: '', seen: {} };
  const K = [
    ['angry', 'hold', 'complaint', 'broken|damaged|cracked|torn|refund|cancel|cancelled|wrong item|wrong size|not received|didnt get|not delivered|never came|still waiting|worst|scam|fraud|complaint|angry|disappointed|toot|tuta|kharab|missing|defective|fake|bakwas|ghatiya', ['i’m so sorry about that. i’ve flagged this to a real person with everything you told me, so you won’t have to repeat yourself. can you send a photo or your order number?', 'that’s not okay, sorry! a human is taking this one. drop your order number and they’ll pick it up from here.']],
    ['custom', 'hold', 'custom request', 'custom|customise|customised|customize|customized|personalised|personalized|wedding|shaadi|bulk|wholesale|gifting|corporate|hamper', ['ooh, custom work! that needs a human, so i’ve passed it on. meanwhile, tell me how many you need and by when?', 'yes, let’s talk! i’ve sent this to the team. what’s the date and rough quantity?']],
    ['price', 'reply', 'price', 'price|prices|pricing|cost|costs|rate|rates|kitna|kitne|kitni|charge|charges|how much|₹|rs|fee|fees|budget|expensive|mehenga|mehnga|sasta|cheap|affordable|quote|package|packages|daam', ['hey! the full price list’s here → yourbrand.in/prices. tell me what you’re eyeing and i’ll point you to the right one.', 'here’s everything with prices → yourbrand.in/prices. got a budget in mind? i’ll narrow it down.']],
    ['offer', 'reply', 'discount', 'discount|coupon|offer|offers|sale|promo|code|deal|less|kam karo|negotiable|student', ['new here? sign up at yourbrand.in and your first-order code lands in your inbox.', 'there’s always something running at yourbrand.in/offers, grab it before checkout!']],
    ['link', 'dm', 'wants the link', 'link|links|setup|guide|pdf|template|download|send me|send it|bhejo|bhej|where can i get|website|site|url|catalogue|catalog|info|details|detail', ['here you go → yourbrand.in/setup. shout if you get stuck anywhere!', 'sent! → yourbrand.in/setup 🤍']],
    ['collab', 'reply', 'collab request', 'collab|collabs|collaborate|collaboration|partner|partnership|pr|sponsor|sponsorship|ugc|barter|brand deal|work with you|work together|influencer|creator|ambassador|promote', ['love that! share your page + idea here → yourbrand.in/collab and the team gets back within a day.', 'yes, we do collabs! what’s your page and what did you have in mind?']],
    ['job', 'reply', 'job enquiry', 'hiring|job|jobs|intern|internship|vacancy|career|resume|cv|apply|work for you|freelance|freelancer', ['thanks for thinking of us! send your cv + 2 pieces of work to hello@yourbrand.in and the team will look.', 'we’d love to see your work → hello@yourbrand.in. mention what you’re best at!']],
    ['track', 'reply', 'order status', 'track|tracking|where is my|wheres my|order status|kab aayega|kab ayega|kab tak|kab milega|dispatched|shipped|not shipped|my order|my parcel|parcel|awb', ['send me your order number and i’ll pull it up. you can also track it live → yourbrand.in/track', 'on it! what’s the order number? (it starts with #YB)']],
    ['ship', 'reply', 'shipping', 'ship|ships|shipping|deliver|delivers|delivery|courier|international|abroad|pincode|pin code|cod|cash on delivery|how long|how many days|usa|uk|dubai|canada', ['we ship all over india in 3–5 days, and cod’s available. where should it go?', '3–5 days anywhere in india. for outside india, tell me the country and i’ll check for you.']],
    ['return', 'reply', 'returns', 'return|returns|exchange|replace|replacement|wapas|policy|warranty|guarantee', ['easy: 7 days to return or exchange, as long as it’s unused. start here → yourbrand.in/returns', 'you’ve got 7 days for returns and exchanges. want me to start one? send the order number.']],
    ['size', 'reply', 'sizing', 'size|sizes|sizing|fit|fits|small|medium|large|xl|xxl|chart|height|waist|length|measurements', ['size chart’s here → yourbrand.in/sizes. tell me what you usually wear and i’ll suggest one.', 'between two sizes? go up one, it sits better. full chart → yourbrand.in/sizes']],
    ['stock', 'reply', 'stock check', 'stock|available|availability|restock|sold out|out of stock|back in stock|milega|left|preorder|pre order|colour|color|colours|colors|variants|black|white|red|blue|pink|green', ['let me check that for you! which one, and what colour or size?', 'tell me the exact piece and i’ll check. if it’s sold out, i’ll ping you the second it’s back.']],
    ['pay', 'reply', 'payment', 'pay|payment|upi|gpay|paytm|card|emi|net banking|invoice|gst|bill|receipt|advance', ['upi, cards, net banking and cod all work. need a gst invoice? just add the number at checkout.', 'you can pay by upi, card or cod. did a payment get stuck? send me the order number.']],
    ['time', 'reply', 'timings', 'open|close|closed|timing|timings|hours|sunday|holiday|today open|kitne baje|when do you', ['the team’s in 10 to 7, monday to saturday. i’m here all night though 👀', '10am to 7pm, mon to sat. ask me anything in between!']],
    ['place', 'reply', 'location', 'where are you|located|location|address|store|shop|offline|visit|kahan|kaha|city|delhi|mumbai|bangalore|bengaluru|pune|showroom|near me', ['we’re online-first, so we come to you. which city are you in?', 'online only for now, but we deliver to your door. where are you based?']],
    ['book', 'reply', 'booking', 'book|booking|appointment|slot|slots|reserve|schedule|call me|a call|call|meeting|demo|consultation|zoom|phone number|contact number|whatsapp|number', ['let’s do it → yourbrand.in/book. pick any slot and you’ll get a reminder an hour before.', 'sure! grab a time here → yourbrand.in/book. morning or evening better for you?']],
    ['rec', 'reply', 'wants a suggestion', 'recommend|recommendation|suggest|suggestion|which one|which is best|best one|bestseller|best seller|confused|help me choose|gift|gift for|birthday|kaunsa|should i buy|should i get|worth it', ['ooh, let me help. who’s it for, and what’s the budget?', 'our bestseller’s the safe pick, honestly. is it for you or a gift?']],
    ['how', 'reply', 'how it works', 'how does|how do|how to|how can|kaise|process|steps|explain|whats this|kya hai|tell me more|more about|batao|tutorial', ['short version: pick what you like, check out in a minute, and we handle the rest. which part should i explain?', 'happy to explain! here’s the 1-minute version → yourbrand.in/how. want the details on something?']],
    ['quality', 'reply', 'product question', 'quality|material|fabric|cotton|ingredients|safe|skin|vegan|organic|original|genuine|authentic|durable|waterproof|wash|made of|reviews|review|legit|trust', ['good question. everything’s listed on each product page, with real reviews under it → yourbrand.in/shop. which one are you looking at?', 'fair to ask! real customer reviews are here → yourbrand.in/reviews']],
    ['bot', 'reply', 'are you a bot', 'bot|robot|ai|chatgpt|automated|are you real|real person|are you human|human|insaan|automation|who is this|who are you|your name|kaun', ['caught me 😅 i’m the auto-reply. i handle the quick stuff, and a real person takes anything tricky. want one?', 'half and half: i answer the easy ones instantly, humans get the important ones. what do you need?']],
    ['human', 'hold', 'wants a human', 'talk to human|talk to a human|talk to someone|real human|speak to|agent|manager|owner|customer care|customer support|support team|baat karni|baat karo', ['of course. i’ve pulled in a real person and shared this chat, so just tell them what you need.', 'done, a human’s been pinged. what’s it about, so they come prepared?']],
    ['sad', 'reply', 'needs kindness', 'sad|crying|bad day|stressed|tired|lonely|heartbroken|breakup|exam|exams|anxious|😭', ['aw, sending you a hug. bad days pass, promise. anything we can do to make this one better?', 'that sounds rough 🤍 take it easy today. i’m here if you want a distraction.']],
    ['joke', 'reply', 'just chatting', 'joke|funny|lol|lmao|haha|hahaha|bored|sing|dance|meme|😂', ['why did the reel break up with the post? it needed more engagement. okay, i’ll stick to replies.', 'haha okay you’re fun. anything i can actually help with, or are we just vibing?']],
    ['flirt', 'reply', 'just chatting', 'marry|date me|single|cute|i love you|love you|beautiful|handsome|crush|babe|baby|jaan', ['blushing in auto-reply 🫠 i’m taken by this inbox, sorry. can i help with an order?', 'you’re sweet! i can’t do dinner but i can do free advice on what to buy.']],
    ['howru', 'reply', 'small talk', 'how are you|how r u|hows it going|whats up|wassup|sup|kaise ho|kaisi ho|kya haal|kya chal|how you doing|wyd', ['doing great, inbox is at zero! how about you? anything i can help with?', 'all good here! what’s up with you?']],
    ['thanks', 'reply', 'thank you', 'thanks|thank you|thank|thx|ty|tysm|shukriya|dhanyavad|🙏|appreciate', ['anytime! i’m here if you need anything else 🤍', 'of course! come back whenever.']],
    ['yes', 'reply', 'said yes', 'yes|yeah|yep|yup|haan|ha|ok|okay|sure|done|cool|theek hai|perfect|alright', null],
    ['no', 'reply', 'said no', 'no|nope|nah|nahi|not really|nvm|never mind|nothing|kuch nahi', ['no worries at all! i’m around if something comes up.', 'all good. ping me anytime 🤍']],
    ['bye', 'reply', 'goodbye', 'bye|goodbye|good night|goodnight|gn|see you|see ya|ttyl|cya', ['bye! come back soon 🤍', 'good night! i’ll be up, obviously.']],
    ['hi', 'reply', 'greeting', 'hi|hii|hello|helo|hey|heyy|heya|yo|hola|namaste|good morning|good evening|good afternoon|gm', ['hey! what can i help with today?', 'hii! looking for something or just saying hi?']],
    ['love', 'reply', 'compliment', 'love this|love it|loved|love|amazing|fire|great|nice|wow|awesome|obsessed|insane|so good|best|beautiful page|big fan|fan|slay|mast|badhiya|sundar|❤|🔥|😍|👏|✨|💙|🤍', ['thank youuu, this made our day 🤍', 'stoppp, you’re too kind! which bit did you like the most?']],
    ['rude', 'hold', 'rude message', 'stupid|idiot|shut up|hate you|hate this|useless|trash|cringe|pathetic|dumb|loser', ['fair, noted. i’ve passed that on to the team. want to tell me what went wrong?', 'sorry you feel that way. a human will read this one, not just me.']],
    ['wx', 'reply', 'just chatting', 'weather|rain|raining|hot today|cold today|garmi|sardi|baarish|snow|winter|summer', ['no windows in this inbox, sadly 😅 but it’s always a good day to treat yourself. what can i help with?', 'perfect weather for staying in and scrolling, i’d say. need anything from us?']],
    ['pet', 'reply', 'just chatting', 'cat|cats|dog|dogs|puppy|kitten|pet|pets|kutta|billi', ['pets are the real managers here 🐶 send a pic, that’s an order. anything you need from us?', 'huge pet people here. what’s their name?']],
    ['food', 'reply', 'just chatting', 'food|hungry|pizza|biryani|momos|chai|coffee|lunch|dinner|eat|khana|maggi|burger', ['now i’m hungry and i don’t even have a stomach. chai first, then tell me what you need?', 'strong choice. go eat, i’ll be here when you’re back 🤍']],
    ['fun', 'reply', 'just chatting', 'movie|movies|song|songs|music|guitar|netflix|series|cricket|ipl|kohli|football|game|games|book|books|travel|trip|goa', ['okay we have the same taste. i could chat about this all day, but tell me, anything i can help you with?', 'say less, adding that to my list! are you here for something or just hanging out?']],
    ['deep', 'reply', 'just chatting', 'meaning of life|purpose|universe|god|destiny|philosophy|something interesting|random fact|fun fact|interesting fact|a secret|story', ['fun fact: honey never goes bad. unlike an unanswered dm. what can i do for you?', 'big question for a small inbox! i’d say: be kind, reply fast. what else is on your mind?']],
    ['now', 'reply', 'time check', 'what time|what day|what date|time is it|date today|which day|time kya', [() => 'it’s ' + new Date().toLocaleString('en-IN', { weekday: 'long', hour: 'numeric', minute: '2-digit' }).toLowerCase() + ' on my side. anything i can help with?', () => 'my clock says ' + new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase() + '. what do you need?']],
    ['news', 'reply', 'when is it out', 'launch|launching|drop|new collection|coming soon|next video|next reel|upload|part 2|part two|giveaway|event|when is', ['soon! turn on post notifications and you’ll see it first. want me to dm you when it’s out?', 'can’t spoil it yet 👀 but i can put you on the early list. want in?']],
  ].map(([id, out, intent, words, says]) => ({ id, out, intent, says, words: words.split('|') }));
  const follow = { price: 'great → yourbrand.in/prices. tell me which one and i’ll hold it for you.', book: 'locked → yourbrand.in/book. see you then!', collab: 'amazing. drop your page link here and i’ll pass it to the team.', stock: 'on it! i’ll dm you the second it’s confirmed.', rec: 'okay! give me the budget and i’ll send two picks.', human: 'they’re on the way. usually takes a few minutes in working hours.', bot: 'done! a real person will jump in here.', news: 'you’re on the list 🤍', ship: 'cool, send me your pincode and i’ll give you the exact date.' };
  const STOP = new Set('a an the is are am was were be do does did you your u ur i me my we our it its this that these those to of for in on at with and or but so if can could would will should have has had get got want need please pls bro bhai yaar sis hai ho ka ki ke ko se mein main mujhe aap tum any some there here about just also really very what when where who why how which than then hey hi like bring tell whats something anything know think make take today now good more much many all from not dont cant im ive'.split(' '));

  function think(raw, m) {
    const t = norm(raw), words = t.trim().split(' ').filter(Boolean);
    const nm = raw.match(/\b(?:i am|i['’]?m|my name is|this is|mera naam)\s+([a-z]{3,12})\b/i);
    if (nm && !STOP.has(nm[1].toLowerCase()) && /name is|naam|this is/i.test(nm[0])) mem.name = nm[1].toLowerCase();
    // sums, because someone always tries
    const sum = raw.replace(/[x×]/g, '*').match(/(\d+(?:\.\d+)?)\s*([-+*/])\s*(\d+(?:\.\d+)?)/);
    if (sum && !/order|#/.test(t)) { const a = +sum[1], b = +sum[3], r = { '+': a + b, '-': a - b, '*': a * b, '/': b ? a / b : NaN }[sum[2]]; if (isFinite(r)) return { out: 'reply', intent: 'quick maths', conf: 99, say: `${+r.toFixed(2)}. didn’t expect maths in the dms, but okay!` }; }
    if (/#\s?\w*\d{3,}|\b(yb)?\d{5,}\b/i.test(raw)) { const id = raw.match(/#?\s?\w*\d{3,}/)[0].trim(); return { out: 'reply', intent: 'order number', conf: 96, say: `got it, ${id}. i’m pulling it up and i’ll message you the status right here.` }; }
    const hits = K.map(k => {
      let sc = 0;
      for (const w of k.words) {
        if (t.includes(' ' + w + ' ') || (/[^\x00-\x7f]/.test(w) && t.includes(w))) sc += w.includes(' ') ? 3.2 : 2;
        else if (!w.includes(' ') && words.some(x => near(x, w))) sc += 1.3;
      }
      return { k, sc };
    }).filter(h => h.sc > 0);
    const weak = { how: .55, love: .8, hi: .35, yes: .4, no: .4, thanks: .7, flirt: .8, stock: .85, place: .9 }, first = { angry: 1.8, human: 1.6, rude: 1.4, custom: 1.3 };
    hits.forEach(h => { h.sc *= (weak[h.k.id] || 1) * (first[h.k.id] || 1); });
    hits.sort((a, b) => b.sc - a.sc);
    const hello = hits.some(h => h.k.id === 'hi') && hits.length > 1 ? 'hey' + (mem.name ? ' ' + mem.name : '') + '! ' : '';
    if (hits.length) {
      const k = hits[0].k, two = hits.find(h => h !== hits[0] && h.sc > 1.5 && !(k.id === 'track') && !['hi', 'yes', 'no', 'love', 'thanks', 'how', 'wx', 'pet', 'food', 'fun', 'now', 'deep'].includes(h.k.id));
      let say = k.says ? k.says[(mem.seen[k.id] = (mem.seen[k.id] || 0) + 1) % 2 ? 0 : 1] : (follow[mem.topic] || 'perfect! what should i help you with next?');
      if (typeof say === 'function') say = say();
      let out = k.out;
      if (m === 'comment' && ['price', 'link', 'collab', 'book', 'offer', 'job'].includes(k.id)) { out = 'dm'; say = pick(['just sent it to your dms!', 'check your dms 👀 it’s there.']); }
      else if (two && out !== 'hold') say += ' also, ' + two.k.says[0].replace(/^(hey!|yes!|ooh,|love that!)\s*/i, '');
      if (!['yes', 'no', 'thanks', 'hi', 'love'].includes(k.id)) mem.topic = k.id;
      say = say.replace(/^hey! /, hello ? '' : 'hey! ');
      return { out, intent: k.intent + (two && out === 'reply' ? ' + ' + two.k.intent : ''), conf: Math.min(98, Math.round(82 + hits[0].sc * 3.2)), say: hello + say };
    }
    // nothing matched: still answer like a person would, about the thing they said, and let a human know
    const topic = words.filter(w => !STOP.has(w) && /\p{L}{3,}/u.test(w)).pop();
    const ask = /\?|^\s(what|when|where|who|whos|whats|wheres|why|how|which|tell|can|do|does|is|are|kya|kab|kaise|kaun)\b/.test(' ' + raw.toLowerCase()) || raw.includes('?');
    if (!/\p{L}{2,}/u.test(raw)) return { out: 'reply', intent: 'reaction', conf: 84, say: pick(['🤍 right back at you!', 'haha noted. anything i can help with?']) };
    if (words.length <= 2 && !ask) return { out: 'reply', intent: 'short message', conf: 78, say: topic ? `“${topic}”, got it! are you looking to buy, asking something, or just saying hi?` : 'i’m listening! tell me a little more?' };
    return { out: 'reply', intent: (topic || 'open question') + ' · human copied in', conf: 72, say: ask
      ? pick([`good question about ${topic ? '“' + topic + '”' : 'that'}! i want to get it right, so i’ve looped in the team and they’ll answer here. meanwhile, want prices, delivery info or a call?`, `ooh, let me get you a proper answer on ${topic ? '“' + topic + '”' : 'that'}. i’ve asked the team. is this for an order or just curious?`])
      : pick([`i hear you${mem.name ? ', ' + mem.name : ''}! i’ve noted the ${topic ? '“' + topic + '”' : ''} part for the team. want me to help with anything right now?`, `thanks for telling us! passing this on. is there something i can sort out for you today?`]) };
  }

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
    const rule = think(text, m), out = rule.out;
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
    meter.style.width = rule.conf + '%';
    slot('brain').textContent = `intent: ${rule.intent} · ${rule.conf}% sure`;
    await wait(500); go(pipe(2));
    await wait(350); light(node('brain'), false); flow.classList.add('run'); light(node(out));
    const typing = bubble('typing');
    await wait(500 + Math.min(700, rule.say.length * 6));
    typing && typing.remove();
    const secs = ((performance.now() - t0) / 1000).toFixed(1);
    const label = out === 'hold' ? `replied + human called in · ${secs}s` : out === 'dm' ? `${m === 'comment' ? 'comment → dm' : 'dm'} · ${secs}s` : `auto-reply · ${secs}s`;
    bubble(out === 'hold' ? 'held' : 'outb', rule.say, label);
    handled++;
    slot('log').textContent = `${handled} handled · last: ${out === 'hold' ? 'human called in' : 'replied in ' + secs + 's'}`;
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
  const DP = ['riya', 'dev', 'ananya', 'kabir', 'tara'].map(n => `assets/dp/${n}.jpg`), LK = [12, 4, 31, 7, 2];
  const NOTE = ['need chai', 'new reel up!', 'delhi winters', 'send recs'];
  const R = ['pg-6platforms', 'pg-500k', 'pg-20posts', 'pg-2channels', 'piyush-4'];
  const scenes = [
    { view: 'inbox', unread: true, say: ['price kya hai?', 'do you do collabs?', 'which mic is this?', 'where do i start?', 'loved this reel!'],
      ok: ['You: sent you the details!', 'You: yes! what’s the idea?', 'You: here’s the link', 'You: start with this one', 'You: thank youu'], sum: 'replied' },
    { view: 'comments', say: ['link pls', 'LINK', 'send the link', 'link??', 'need this'], sum: 'links sent' },
    { view: 'inbox', tag: true, unread: true, say: ['how much for a video?', 'can we collab?', 'can we get on a call?', 'need this for my brand', 'what are your rates?'], sum: 'leads saved' },
    { view: 'inbox', say: ['Seen 3d ago', 'You: any update? · 5d', 'Seen on Monday', 'said “next week” · 8d', 'Seen 4d ago'],
      ok: Array(5).fill('You: hey, still up for this?'), sum: 'followed up' },
  ];
  const av = (i, st = i % 2 === 0) => `<span class="i-av${st ? ' st' : ''}"><img src="${DP[i]}" alt=""></span>`;
  const sig = '<svg class="i-sg" viewBox="0 0 66 14"><path d="M1 10h2v3H1zM5 8h2v5H5zM9 5h2v8H9zM13 2h2v11h-2z"/><path d="M29 3a11 11 0 0 1 7.500 3l1.500-1.600a13 13 0 0 0-18 0L21.500 6A11 11 0 0 1 29 3zm0 4a7 7 0 0 0-4.600 1.800L26 10.400a4.500 4.500 0 0 1 6 0l1.600-1.600A7 7 0 0 0 29 7zm0 4l-1.600 1.200L29 14l1.600-1.800z"/><rect x="43" y="1.500" width="19" height="11" rx="3.200" fill="none" stroke="#0c1014" stroke-opacity=".4"/><rect x="44.800" y="3.300" width="13" height="7.400" rx="1.700"/><path d="M63.500 5v4c1.500-.5 1.500-3.500 0-4z" opacity=".5"/></svg>';
  const status = `<div class="i-sb"><span data-clock2>9:00</span>${sig}</div>`;
  const nav = on => `<div class="i-nv">${I.home}${I.reel}<span class="${on ? '' : 'i-dt'}">${I.send}</span>${I.find}<img class="${on}" src="${ME}" alt=""></div>`;
  const views = {
    inbox: s => status + `<div class="i-hd">${I.back}<b>piyush.glitch ${I.down}</b>${I.edit}</div><div class="i-se">${I.find}Search</div>
      <div class="i-nt"><div><q>note…</q><img src="${ME}" alt=""><span>Your note</span></div>${NOTE.map((n, i) => `<div><q>${n}</q><img src="${DP[i]}" alt=""><span>${N[i]}</span></div>`).join('')}</div>
      <div class="i-mh"><b>Messages</b><span>Requests (3)</span></div><div class="i-ls">` +
      s.say.map((m, i) => `<div class="i-dm${s.unread ? ' un' : ''}" data-job>${av(i)}<p><span>${N[i]}</span><em>${m}${s.unread ? ' · 1m' : ''}</em></p><span class="i-rt">${I.cam}</span></div>`).join('') + '</div>' + nav(''),
    comments: s => `<div class="i-vid"><img src="assets/reels/pg-6platforms.jpg" alt=""><div class="i-rl"><b>Reels</b>${I.cam}</div></div><div class="i-sh"><h4>Comments${I.send}</h4><div class="i-ls">` +
      s.say.map((m, i) => `<div class="i-cm" data-job>${av(i, false)}<p><b>${N[i]} <small>1m</small></b><span>${m}</span><span class="i-rp">Reply</span></p><span class="i-lk">${I.heart}<small>${LK[i]}</small></span></div>`).join('') +
      `</div><div class="i-em">❤️ 🙌 🔥 👏 😢 😍 😮 😂</div><div class="i-cp"><img src="${ME}" alt=""><span data-cp>Add a comment…</span></div></div>`,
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
      if (ok) { const r = j.querySelector('.i-rp'); r.className = 'i-rp yes'; r.innerHTML = `<img src="${ME}" alt=""><b>piyush.glitch</b> check your dms 🤍`; cp.textContent = 'Add a comment…'; }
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

// headings slide in word by word, pieces tumble in
document.querySelectorAll('.sec-head h2, .film-h h2, .about-copy h2, .c-say h2').forEach(h => {
  let w = 0;
  const cut = el => [...el.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(x => { if (!x.trim()) { f.append(x); return; } const a = document.createElement('span'), b = document.createElement('span'); a.className = 'wd'; b.textContent = x; b.style.setProperty('--w', w++); a.append(b); f.append(a); });
      n.replaceWith(f);
    } else if (n.nodeType === 1 && n.tagName !== 'IMG') cut(n);
  });
  cut(h); h.dataset.rv = '';
});
document.querySelectorAll('.acct, .auto-points li, .wall li, .also-do li, .dr-window, .dr-stat, .book, .phone, .flow, .film, .c-th img').forEach(e => { e.style.setProperty('--d', [...e.parentElement.children].indexOf(e) % 6); });
const come = [...document.querySelectorAll('[data-rv], .acct, .auto-points li, .wall, .also-do, .dr-window, .dr-side, .book, .auto-in, .film, .vs-in')];
come.forEach(e => { if (!('rv' in e.dataset)) e.classList.add('rv'); });
const rvo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rvo.unobserve(e.target); } }), { threshold: .12 });
come.forEach(e => rvo.observe(e));

// the papers on the intro can be picked up and moved
if (!touch) document.querySelectorAll('[data-drag]').forEach(p => {
  let x = 0, y = 0, from = null;
  p.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; e.preventDefault(); from = [e.clientX - x, e.clientY - y]; p.classList.add('held'); p.setPointerCapture(e.pointerId); });
  p.addEventListener('pointermove', e => { if (!from) return; x = e.clientX - from[0]; y = e.clientY - from[1]; p.style.setProperty('--dx', x + 'px'); p.style.setProperty('--dy', y + 'px'); });
  ['pointerup', 'pointercancel'].forEach(n => p.addEventListener(n, () => { from = null; p.classList.remove('held'); }));
});

// contact scrapbook drifts with the mouse
const page = document.querySelector('[data-page]');
if (page && !reduce && !touch) {
  page.querySelectorAll('[data-depth]').forEach(e => e.style.setProperty('--k', e.dataset.depth));
  page.addEventListener('pointermove', e => { const r = page.getBoundingClientRect(); page.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5) * 26); page.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5) * 26); });
}

// background music: browsers only allow sound after a tap or key press, so it starts on the first one. the button turns it off for good.
const snd = document.querySelector('[data-sound]');
if (snd) {
  const say = snd.querySelector('[data-sound-t]'); let au = null, want = localStorage.getItem('music') !== 'off';
  const show = on => { snd.setAttribute('aria-pressed', on); say.textContent = on ? 'music on' : 'music off'; };
  const play = () => { if (!au) { au = new Audio('assets/audio/bg.mp3'); au.loop = true; au.volume = .35; au.onplay = () => show(true); au.onpause = () => show(false); } return au.play(); };
  const first = e => { if (e.target.closest && e.target.closest('[data-sound]')) return; if (!want) { off(); return; } play().then(off, () => {}); };
  const evs = ['click', 'keydown', 'touchend'], off = () => evs.forEach(n => removeEventListener(n, first));
  evs.forEach(n => addEventListener(n, first));
  snd.addEventListener('click', () => { off(); if (au && !au.paused) { au.pause(); want = false; } else { play().catch(() => {}); want = true; } localStorage.setItem('music', want ? 'on' : 'off'); });
  document.addEventListener('visibilitychange', () => { if (!au) return; if (document.hidden) { au.dataset.was = au.paused ? '' : '1'; au.pause(); } else if (au.dataset.was) au.play(); });
}
