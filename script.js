const out = document.getElementById("out");
const trail = document.getElementById("trail");
const tab = document.getElementById("tab");
const quotes = [...document.getElementById("quotes").content.querySelectorAll("q")];
const stamps = [...document.querySelectorAll("#stamps img")];

const used = new Set();
const shown = new Set();
let generation = 0;
let columns = [];
let current = [];
let selected = [null, null];

quotes.forEach((quote, id) => {
  quote.id = id;
  quote.side = Number(quote.dataset.side);
  quote.groups = new Set([...quote.querySelectorAll("[data-group]")].map((w) => w.dataset.group));
});


function typeInto(column, quote, gen, ref, mark) {
  return new Promise((resolve) => {
    const q = quote.cloneNode(true);
    if (mark) q.querySelectorAll(".w").forEach((w) => { const c = mark(w.dataset.group); if (c) w.classList.add(c); });
    const parts = [...q.childNodes].map((node) => [node, node.textContent]);
    q.textContent = "";
    column.replaceChildren(q);

    const caret = document.createElement("span");
    caret.className = "caret";

    let part = 0;
    let letter = 0;

    (function tick() {
      if (gen !== generation) return resolve();
      if (part >= parts.length) {
        caret.remove();
        if (ref) { const c = document.createElement("cite"); c.className = "ref"; c.textContent = "— " + ref; column.append(c); }
        return resolve();
      }
      const [node, text] = parts[part];
      if (letter === 0) q.append(node);
      node.textContent = text.slice(0, ++letter);
      node.after(caret);
      if (letter >= text.length) {
        part++;
        letter = 0;
      }
      setTimeout(tick, 16 + Math.random() * 24);
    })();
  });
}


function updateAwait() {
  columns.forEach((col, i) => {
    col.classList.toggle("await", !!selected[1 - i] && !selected[i]);
  });
}

const pairKey = (left, right) => left.id + "-" + right.id;

function availablePairs() {
  const pairs = [];
  quotes.filter((q) => q.side === 0).forEach((left) => {
    quotes.filter((q) => q.side === 1).forEach((right) => {
      if (!used.has(pairKey(left, right))) pairs.push([left, right]);
    });
  });
  return pairs;
}

const REFS = [
  "Christoph Wulf, Unknowing and Silent Knowledge as a Challenge: Iconic, Performative, Material Perspectives",
  "Christoph Wulf, Unknowing and Silent Knowledge as a Challenge: Iconic, Performative, Material Perspectives",
  "Lev Manovich, The Language of New Media",
  "Hito Steyerl, The Wretched of the Screen",
  "Hito Steyerl, The Wretched of the Screen",
  "Hito Steyerl, “The Spam of the Earth”",
  "Andreas Bernard, “The Total Archive”",
  "Alexander Galloway, cited in Non-Knowledge and Digital Cultures",
  "David M. Berry, after Stiegler",
  "Hito Steyerl, “The Spam of the Earth”",
  "Who Can Afford to Be Critical?",
  "Who Can Afford to Be Critical?",
  "Lev Manovich, The Language of New Media",
  "Hito Steyerl, The Wretched of the Screen",
  "Silvio Lorusso, What Design Can’t Do",
  "Martina Leeker, Non-Knowledge and Digital Cultures",
  "Across & Beyond",
  "Across & Beyond",
  "Silvio Lorusso, What Design Can’t Do",
  "Silvio Lorusso, What Design Can’t Do"
];

const FIELDS = {
  imagem: ["image", "see", "filter", "represent"],
  digital: ["digital", "tool", "technology", "data", "system"],
  poder: ["power", "politic", "rule", "economy", "autonom", "system", "practice"],
  trabalho: ["work", "tool", "economy", "practice"],
  media: ["media", "interface", "data", "digital", "technology", "represent"],
  mundo: ["world", "condition", "people", "see"]
};
const fieldsOf = (g) => Object.keys(FIELDS).filter((f) => FIELDS[f].includes(g));
const quoteFields = (quote) => new Set([...quote.groups].flatMap(fieldsOf));
const covers = (quote, g) => {
  if (!g) return 0;
  if (quote.groups.has(g)) return 2;
  const fs = fieldsOf(g);
  return [...quote.groups].some((x) => fieldsOf(x).some((f) => fs.includes(f))) ? 1 : 0;
};
const qScore = (quote, a, b) => {
  const x = covers(quote, a), y = covers(quote, b);
  return x + y + (x && y ? 2 : 0);
};
const shareField = (l, r) => {
  const a = quoteFields(l);
  return [...quoteFields(r)].some((f) => a.has(f)) ? 1 : 0;
};

