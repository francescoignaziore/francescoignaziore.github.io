// Ruota della fortuna: spin, hear a random sound to the end, then open the tab
// at the bottom and guess who is speaking.
// The sounds come from gioco.js, written by ruota.py.
const { themes, sounds } = window.GAME;
const COLORS = ["#ff8f6b", "#6fd3c1", "#f58fc0", "#9fd65f", "#7fb8ff", "#ffb14a", "#c9a2ff", "#ff7d8a", "#5fd0ea", "#e3d26a", "#b7c4a1", "#f0a58f"];
const names = [...new Set(sounds.map(s => s.who))].sort((a, b) => a.localeCompare(b, "it"));

const $ = id => document.getElementById(id);
const disc = $("disc"), spin = $("spin"), hear = $("hear"), drawer = $("drawer"), tab = $("tab"), fill = $("bar").firstElementChild;
const step = 360 / themes.length, audio = new Audio();
const pick = list => list[Math.floor(Math.random() * list.length)];
const date = day => new Date(day + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" })
  .replaceAll(" ", "\u00a0");
let current = null, right = 0, played = 0, left = [];

const svg = (tag, attrs, text = "") => {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.textContent = text;
  return n;
};
const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r].map(x => x.toFixed(2)).join(" ");
themes.forEach((t, i) => disc.append(
  svg("path", { d: `M0 0L${at(i * step, 98)}A98 98 0 0 1 ${at((i + 1) * step, 98)}Z`, fill: COLORS[i % COLORS.length] }),
  svg("text", { transform: `rotate(${(i + .5) * step - 90}) translate(92 0)`, "text-anchor": "end", "dominant-baseline": "central" },
    t.split(/[:,]| e /)[0])));

names.forEach((w, i) => {
  const b = Object.assign(document.createElement("button"), { textContent: w });
  b.style.setProperty("--c", COLORS[i % COLORS.length]);
  b.onclick = () => answer(w);
  $("names").append(b);
});

const say = (title, text = "") => { $("verdict").textContent = title; $("quote").textContent = text; };
const score = () => { $("score").textContent = `${right} su ${played}`; };

function pull(on) {
  drawer.classList.toggle("open", on);
  tab.setAttribute("aria-expanded", on);
  $("choices").inert = !on;
}
const showTab = on => { if (!on) pull(false); drawer.classList.toggle("away", !on); };

// Heard to the end: now the guess is allowed.
audio.onended = () => {
  if (!current) return;
  showTab(true);
  say("Chi parla?", "Apri la linguetta e scegli.");
};
const progress = () => {
  fill.style.transform = `scaleX(${audio.muted || !audio.duration ? 0 : audio.currentTime / audio.duration})`;
  requestAnimationFrame(progress);
};
progress();

function listen() {
  audio.currentTime = 0;
  audio.play().catch(() => {
    if (!audio.error || !current) return;   // blocked by the browser: "Ascolta" is right there
    current = null;
    hear.disabled = true; spin.disabled = false;
    say("Questo suono non si carica.", "Gira ancora.");
  });
}

async function go() {
  if (!left.length) left = [...sounds];
  const target = pick(themes.filter(t => left.some(s => s.theme === t)));
  const sound = pick(left.filter(s => s.theme === target));
  left = left.filter(s => s !== sound);
  spin.disabled = hear.disabled = true;
  showTab(false);
  say("Gira, gira…");

  // Phones only allow sound that starts from a tap, so unlock the player now.
  audio.pause();
  audio.muted = true;
  audio.src = `sounds/${sound.id}.mp3`;
  const unlocked = audio.play().then(() => audio.pause()).catch(() => {});

  const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 4200;
  const stopAt = -(themes.indexOf(target) + .5 + (Math.random() - .5) * .7) * step;
  const from = Number(disc.dataset.turn || 0);
  const to = from + 360 * 5 + ((stopAt - from) % 360 + 360) % 360;
  disc.dataset.turn = to;
  disc.style.transitionDuration = ms + "ms";
  disc.style.transform = `rotate(${to}deg)`;
  // A slow connection must not leave the wheel stuck.
  await new Promise(r => setTimeout(r, ms));
  await Promise.race([unlocked, new Promise(r => setTimeout(r, 3000))]);
  audio.muted = false;

  current = sound;
  hear.disabled = false;
  say("Ascolta bene…", target);
  listen();
}

function answer(w) {
  if (!current) return;
  const s = current, ok = w === s.who;
  current = null;
  played++; if (ok) right++;
  audio.pause();
  showTab(false);
  say(ok ? `Giusto! È ${s.who}.` : w ? `No, non è ${w}: è ${s.who}.` : `È ${s.who}.`,
    [s.text && `«${s.text}»`, date(s.when)].filter(Boolean).join(" "));
  score();
  spin.disabled = false; spin.textContent = "Ancora"; spin.focus({ preventScroll: true });
}

spin.onclick = go;
hear.onclick = listen;
$("again").onclick = listen;
$("skip").onclick = () => answer(null);

// Tap the tab, or pull it up and down.
let grab = 0, pulled = false;
tab.onpointerdown = e => { grab = e.clientY; pulled = false; tab.setPointerCapture(e.pointerId); };
tab.onpointerup = e => {
  const dy = e.clientY - grab;
  if (Math.abs(dy) < 16) return;
  pulled = true;
  pull(dy < 0);
  setTimeout(() => { pulled = false; }, 50);   // swallow the click that may follow
};
tab.onclick = () => { if (!pulled) pull(!drawer.classList.contains("open")); };
$("reset").onclick = () => { right = played = 0; score(); };
score();
