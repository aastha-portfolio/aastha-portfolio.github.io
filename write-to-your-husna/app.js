/* the instagram account that receives letters and posts the story mention */
const US = "graciensylph";

const $ = id => document.getElementById(id), body = document.body, letter = $("letter");
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

function go(step) {
  body.dataset.step = step;
  for (const s of ["open", "closed", "write", "sent", "read"]) $(s).hidden = s !== step;
  scrollTo(0, 0);
}

/* the song: the official upload, played by youtube */
let player;
function song() {
  if (player) { player.playVideo?.(); return; }
  player = {};
  document.querySelector(`#${body.dataset.step} .song`).innerHTML = '<div id="player"></div>';
  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player("player", {
      width: 220, height: 220, videoId: "ScvKb5IqQBI", host: "https://www.youtube-nocookie.com",
      playerVars: { autoplay: 1, playsinline: 1, loop: 1, playlist: "ScvKb5IqQBI", rel: 0 },
      events: { onReady: e => { e.target.getIframe().title = "Husna by Retrospect"; e.target.playVideo(); } },
    });
  };
  const s = document.createElement("script");
  s.src = "https://www.youtube.com/iframe_api";
  document.head.append(s);
}

/* flowers: one opens for every few letters */
const canvas = $("garden"), g = canvas.getContext("2d");
let opened = null, flowers = [], raf = 0, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function spot() {
  // keep the middle, where people write, mostly clear
  for (let i = 0; i < 20; i++) {
    const x = rnd(), y = rnd();
    if (flowers.every(f => Math.hypot(f.x - x, f.y - y) > .085) && (y > .8 || y < .1 || x > .8 || x < .05)) return { x, y };
  }
  return { x: rnd(), y: .82 + rnd() * .16 };
}
function flower(c, x, y, r, turn, open, tone) {
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(1, .86);
  for (let i = 0; i < 5; i++) {
    c.save(); c.rotate(i * Math.PI * 2 / 5 + (i % 2 ? .06 : -.05));
    const L = r * open * (i % 2 ? .96 : 1.05), W = L * .5;
    const p = c.createLinearGradient(0, 0, 0, -L);
    p.addColorStop(0, "#3a0f1c"); p.addColorStop(.3, tone ? "#7d3349" : "#8c3d54"); p.addColorStop(1, tone ? "#a85a70" : "#bb6f84");
    c.fillStyle = p; c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(-W * .5, -L * .25, -W * 1.25, -L * .8, -W * .4, -L);
    c.quadraticCurveTo(0, -L * .9, W * .34, -L * 1.02);
    c.bezierCurveTo(W * 1.2, -L * .8, W * .5, -L * .25, 0, 0); c.fill();
    c.strokeStyle = "#4a162866"; c.lineWidth = Math.max(.6, r * .02);
    for (const k of [-.22, 0, .22]) { c.beginPath(); c.moveTo(0, -L * .1); c.quadraticCurveTo(k * W * .6, -L * .5, k * W * 1.7, -L * .82); c.stroke(); }
    c.restore();
  }
  c.fillStyle = "#c9a869"; c.beginPath(); c.arc(0, 0, r * .075 * open, 0, 7); c.fill();
  c.restore();
}
function draw(now) {
  const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  let busy = false;
  for (const f of flowers) {
    const t = still ? 1 : Math.max(0, Math.min(1, (now - f.born) / 1500)), o = 1 - (1 - t) ** 3;
    if (t < 1) busy = true;
    g.globalAlpha = .88 * Math.min(1, t * 3);
    flower(g, f.x * w, f.y * h, f.r * Math.min(1, .62 + w / 2600), f.turn + (1 - o) * .7, o, f.tone);
  }
  g.globalAlpha = 1; raf = busy ? requestAnimationFrame(draw) : 0;
}
const paint = () => { if (!raf) raf = requestAnimationFrame(draw); };
function grow() {
  const want = Math.min(34, Math.ceil((opened ? 170 : letter.value.trim().length) / 7));
  while (flowers.length < want) flowers.push({ ...spot(), r: 18 + rnd() * 20, turn: rnd() * 6.3, tone: rnd() > .5, born: performance.now() });
  flowers.length = Math.min(flowers.length, want);
  paint();
}
addEventListener("resize", () => { paint(); fit(); });

