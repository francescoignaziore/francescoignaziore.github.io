// Ruota della fortuna: spin, hear a random sound, guess who is speaking.
// Uses S, TEXTS, SPEAKERS, theme, color, el, date and stopAll from index.html.
(() => {
  // The card shows the sender. These were probably recorded by, or with, someone else.
  const NOT_SURE = new Set(["60bce2cebd3c", "eba21ce954b3", "763102178955", "03bd330c93af"]);
  const LONGEST = 15;   // seconds: longer notes slow the game down
  const byId = Object.fromEntries(S.map(s => [s.id, s]));
  const fair = s => {
    const source = byId[s.from] || s;
    return s.sec <= LONGEST && !NOT_SURE.has(source.id) && !(TEXTS[s.id] || "").startsWith("(")
      && (source.kind === "vocale" || source.id in SPEAKERS);
  };
  // A theme named after a person would give the answer away.
  const slice = s => theme(s) === "Antongiulio" ? "L'incendio" : theme(s);
  const pool = S.filter(fair);
  const slices = themes.filter(t => pool.some(s => slice(s) === t));
  const names = people.map(([w]) => w).filter(w => pool.some(s => s.who === w)).sort((a, b) => a.localeCompare(b, "it"));

  const dialog = $("wheel"), disc = $("disc"), spin = $("spin"), hear = $("hear"), skip = $("skip");
  const step = 360 / slices.length, audio = new Audio();
  const pick = list => list[Math.floor(Math.random() * list.length)];
  let turn = 0, current = null, right = 0, played = 0, left = new Set(pool.map(s => s.id));

  const NS = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs, text = "") => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    n.textContent = text;
    return n;
  };
  const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r].map(x => x.toFixed(2)).join(" ");
  slices.forEach((t, i) => {
    const mid = (i + .5) * step;
    disc.append(
      svg("path", { d: `M0 0L${at(i * step, 98)}A98 98 0 0 1 ${at((i + 1) * step, 98)}Z`, fill: COLORS[i % COLORS.length] }),
      svg("text", { transform: `rotate(${mid - 90}) translate(92 0)`, "text-anchor": "end", "dominant-baseline": "central" },
        t.split(/[:,]| e /)[0]));
  });

  const buttons = new Map(names.map(w => {
    const b = el("button", { textContent: w, disabled: true });
    b.style.setProperty("--c", color[w]);
    b.onclick = () => answer(w);
    return [w, b];
  }));
  $("names").append(...buttons.values());

  const say = (title, text = "") => { $("verdict").textContent = title; $("quote").textContent = text; };
  const score = () => { $("score").textContent = `${right} su ${played}`; };
  const guessing = on => { for (const b of buttons.values()) b.disabled = !on; skip.disabled = !on; };

  function listen() {
    audio.currentTime = 0;
    audio.play().catch(() => {});   // blocked by the browser: "Ascolta" is right there
  }

  async function go() {
    const mine = ++turn;
    stopAll(); audio.pause();
    if (!left.size) left = new Set(pool.map(s => s.id));
    const ready = pool.filter(s => left.has(s.id));
    const target = pick(slices.filter(t => ready.some(s => slice(s) === t)));
    const sound = pick(ready.filter(s => slice(s) === target));
    left.delete(sound.id);
    current = null;
    spin.disabled = hear.disabled = true;
    guessing(false);
    for (const b of buttons.values()) b.className = "";
    say("Gira, gira…");

    // Phones only allow sound that starts from a tap, so unlock the player now.
    audio.muted = true;
    audio.src = `sounds/${sound.id}.mp3`;
    const unlocked = audio.play().then(() => audio.pause()).catch(() => {});

    const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 4200;
    const stopAt = -(slices.indexOf(target) + .5 + (Math.random() - .5) * .7) * step;
    const from = Number(disc.dataset.turn || 0);
    const to = from + 360 * 5 + ((stopAt - from) % 360 + 360) % 360;
    disc.dataset.turn = to;
    disc.style.transitionDuration = ms + "ms";
    disc.style.transform = `rotate(${to}deg)`;
    await Promise.all([unlocked, new Promise(r => setTimeout(r, ms))]);
    audio.muted = false;
    if (mine !== turn) return;

    current = sound;
    hear.disabled = false;
    guessing(true);
    say("Chi parla?", target);
    if (dialog.open) listen();
  }

  function answer(w) {
    if (!current) return;
    const s = current, ok = w === s.who;
    current = null;
    played++; if (ok) right++;
    guessing(false);
    buttons.get(s.who).className = "yes";
    if (w && !ok) buttons.get(w).className = "no";
    say(ok ? `Giusto! È ${s.who}.` : w ? `No, è ${s.who}.` : `È ${s.who}.`,
      [TEXTS[s.id] && `«${TEXTS[s.id]}»`, date(s.when).replaceAll(" ", "\u00a0")].filter(Boolean).join(" "));
    score();
    spin.disabled = false; spin.textContent = "Ancora"; spin.focus();
  }

  $("open-wheel").onclick = () => { stopAll(); dialog.showModal(); };
  $("close-wheel").onclick = () => dialog.close();
  dialog.onclose = () => audio.pause();
  spin.onclick = go;
  hear.onclick = listen;
  skip.onclick = () => answer(null);
  $("reset").onclick = () => { right = played = 0; score(); };
  score();
})();
