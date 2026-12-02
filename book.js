export const starterThemes = ["동물", "색", "수사", "접속사", "음식", "여행"];
export const reviewGroupName = "다시 볼 단어";
export const reservedThemes = ["미분류", reviewGroupName];
export const han = /\p{Script=Han}/u;
export const defaultAppearance = { studyColor: "#FFFFFF", night: false };
const storageKey = "index-card-wordbook-v1";
export const writeError = "저장할 수 없습니다. 기존 단어장은 유지됩니다. 다른 탭에서 단어장을 수정했다면 새로고침해 주세요.";

function field(value, max, required = true, normalize = true, message = "invalid field") {
  if (typeof value !== "string") throw new Error(message);
  const clean = (normalize ? value.normalize("NFKC") : value).trim();
  if ((required && !clean) || clean.length > max) throw new Error(message);
  return clean;
}

function cardFields(item) {
  const word = field(item.word, 40, true, true, "단어를 1~40자의 텍스트로 입력합니다.");
  return {
    word,
    reading: field(item.reading, 100, han.test(word), true,
      "읽기를 100자 이하의 텍스트로 입력합니다. 한자가 있는 단어에는 읽기가 필요합니다."),
    meaning: field(item.meaning, 160, true, false, "뜻을 1~160자의 텍스트로 입력합니다."),
    theme: field(item.theme, 24, false, true, "그룹을 24자 이하의 텍스트로 입력하거나 빈 칸으로 둡니다.")
  };
}

const cardKey = ({ word, reading, meaning, theme }) => JSON.stringify([word, reading, meaning, theme]);

export function foldKana(text) {
  return text.replace(/[ァ-ヶ]/g, kana => String.fromCharCode(kana.charCodeAt(0) - 96));
}

function lookupText(text) {
  return foldKana(text.normalize("NFKC").trim().toLowerCase()).replace(/\s+/g, " ");
}

function glossKey(text) {
  return /^[가-힣 ]+$/.test(text) ? text.replaceAll(" ", "") : text;
}

export function dictionaryWordKey({ word, reading, meaning }) {
  return JSON.stringify([word.normalize("NFKC").trim(), lookupText(reading || word), lookupText(meaning)]);
}

export function indexDictionary(rows) {
  const seen = new Map();
  const index = [];
  for (const row of rows) {
    const [rawWord, rawReading, rawMeaning, note] = row;
    const key = dictionaryWordKey({ word: rawWord, reading: rawReading, meaning: rawMeaning });
    const existing = seen.get(key);
    if (existing) {
      if (note && !existing.row[3]) existing.row = [...existing.row.slice(0, 3), note];
      continue;
    }
    const [word, reading, meaning] = [rawWord, rawReading, rawMeaning].map(lookupText);
    const glosses = meaning.split(/\s*[,;:、·/]\s*/).map(glossKey);
    const entry = { row, word, reading, meaning, glosses };
    seen.set(key, entry);
    index.push(entry);
  }
  return index;
}

export function searchDictionary(index, text, limit, { exactJapanese = false } = {}) {
  const query = lookupText(text);
  if (!query) return [];
  const gloss = glossKey(query);
  const ranked = [[], [], [], [], []];
  for (const { row, word, reading, meaning, glosses } of index) {
    if (word === query) ranked[0].push(row);
    else if (reading === query) ranked[1].push(row);
    else if (exactJapanese) continue;
    else if (meaning === query || glosses.includes(gloss)) ranked[2].push(row);
    else if (word.startsWith(query) || reading.startsWith(query)) ranked[3].push(row);
    else if (word.includes(query) || reading.includes(query) || meaning.includes(query)) ranked[4].push(row);
  }
  return ranked.flat().slice(0, limit);
}

export function validateBook(value) {
  if (!Array.isArray(value?.cards) || !Array.isArray(value.themes) || typeof value.readings !== "boolean") {
    throw new Error("invalid book");
  }
  const themes = new Set(value.themes.map(name => field(name, 24)));
  const ids = new Set();
  const cards = value.cards.map(item => {
    const { id } = item;
    const { word, reading, meaning, theme } = cardFields(item);
    // Older books and backups could refer to a starter group without listing it.
    if (theme && value.explicitThemes !== true && starterThemes.includes(theme)) themes.add(theme);
    if (!Number.isSafeInteger(id) || id <= 0 || ids.has(id) || (theme && !themes.has(theme))) {
      throw new Error("invalid card");
    }
    ids.add(id);
    const card = { id, word, reading, meaning, theme };
    if (item.mastered === true) card.mastered = true;
    if (item.review !== undefined) {
      if (!Array.isArray(item.review) || item.review.length !== 2) throw new Error("invalid review");
      const [misses, recovery] = item.review;
      if (!Number.isSafeInteger(misses) || misses < 1 || !Number.isInteger(recovery) ||
          recovery < 0 || recovery > 4 || (misses < 3 && recovery !== 0) ||
          (recovery > 0 && !card.mastered)) {
        throw new Error("invalid review");
      }
      card.review = [misses, recovery];
    }
    return card;
  });
  const book = { cards, themes: [...themes], readings: value.readings };
  if (value.appearance !== undefined) {
    const { studyColor, night, reverseCards, shuffleCards } = value.appearance ?? {};
    if (typeof studyColor !== "string" || !/^#[0-9a-f]{6}$/i.test(studyColor) || typeof night !== "boolean") {
      throw new Error("invalid appearance");
    }
    book.appearance = { studyColor: studyColor.toUpperCase(), night };
    if (reverseCards === true) book.appearance.reverseCards = true;
    if (shuffleCards === true) book.appearance.shuffleCards = true;
  }
  return book;
}