function choosePair(groupLeft, groupRight) {
  let pairs = availablePairs();

  if (!pairs.length) {
    const keep = current.length ? pairKey(quotes[current[0]], quotes[current[1]]) : null;
    used.clear();
    if (keep) used.add(keep);
    pairs = availablePairs();
  }

  const fresh = pairs.filter(([left, right]) =>
    !current.length || (left.id !== current[0] && right.id !== current[1]));
  if (fresh.length) pairs = fresh;

  const score = ([left, right]) =>
    qScore(left, groupLeft, groupRight) + qScore(right, groupLeft, groupRight) + shareField(left, right);
  const novelty = ([left, right]) =>
    (shown.has(left.id) ? 0 : 1) + (shown.has(right.id) ? 0 : 1);

  const bestScore = Math.max(...pairs.map(score));
  let best = pairs.filter((pair) => score(pair) === bestScore);
  const bestNovelty = Math.max(...best.map(novelty));
  best = best.filter((pair) => novelty(pair) === bestNovelty);

  return best[Math.floor(Math.random() * best.length)];
}

async function generate(groupLeft, groupRight, fixed) {
  const gen = ++generation;
  nextImage();
  out.classList.add("typing");
  selected = [null, null];
  updateAwait();
  syncFill();
  fill.replaceChildren();

  const [left, right] = fixed
    ? [quotes[fixed[0]], quotes[fixed[1]]]
    : choosePair(groupLeft, groupRight);

  used.add(pairKey(left, right));
  shown.add(left.id);
  shown.add(right.id);
  current = [left.id, right.id];

  const row = document.createElement("section");
  row.className = "row cur";
  row.innerHTML = '<div class="col"></div><div class="col"></div>';
  out.querySelectorAll(".row.cur").forEach((old) => old.classList.remove("cur"));
  out.prepend(row);
  columns = [...row.querySelectorAll(".col")];
  scrollTo({ top: 0, behavior: "smooth" });

  const FA = new Set([...fieldsOf(groupLeft), ...fieldsOf(groupRight)]);
  const mark = groupLeft && groupRight
    ? (g) => (g === groupLeft || g === groupRight ? "key" : fieldsOf(g).some((f) => FA.has(f)) ? "rel" : "")
    : null;
  await Promise.all([
    typeInto(columns[0], left, gen, REFS[quotes.indexOf(left)], mark),
    typeInto(columns[1], right, gen, REFS[quotes.indexOf(right)], mark)
  ]);
  if (gen === generation) out.classList.remove("typing");
}


out.addEventListener("click", (event) => {
  const word = event.target.closest(".w");
  if (!word || out.classList.contains("typing")) return;

  const side = columns[0].contains(word) ? 0 : 1;
  const wasSelected = word.classList.contains("sel");

  columns[side].querySelectorAll(".sel").forEach((w) => w.classList.remove("sel"));
  selected[side] = null;
  if (!wasSelected) {
    word.classList.add("sel");
    selected[side] = word.dataset.group;
  }

  columns[side].classList.toggle("picked", !!selected[side]);
  updateAwait();
  syncFill();

  if (selected[0] && selected[1]) generate(selected[0], selected[1]);
});

tab.onclick = () => {
  document.body.classList.toggle("about");
  scrollTo(0, 0);
};

document.addEventListener("click", function first(event) {
  if (event.target.closest("#tab")) return;
  document.removeEventListener("click", first);
  document.body.classList.add("started");
  generate(null, null, [0, 10]);
});


let image = Math.floor(Math.random() * stamps.length);
let px = null;
let py = null;

function nextImage() {
  let next;
  do {
    next = Math.floor(Math.random() * stamps.length);
  } while (stamps.length > 1 && next === image);
  image = next;
}

function stamp(x, y) {
  const img = stamps[image].cloneNode();
  img.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  trail.append(img);

  setTimeout(() => img.remove(), 450);
  while (trail.childElementCount > 40) trail.firstChild.remove();
}

