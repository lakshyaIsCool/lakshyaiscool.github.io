// Runs the Naive Bayes model from github.com/lakshyaIsCool/spam-detection in the browser.
// The steps match app.py: split into words, drop stop words, stem, weigh with TF-IDF, score.

const vowels = "aeiou";
const isCons = (w, i) => !vowels.includes(w[i]) && (w[i] !== "y" || i === 0 || !isCons(w, i - 1));
const shape = (w) => [...w].map((_, i) => (isCons(w, i) ? "c" : "v")).join("");
const measure = (w) => (shape(w).match(/vc/g) || []).length;
const positive = (w) => measure(w) > 0;
const hasVowel = (w) => shape(w).includes("v");
const doubled = (w) => w.length > 1 && w.at(-1) === w.at(-2) && isCons(w, w.length - 1);
const cvc = (w) => {
  const s = shape(w);
  return (w.length > 2 && s.endsWith("cvc") && !"wxy".includes(w.at(-1))) || (w.length === 2 && s === "vc");
};

const irregular = {
  sky: "sky", skies: "sky", dying: "die", lying: "lie", tying: "tie", news: "news", innings: "inning", inning: "inning",
  outings: "outing", outing: "outing", cannings: "canning", canning: "canning", howe: "howe", proceed: "proceed",
  exceed: "exceed", succeed: "succeed",
};

// The first rule whose ending matches decides, even when its condition fails.
function apply(word, rules) {
  for (const [ending, replacement, test] of rules) {
    if (word.endsWith(ending)) {
      const stem = word.slice(0, word.length - ending.length);
      return !test || test(stem) ? stem + replacement : word;
    }
  }
  return word;
}

function step1b(w) {
  if (w.endsWith("ied")) return w.slice(0, -3) + (w.length === 4 ? "ie" : "i");
  if (w.endsWith("eed")) return positive(w.slice(0, -3)) ? w.slice(0, -1) : w;
  const ending = ["ed", "ing"].find((e) => w.endsWith(e) && hasVowel(w.slice(0, -e.length)));
  if (!ending) return w;
  const s = w.slice(0, -ending.length);
  if (/(at|bl|iz)$/.test(s)) return s + "e";
  if (doubled(s)) return "lsz".includes(s.at(-1)) ? s : s.slice(0, -1);
  return measure(s) === 1 && cvc(s) ? s + "e" : s;
}

function step2(w) {
  if (w.endsWith("alli") && positive(w.slice(0, -4))) return step2(w.slice(0, -2));
  const pairs = [
    ["ational", "ate"], ["tional", "tion"], ["enci", "ence"], ["anci", "ance"], ["izer", "ize"], ["bli", "ble"],
    ["alli", "al"], ["entli", "ent"], ["eli", "e"], ["ousli", "ous"], ["ization", "ize"], ["ation", "ate"],
    ["ator", "ate"], ["alism", "al"], ["iveness", "ive"], ["fulness", "ful"], ["ousness", "ous"], ["aliti", "al"],
    ["iviti", "ive"], ["biliti", "ble"], ["fulli", "ful"],
  ].map(([a, b]) => [a, b, positive]);
  return apply(w, [...pairs, ["logi", "log", () => positive(w.slice(0, -3))]]);
}

const step3 = [
  ["icate", "ic"], ["ative", ""], ["alize", "al"], ["iciti", "ic"], ["ical", "ic"], ["ful", ""], ["ness", ""],
].map(([a, b]) => [a, b, positive]);

const long = (s) => measure(s) > 1;
const step4 = [
  "al", "ance", "ence", "er", "ic", "able", "ible", "ant", "ement", "ment", "ent", "ion", "ou", "ism", "ate", "iti",
  "ous", "ive", "ize",
].map((e) => [e, "", e === "ion" ? (s) => long(s) && /[st]$/.test(s) : long]);

export function stem(word) {
  if (Object.hasOwn(irregular, word)) return irregular[word];
  if (word.length <= 2) return word;
  let w = word.endsWith("ies") && word.length === 4
    ? word.slice(0, -1)
    : apply(word, [["sses", "ss"], ["ies", "i"], ["ss", "ss"], ["s", ""]]);
  w = step1b(w);
  w = apply(w, [["y", "i", (s) => s.length > 1 && isCons(s, s.length - 1)]]);
  w = apply(apply(step2(w), step3), step4);
  if (w.endsWith("e")) {
    const s = w.slice(0, -1);
    if (measure(s) > 1 || (measure(s) === 1 && !cvc(s))) w = s;
  }
  return w.endsWith("ll") && long(w.slice(0, -1)) ? w.slice(0, -1) : w;
}

// The parts of NLTK's word_tokenize that matter when only letters and digits are kept.
export function words(text, short = new Set()) {
  return text
    .toLowerCase()
    .replace(/(\S*[^\s.])\.(?=[\])}>"'»”’]*(\s|$))/gu, (all, before) =>
      short.has(before.replace(/^[^\p{L}\p{N}]+/u, "")) ? all : before + " . ")
    .replace(/[«“‘„»”’`"]/gu, " $& ")
    .replace(/(^|[\s([{<])'/g, "$1 ' ")
    .replace(/([:,])(?=[^\d]|$)/g, " $1 ")
    .replace(/\.{2,}|--|[;@#$%&?!*\][(){}<>]/g, " $& ")
    .replace(/([^' ])('ll|'re|'ve|n't)(?= |$)/g, "$1 $2 ")
    .replace(/([^' ])('s|'m|'d|')(?= |$)/g, "$1 $2 ")
    .replace(/\b(can)(not)\b|\b(gim|lem)(me)\b|\b(gon|wan)(na)\b|\b(got)(ta)\b/g, (all) => all.slice(0, 3) + " " + all.slice(3))
    .split(/\s+/)
    .filter((w) => /^[\p{L}\p{N}]+$/u.test(w));
}

export function makeClassifier(model) {
  const stop = new Set(model.stop);
  const short = new Set(model.short);
  return (text) => {
    const found = new Map();
    for (const word of words(text, short)) {
      const key = stem(word);
      if (stop.has(word) || key.length < 2 || !Object.hasOwn(model.words, key)) continue;
      const seen = found.get(key) || { word, count: 0 };
      seen.count += 1;
      found.set(key, seen);
    }
    const parts = [...found].map(([key, { word, count }]) => {
      const [idf, lean] = model.words[key];
      return { word, weight: count * idf, lean };
    });
    const length = Math.hypot(...parts.map((p) => p.weight)) || 1;
    for (const p of parts) p.push = (p.weight / length) * p.lean;
    const score = parts.reduce((sum, p) => sum + p.push, model.prior);
    return { spam: score > 0, chance: 1 / (1 + Math.exp(-score)), parts: parts.sort((a, b) => b.push - a.push) };
  };
}