export function markReview(card, action) {
  const [misses, recovery] = card.review ?? [0, 0];
  if (action === "repeat") {
    return { ...card, review: [Math.min(misses + 1, Number.MAX_SAFE_INTEGER), 0] };
  }
  if (misses < 3) return card.mastered ? card : { ...card, mastered: true };
  const next = { ...card, mastered: true };
  if (recovery === 4) delete next.review;
  else next.review = [misses, recovery + 1];
  return next;
}

export function reviewColor(card) {
  const [misses, recovery] = card.review ?? [0, 0];
  if (misses >= 5 && recovery < 3) return "red";
  return misses >= 3 ? "yellow" : "";
}

export function openBook(storage) {
  let raw = storage.getItem(storageKey);
  const value = raw === null
    ? { cards: [], themes: [], readings: true }
    : validateBook(JSON.parse(raw));
  let appearance = value.appearance;
  return {
    value,
    save(next) {
      if (storage.getItem(storageKey) !== raw) throw new Error("book changed");
      const validated = validateBook({ ...next, appearance: next.appearance ?? appearance, explicitThemes: true });
      const serialized = JSON.stringify(validated);
      storage.setItem(storageKey, serialized);
      raw = serialized;
      appearance = validated.appearance;
    },
    reset() {
      if (storage.getItem(storageKey) !== raw) throw new Error("book changed");
      storage.removeItem(storageKey);
      raw = null;
      appearance = undefined;
    }
  };
}

export function encodeBackup(book) {
  const { cards, themes, readings } = book;
  return JSON.stringify({ format: "ja-ko-wordbook", version: 1, cards, themes, readings, explicitThemes: true }, null, 2);
}

export function mergeBackup(current, text) {
  const data = JSON.parse(text);
  if (data?.format !== "ja-ko-wordbook" || data.version !== 1) throw new Error("invalid version");
  const incoming = validateBook(data);
  return mergeCards(current, incoming, true);
}

function mergeCards(current, incoming, restoreMastery = false) {
  const cards = [...current.cards];
  const seen = new Map();
  cards.forEach((card, index) => {
    const signature = cardKey(card);
    if (!seen.has(signature)) seen.set(signature, index);
  });
  const ids = new Set(cards.map(card => card.id));
  let id = 1;
  for (const card of incoming.cards) {
    const signature = cardKey(card);
    const existing = seen.get(signature);
    if (existing !== undefined) {
      if (restoreMastery && card.mastered && !cards[existing].mastered) {
        cards[existing] = { ...cards[existing], mastered: true };
      }
      continue;
    }
    while (ids.has(id)) id++;
    seen.set(signature, cards.length);
    cards.push({ ...card, id });
    ids.add(id);
  }
  return { ...current, cards, themes: [...new Set([...current.themes, ...incoming.themes])] };
}

export function planWordImport(current, rows) {
  const seen = new Set(current.cards.map(cardKey));
  const entries = [];
  const accepted = [];
  const themes = new Set();
  for (const { number, values } of rows) {
    const [word, reading, meaning, theme] = values;
    let card;
    let issue;
    try {
      card = cardFields({ word, reading, meaning, theme });
      if (reservedThemes.includes(card.theme)) issue = "그룹에 예약된 이름을 사용할 수 없습니다. 미분류는 빈 칸으로 둡니다.";
    } catch (error) {
      issue = error.message;
    }
    if (issue) {
      entries.push({ number, status: "skipped", issue });
      continue;
    }
    const signature = cardKey(card);
    if (seen.has(signature)) {
      entries.push({ number, status: "duplicate", card });
      continue;
    }
    seen.add(signature);
    accepted.push(card);
    if (card.theme) themes.add(card.theme);
    entries.push({ number, status: "new", card });
  }
  return { entries, next: mergeCards(current, { cards: accepted, themes }) };
}
