import { makeClassifier } from "./spam.js";

const $ = (id) => document.getElementById(id);
const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
const load = (file) => fetch(file).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${file}: ${r.status}`))));

// Flood map slider
const split = $("split");
const slide = () => $("map").style.setProperty("--at", `${split.value}%`);
split.addEventListener("input", slide);
slide();

// Model and hand-drawn maps, share of each area under flood water
const shares = { matara: [7.8, 16.8], ranna: [4.9, 16.7], ridiyagama: [8.6, 21.2], wadiyegoda: [5.3, 6.8] };
let wanted = "matara";
$("areas").addEventListener("click", async ({ target }) => {
  const area = target.dataset.area;
  if (!area) return;
  wanted = area;
  for (const b of $("areas").children) b.setAttribute("aria-pressed", String(b === target));
  // Load all three first, so water from one place never shows on the map of another.
  const file = (k) => `assets/${area}-${k}.${k === "radar" ? "webp" : "png"}`;
  await Promise.allSettled(["radar", "model", "people"].map((k) => Object.assign(new Image(), { src: file(k) }).decode()));
  if (wanted !== area) return;
  for (const img of $("trio").querySelectorAll("img")) img.src = file(img.dataset.k);
  $("share-model").textContent = `Flood water on ${shares[area][0]}% of the area`;
  $("share-people").textContent = `Flood water on ${shares[area][1]}% of the area`;
});

// Spam filter
let classify;
function judge() {
  if (!classify) return;
  const text = $("message").value;
  for (const b of $("examples").children) b.setAttribute("aria-pressed", String(b.dataset.text === text));
  const { spam, chance, parts } = classify(text);
  const why = $("why");
  if (!parts.length) {
    $("answer").textContent = text.trim() ? "Not sure" : "Waiting";
    $("chance").textContent = "";
    $("meter").style.width = "0";
    why.textContent = text.trim() ? "The model doesn't know any of these words." : "Type a message to check it.";
    return;
  }
  const score = Math.round(chance * 100);
  $("answer").textContent = spam ? "Spam" : "Not spam";
  $("chance").textContent = `Spam score ${score} of 100`;
  $("meter").style.width = `${score}%`;
  const side = (spam ? parts : [...parts].reverse()).filter((p) => (spam ? p.push > 0 : p.push < 0)).slice(0, 4);
  why.replaceChildren(side.length ? `Words that point to ${spam ? "spam" : "a normal message"}: ` : "No single word stands out.");
  side.forEach((p, i) => why.append(i ? ", " : "", make("b", p.word)));
}
$("message").addEventListener("input", judge);
$("examples").addEventListener("click", ({ target }) => {
  if (!target.dataset.text) return;
  $("message").value = target.dataset.text;
  judge();
});
load("assets/spam-model.json").then((model) => { classify = makeClassifier(model); judge(); }).catch((error) => {
  console.error(error);
  $("why").textContent = "The model could not be loaded. Reload the page to try again.";
});

// Movie search
const movie = $("movie");
const list = $("titles");
let movies;
let shown = [];
let active = -1;
const ready = load("assets/movies.json").then((data) => {
  data.search = data.titles.map((t) => t.toLowerCase());
  movies = data;
});
ready.catch((error) => {
  console.error(error);
  $("matches").replaceChildren(make("p", "The movie list could not be loaded. Reload the page to try again."));
});

function close() {
  list.hidden = true;
  active = -1;
  movie.setAttribute("aria-expanded", "false");
  movie.removeAttribute("aria-activedescendant");
}
function choose(i) {
  movie.value = movies.titles[i];
  close();
  $("matches").replaceChildren(...[0, 1, 2, 3, 4].map((k) => {
    const row = make("div", "");
    const fill = document.createElement("i");
    const score = movies.score[5 * i + k];
    row.className = "bar";
    fill.style.width = `${score}%`;
    row.append(make("span", movies.titles[movies.near[5 * i + k]]), fill, make("b", score));
    return row;
  }));
}
function find(text) {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const rank = (t) => (t === q ? 0 : t.startsWith(q) ? 1 : t.includes(` ${q}`) ? 2 : 3);
  return movies.search
    .map((t, i) => [t, i])
    .filter(([t], i, all) => t.includes(q) && movies.search.indexOf(t) === i)
    .sort(([a], [b]) => rank(a) - rank(b) || a.length - b.length)
    .slice(0, 6)
    .map(([, i]) => i);
}
function mark(next) {
  active = next;
  [...list.children].forEach((li, k) => li.setAttribute("aria-selected", String(k === active)));
  if (active >= 0) movie.setAttribute("aria-activedescendant", `title-${active}`);
}
movie.addEventListener("input", () => {
  if (!movies) return;
  shown = find(movie.value);
  if (!movie.value.trim()) return close();
  list.replaceChildren(...shown.map((i, k) => {
    const li = make("li", movies.titles[i]);
    li.id = `title-${k}`;
    li.setAttribute("role", "option");
    return li;
  }));
  if (!shown.length) list.append(make("li", "No movie with that name"));
  list.hidden = false;
  movie.setAttribute("aria-expanded", "true");
  mark(shown.length ? 0 : -1);
});
movie.addEventListener("keydown", (event) => {
  if (list.hidden) return;
  if (event.key === "Escape") close();
  else if (event.key === "Enter" && active >= 0) choose(shown[active]);
  else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (shown.length) mark((active + (event.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
  }
});
movie.addEventListener("focus", () => movie.select());
movie.addEventListener("blur", close);
list.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  const k = [...list.children].indexOf(event.target);
  if (shown[k] !== undefined) choose(shown[k]);
});
$("picks").addEventListener("click", ({ target }) => {
  if (target.matches("button")) ready.then(() => choose(movies.titles.indexOf(target.textContent)), () => {});
});