/* writing */
function fit() { letter.style.height = "auto"; letter.style.height = letter.scrollHeight + "px"; }
function typed() {
  fit(); grow();
  const n = 280 - letter.value.length;
  $("left").textContent = n <= 60 ? `${n} letters left` : "";
}
letter.addEventListener("input", typed);
$("start").onclick = () => { go("write"); song(); $("name").focus({ preventScroll: true }); fit(); };

/* the whole letter lives inside its link, after the #, so it is never stored or sent to a server */
const LINK = location.origin + location.pathname.replace(/(letter\/)?(index\.html)?$/, "") + "letter/#";
const pipe = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function seal(name, text) {
  const raw = new TextEncoder().encode(JSON.stringify([name, text]));
  try { return "1" + b64(await pipe(raw, new CompressionStream("deflate-raw"))); } catch { return "0" + b64(raw); }
}
async function unseal(s) {
  let u = unb64(s.slice(1)); if (s[0] === "1") u = await pipe(u, new DecompressionStream("deflate-raw"));
  const [name, text] = JSON.parse(new TextDecoder().decode(u));
  if (typeof name !== "string" || typeof text !== "string" || !text) throw 0;
  return { name: name.slice(0, 20), text: text.slice(0, 280) };
}

/* the story picture, made on this device */
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
function lines(c, text, max) {
  const out = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (let word of para.split(/\s+/)) {
      while (c.measureText(word).width > max) { // a single very long word
        let k = word.length; while (k > 1 && c.measureText(word.slice(0, k)).width > max) k--;
        if (line) { out.push(line); line = ""; }
        out.push(word.slice(0, k)); word = word.slice(k);
      }
      const next = line ? line + " " + word : word;
      if (c.measureText(next).width > max) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}
let file, url;
async function makeStory({ name, text }) {
  const font = '"Tiro Devanagari Hindi","Gulzar",serif';
  const [bg] = await Promise.all([load("grass.jpg"), document.fonts.load(`60px "Tiro Devanagari Hindi"`, "aह" + name + text), document.fonts.load(`60px Gulzar`, name + text), document.fonts.load("600 40px Mukta", "a")]);
  const c = Object.assign(document.createElement("canvas"), { width: 1080, height: 1920 }), x = c.getContext("2d");
  x.fillStyle = "#050603"; x.fillRect(0, 0, 1080, 1920);
  x.drawImage(bg, -640, 110, 2300, 2300);
  let v = x.createLinearGradient(0, 0, 0, 1920);
  v.addColorStop(0, "#050603"); v.addColorStop(.08, "#050603d0"); v.addColorStop(.55, "#05060399"); v.addColorStop(.66, "#05060300"); v.addColorStop(.8, "#05060300"); v.addColorStop(1, "#050603");
  x.fillStyle = v; x.fillRect(0, 0, 1080, 1920);
  const spots = [[110, 1400, 46], [235, 1500, 34], [960, 1560, 42], [330, 1390, 26], [800, 1590, 28], [80, 1580, 30], [420, 1560, 24]];
  spots.slice(0, Math.max(2, Math.min(7, Math.round(flowers.length / 3)))).forEach(([a, b, r], i) => flower(x, a, b, r, i * 1.3, 1, i % 2));
  x.fillStyle = "#f6f4ee"; x.textBaseline = "alphabetic";
  let top = 112; const head = `dear husna ${name},`;
  do x.font = `${top}px ${font}`; while (x.measureText(head).width > 900 && (top -= 2) > 40);
  x.fillText(head, 90, 350);
  const rtl = /^[^A-Za-z\u0900-\u097F]*[\u0590-\u08FF]/.test(text), tall = /[\u0600-\u06FF]/.test(text) ? 1.95 : 1.36;
  let size = 76, ls;
  for (; size >= 30; size -= 2) { x.font = `${size}px ${font}`; ls = lines(x, text, 900); if (ls.length * size * tall <= 800) break; }
  x.direction = rtl ? "rtl" : "ltr"; x.textAlign = rtl ? "right" : "left";
  ls.forEach((l, i) => x.fillText(l, rtl ? 990 : 90, 350 + size * .55 + (i + 1) * size * tall));
  x.direction = "ltr"; x.textAlign = "left";
  x.font = "600 40px Mukta,sans-serif"; x.fillText("from a secret admirer", 90, 1690);
  x.textAlign = "right"; x.fillText("@retrospect.mp4", 990, 1690);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .92));
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(blob); file = new File([blob], "a-letter-for-me.jpg", { type: "image/jpeg" });
  $("save").href = url;
  $("share").hidden = !navigator.canShare?.({ files: [file] });
  $("save").classList.toggle("alt", !$("share").hidden);
}
/* finishing a letter: it reaches us as a dm from the person who wrote it */
$("form").onsubmit = async e => {
  e.preventDefault();
  const name = $("name").value.trim().replace(/\s+/g, " "), text = letter.value.trim().replace(/\n{3,}/g, "\n\n");
  const who = $("handle").value.trim().replace(/^.*instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "").toLowerCase();
  const miss = (id, m) => { $("note").textContent = m; $(id).focus(); };
  if (!name) return miss("name", "add their first name.");
  if (!text) return miss("letter", "your letter is still empty.");
  if (!/^[a-z0-9._]{1,30}$/.test(who)) return miss("handle", "that doesn’t look like an instagram username. check it and try again.");
  $("handle").value = who;
  const link = LINK + await seal(name, text), msg = `a letter for @${who}\n${link}`;
  let copied = false;
  try { await navigator.clipboard.writeText(msg); copied = true; } catch {}
  $("copy").value = msg; $("copy").hidden = copied;
  $("sentp").textContent = `${copied ? `your letter to ${name} is copied.` : "copy the message below."} paste it in our instagram chat and press send. we’ll tell ${name} they have a secret admirer.`;
  $("chat").href = "https://ig.me/m/" + US; $("peek").href = link;
  go("sent"); document.querySelector("#sent h2").focus({ preventScroll: true }); if (!copied) $("copy").select();
};
$("edit").onclick = () => { go("write"); fit(); letter.focus(); };
$("again").onclick = () => { for (const id of ["name", "letter", "handle"]) $(id).value = ""; flowers = []; paint(); go("write"); typed(); $("name").focus(); };

/* opening a letter */
$("share").onclick = () => navigator.share({ files: [file] }).catch(() => {});
$("stop").href = "https://ig.me/m/" + US;
async function arrive() {
  if (!/\/letter\/(index\.html)?$/.test(location.pathname)) return;
  opened = null; go("closed");
  try { opened = await unseal(location.hash.slice(1)); }
  catch { $("hello").textContent = "this letter didn’t open"; $("hellop").textContent = "the link looks cut off. go back to your message and tap it again."; $("openit").hidden = true; return; }
  $("openit").hidden = false;
  $("hello").textContent = `${opened.name}, someone wrote you a letter`; $("hello").dir = "auto";
  $("dear").textContent = `dear husna ${opened.name},`; $("text").textContent = opened.text;
}
$("openit").onclick = () => { go("read"); song(); grow(); $("dear").focus({ preventScroll: true }); makeStory(opened).catch(() => { $("share").hidden = $("save").hidden = true; }); };
addEventListener("hashchange", arrive); arrive();
