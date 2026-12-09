const STOPWORDS = new Set(["a","an","the","is","was","were","and","or","of","to","in","on","at","for","with","my","i","it","this","that"]);
const COLORS = ["black","white","red","blue","green","yellow","silver","gold","brown","pink","purple","orange","gray","grey"];
const CATEGORY_KEYWORDS = {
  documents: ["id","passport","license","card","certificate","papers","document"],
  electronics: ["phone","mobile","laptop","charger","earbuds","headphones","tablet","camera","watch","cable","airpods"],
  bags: ["bag","backpack","purse","wallet","handbag","rucksack"],
  keys: ["keys","key","keychain"],
  clothing: ["jacket","shirt","hoodie","shoes","hat","glasses","sunglasses"],
  books: ["book","textbook","notebook","folder","notes"],
  accessories: ["umbrella","bottle","jewelry","necklace","bracelet","earrings"]
};
const OBJECT_KEYWORDS = ["phone","mobile","laptop","wallet","purse","backpack","bag","keys","keychain","charger","earbuds","headphones","glasses","watch","umbrella","bottle","passport","id","card","book","jacket","hoodie","shoes"];
const SYNONYMS = {
  phone: ["mobile","cellphone","smartphone","iphone"],
  mobile: ["phone","cellphone","smartphone"],
  wallet: ["purse","cardholder"],
  purse: ["wallet","handbag","bag"],
  laptop: ["notebook","macbook","chromebook"],
  earbuds: ["airpods","earphones","headphones"],
  headphones: ["earbuds","headset","airpods"],
  keys: ["keychain","key"],
  key: ["keys","keychain"],
  id: ["identification","card"],
  charger: ["cable","adapter"],
  bag: ["backpack","handbag","purse"],
  backpack: ["bag","rucksack"],
  glasses: ["spectacles","eyeglasses"],
  watch: ["smartwatch"],
  book: ["textbook","notebook"]
};
function normalizeText(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function tokenize(value) {
  return normalizeText(value).split(" ").filter((t) => t && !STOPWORDS.has(t) && t.length > 1);
}
function unique(arr) { return [...new Set(arr)]; }
function jaccard(aTokens, bTokens) {
  if (!aTokens.length || !bTokens.length) return 0;
  const a = new Set(aTokens);
  const b = new Set(bTokens);
  let inter = 0;
  a.forEach((t) => { if (b.has(t)) inter++; });
  const union = new Set([...a, ...b]).size;
  return union ? inter / union : 0;
}
export function getTitle(item) { return item?.title || item?.name || ""; }
export function getDescription(item) { return item?.description || item?.desc || ""; }
export function getCategory(item) { return item?.category || ""; }
export function getLocation(item) { return item?.locationFound || item?.location || item?.place || ""; }
export function getDateValue(item) { return item?.dateFound || item?.dateLost || item?.date || item?.createdAt || item?.created_at || ""; }
export function getKind(item) {
  const raw = normalizeText(item?.type || item?.kind || item?.status || "");
  if (raw.includes("lost")) return "lost";
  if (raw.includes("found")) return "found";
  return "";
}
export function extractTags(item) {
  const text = normalizeText(getTitle(item) + " " + getDescription(item) + " " + getCategory(item));
  const words = new Set(text.split(" "));
  const tags = [];
  COLORS.forEach((c) => { if (words.has(c)) tags.push(c); });
  OBJECT_KEYWORDS.forEach((k) => { if (words.has(k)) tags.push(k); });
  Object.entries(CATEGORY_KEYWORDS).forEach(([cat, keys]) => {
    if (keys.some((k) => words.has(k))) tags.push(cat);
  });
  return unique(tags);
}
export function suggestCategory(item) {
  const text = normalizeText(getTitle(item) + " " + getDescription(item));
  const words = new Set(text.split(" "));
  for (const [cat, keys] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keys.some((k) => words.has(k))) return cat;
  }
  return getCategory(item) || "other";
}
export function expandQuery(query) {
  const tokens = tokenize(query);
  const expanded = new Set(tokens);
  tokens.forEach((t) => { (SYNONYMS[t] || []).forEach((s) => expanded.add(s)); });
  return [...expanded];
}
export function matchesSearch(item, query) {
  if (!String(query || "").trim()) return true;
  const haystack = normalizeText(getTitle(item) + " " + getDescription(item) + " " + getCategory(item) + " " + getLocation(item) + " " + extractTags(item).join(" "));
  const hayWords = new Set(haystack.split(" "));
  const tokens = tokenize(query);
  if (!tokens.length) return true;
  return tokens.every((token) => {
    const variants = [token, ...(SYNONYMS[token] || [])];
    return variants.some((v) => hayWords.has(v));
  });
}
export function scoreMatch(a, b) {
  if (!a || !b) return 0;
  const kindA = getKind(a);
  const kindB = getKind(b);
  if (kindA && kindB && kindA === kindB) return 0;
  const titleA = tokenize(getTitle(a) || getDescription(a));
  const titleB = tokenize(getTitle(b) || getDescription(b));
  const titleScore = jaccard(titleA, titleB) * 30;
  const tagsA = extractTags(a);
  const tagsB = extractTags(b);
  let tagScore = 0;
  if (tagsA.length && tagsB.length) {
    const setB = new Set(tagsB);
    const inter = tagsA.filter((t) => setB.has(t)).length;
    tagScore = (inter / Math.min(tagsA.length, tagsB.length)) * 10;
  }
  const catA = normalizeText(getCategory(a) || suggestCategory(a));
  const catB = normalizeText(getCategory(b) || suggestCategory(b));
  const categoryScore = catA && catB && catA === catB ? 20 : 0;
  const locA = tokenize(getLocation(a));
  const locB = tokenize(getLocation(b));
  const locationScore = !locA.length || !locB.length ? 10 : jaccard(locA, locB) * 20;
  const dateA = new Date(getDateValue(a));
  const dateB = new Date(getDateValue(b));
  let dateScore = 10;
  if (!isNaN(dateA) && !isNaN(dateB)) {
    const diffDays = Math.abs(dateA - dateB) / 86400000;
    dateScore = diffDays <= 1 ? 20 : diffDays <= 3 ? 16 : diffDays <= 7 ? 12 : diffDays <= 14 ? 8 : diffDays <= 30 ? 4 : 0;
  }
  const total = Math.round(titleScore + tagScore + categoryScore + locationScore + dateScore);
  return Math.max(0, Math.min(100, total));
}
export function findMatches(item, items, threshold = 70) {
  if (!item || !Array.isArray(items)) return [];
  return items
    .filter((other) => !(item.id && other.id && String(item.id) === String(other.id)))
    .map((other) => ({ item: other, score: scoreMatch(item, other) }))
    .filter((m) => m.score >= threshold)
    .sort((x, y) => y.score - x.score);
}
export function matchLabel(score) {
  if (score >= 85) return "Strong match";
  if (score >= 70) return "Likely match";
  if (score >= 50) return "Possible match";
  return "Low match";
}