addEventListener("pointermove", (event) => {
  mx = event.clientX;
  my = event.clientY;
  if (document.body.classList.contains("started") || selected[0] || selected[1]) { px = null; return; }
  const x = event.clientX;
  const y = event.clientY;

  if (px === null) {
    px = x;
    py = y;
    return stamp(x, y);
  }

  const distance = Math.hypot(x - px, y - py);
  if (distance < 28) return;

  const steps = Math.min(Math.floor(distance / 28), 10);
  for (let i = 1; i <= steps; i++) {
    stamp(px + ((x - px) * i) / steps, py + ((y - py) * i) / steps);
  }
  px = x;
  py = y;
});

const fill = document.getElementById("fill");
const DRIFT_SPEED = 45; // px per second (was 100)
let drifting = false;
let driftId = 0;
let mx = null;
let my = null;
let fx = 0;
let fy = 0;
let angle = 0;
let carried = 0;
let last = 0;

// --- evitar os botões (palavras clicáveis + separador) ---
let blocks = [];
let blocksAt = 0;
const LOOK = 30; // distância à frente para antecipar obstáculos

function refreshBlocks() {
  const size = Math.min(innerWidth * 0.17, 250);
  const pad = Math.max(40, Math.min(70, size * 0.28));
  blocks = [...document.querySelectorAll(".row.cur .w"), tab].filter(Boolean).map((el) => {
    const r = el.getBoundingClientRect();
    return { l: r.left - pad, t: r.top - pad, r: r.right + pad, b: r.bottom + pad };
  });
}

const blocked = (x, y) => blocks.some((b) => x > b.l && x < b.r && y > b.t && y < b.b);
const inView = (x, y) => x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight;

function randomFreePoint() {
  for (let i = 0; i < 80; i++) {
    const x = Math.random() * innerWidth;
    const y = Math.random() * innerHeight;
    if (!blocked(x, y)) return [x, y];
  }
  return [Math.random() * innerWidth, Math.random() * innerHeight];
}

addEventListener("scroll", refreshBlocks, { passive: true });
addEventListener("resize", refreshBlocks);

function fillStamp(x, y) {
  const img = stamps[image].cloneNode();
  img.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  fill.append(img);
  while (fill.childElementCount > 400) fill.firstChild.remove();
}

function drift(now, id) {
  if (!drifting || id !== driftId) return;
  const dt = Math.min(now - last, 60) / 1000;
  last = now;

  angle += (Math.random() - 0.5) * 0.12;
  let dx = Math.cos(angle) * DRIFT_SPEED * dt;
  let dy = Math.sin(angle) * DRIFT_SPEED * dt;
  if (fx + dx < 0 || fx + dx > innerWidth) { angle = Math.PI - angle; dx = -dx; }
  if (fy + dy < 0 || fy + dy > innerHeight) { angle = -angle; dy = -dy; }

  if (now - blocksAt > 150) { refreshBlocks(); blocksAt = now; }
  const free = (a) => {
    const tx = fx + Math.cos(a) * LOOK;
    const ty = fy + Math.sin(a) * LOOK;
    return inView(tx, ty) && !blocked(tx, ty);
  };
  if (blocked(fx, fy) || !free(angle)) {
    let found = null;
    for (let k = 1; k <= 12 && found === null; k++) {
      for (const sign of [1, -1]) {
        const a = angle + sign * k * 0.5;
        if (free(a)) { found = a; break; }
      }
    }
    if (found === null) {
      // encurralada: recomeça noutro ponto livre do ecrã
      [fx, fy] = randomFreePoint();
      angle = Math.random() * Math.PI * 2;
      carried = 0;
      fillStamp(fx, fy);
      return requestAnimationFrame((t) => drift(t, id));
    }
    angle = found;
    dx = Math.cos(angle) * DRIFT_SPEED * dt;
    dy = Math.sin(angle) * DRIFT_SPEED * dt;
  }

  fx += dx;
  fy += dy;

  carried += Math.hypot(dx, dy);
  while (carried >= 28) {
    carried -= 28;
    fillStamp(fx, fy);
  }
  requestAnimationFrame((t) => drift(t, id));
}

function syncFill() {
  const on = selected[0] || selected[1];
  if (on && !drifting) {
    nextImage();
    drifting = true;
    const id = ++driftId;
    trail.replaceChildren();
    refreshBlocks();
    blocksAt = performance.now();
    [fx, fy] = randomFreePoint();
    angle = Math.random() * Math.PI * 2;
    carried = 0;
    last = performance.now();
    fillStamp(fx, fy);
    requestAnimationFrame((t) => drift(t, id));
  }
  if (!on) {
    drifting = false;
    fill.replaceChildren();
    px = null;
  }
}
