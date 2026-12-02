import { openBook, han, writeError, encodeBackup, mergeBackup, markReview, reviewColor,
  reviewGroupName, reservedThemes, planWordImport, defaultAppearance,
  dictionaryWordKey, indexDictionary, searchDictionary } from "./book.js";
import { starterPacks } from "./starter-packs.js";
const sampleDictionary = [
  "犬|いぬ|개", "猫|ねこ|고양이", "鳥|とり|새", "兎|うさぎ|토끼", "馬|うま|말", "牛|うし|소",
  "狐|きつね|여우", "鹿|しか|사슴", "熊|くま|곰", "猿|さる|원숭이", "亀|かめ|거북", "魚|さかな|물고기",
  "赤|あか|빨강", "青|あお|파랑", "白|しろ|하양", "黒|くろ|검정", "黄色|きいろ|노랑",
  "緑|みどり|초록", "紫|むらさき|보라", "茶色|ちゃいろ|갈색", "灰色|はいいろ|회색",
  "一|いち|하나", "二|に|둘", "三|さん|셋", "四|よん|넷", "四|し|넷", "五|ご|다섯",
  "六|ろく|여섯", "七|なな|일곱", "七|しち|일곱", "八|はち|여덟", "九|きゅう|아홉", "十|じゅう|열",
  "百|ひゃく|백", "千|せん|천",
  "しかし|しかし|하지만", "そして|そして|그리고, 그다음에", "だから|だから|그래서",
  "それとも|それとも|아니면", "例えば|たとえば|예를 들면", "つまり|つまり|다시 말해",
  "ところで|ところで|그런데, 화제를 바꿀 때", "それでも|それでも|그럼에도",
  "水|みず|물", "御飯|ごはん|밥, 식사", "卵|たまご|달걀", "肉|にく|고기", "野菜|やさい|채소",
  "果物|くだもの|과일", "牛乳|ぎゅうにゅう|우유", "味噌汁|みそしる|된장국", "梅干し|うめぼし|매실 절임",
  "駅|えき|역", "空港|くうこう|공항", "切符|きっぷ|표", "旅館|りょかん|일본식 여관",
  "予約|よやく|예약", "荷物|にもつ|짐", "片道|かたみち|편도", "往復|おうふく|왕복",
  "乗り換え|のりかえ|환승", "出口|でぐち|출구", "両替|りょうがえ|환전",
  "隠す|かくす|숨기다", "見落とす|みおとす|못 보고 놓치다", "締め切り|しめきり|마감",
  "下描き|したがき|밑그림", "一息つく|ひといきつく|한숨 돌리다", "捗る|はかどる|일이 잘 진행되다",
  "生物|せいぶつ|생물", "生物|なまもの|날것, 쉽게 상하는 음식",
  "人気|にんき|인기", "人気|ひとけ|사람이 있는 기척",
  "羊|ひつじ|양", "亀|かめ|거북이", "象|ぞう|코끼리", "うさぎ|うさぎ|토끼",
  "ご飯|ごはん|밥", "魚|さかな|생선", "りんご|りんご|사과", "お茶|おちゃ|차",
  "電車|でんしゃ|전철", "切符|きっぷ|승차권", "地図|ちず|지도", "入口|いりぐち|입구"
].map(entry => entry.split("|"));
const dictionaryResultLimit = 30;

let store;
try {
  store = openBook(localStorage);
} catch {
  document.querySelector("#load-error").hidden = false;
}
const saved = store?.value;
let cards = saved?.cards ?? [];
let themes = saved?.themes ?? [];
let appearance = saved?.appearance ?? defaultAppearance;
let dictionaryIndex = indexDictionary(sampleDictionary);
let dictionaryLoad = "loading";
fetch("./dictionary.json").then(response => {
  if (!response.ok) throw new Error("dictionary unavailable");
  return response.json();
}).then(rows => {
  dictionaryIndex = indexDictionary([...sampleDictionary, ...rows]);
  dictionaryLoad = "ready";
}).catch(() => {
  dictionaryLoad = "unavailable";
}).then(() => {
  if (!libraryPanel.hidden) showDictionaryResults();
  if (!editorPanel.hidden && wordInput.value && !readingInput.value && !meaningInput.value) showSuggestions();
});
let studyIds = null;
const selectedIds = new Set();
const reviewSelectedIds = new Set();
const selectedThemes = new Set();
const dictionaryAdditions = new WeakSet();
let editing = null;
let editorReturn = "memorize";
const reviewGroup = Symbol("review");
const expandedThemes = new Set();

function makeStudyQueue() {
  const entries = cards.filter(inStudy);
  if (!appearance.shuffleCards) return entries;
  for (let i = entries.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [entries[i], entries[j]] = [entries[j], entries[i]];
  }
  return entries;
}

function review(queue, action) {
  const [current, ...remaining] = queue;
  return action === "repeat" ? [...remaining, current] : remaining;
}

function swipeAxis(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy) * 1.25) return "x";
  if (Math.abs(dy) > Math.abs(dx) * 1.25) return "y";
  return null;
}

const preview = document.querySelector("#preview");
const memorizePanel = document.querySelector("#memorize-panel");
const libraryPanel = document.querySelector("#library-panel");
const libraryHeading = document.querySelector("#library-heading");
const libraryReturn = libraryPanel.querySelector("[data-return]");
const settingsPanel = document.querySelector("#settings-panel");
const editorPanel = document.querySelector("#editor-panel");
const wordGroups = document.querySelector("#word-groups");
const emptyLibrary = document.querySelector("#empty-library");
const bulkDelete = document.querySelector("#bulk-delete");
const bulkMove = document.querySelector("#bulk-move");
const libraryFooter = bulkDelete.closest(".library-footer");
const openSettings = document.querySelector("#open-settings");
const reviewSelected = document.querySelector("#review-selected");
const libraryStatus = document.querySelector("#library-status");
const groupOrderStatus = document.querySelector("#group-order-status");
const readings = document.querySelector("#readings");
const editor = document.querySelector("#editor");
const editorHeading = document.querySelector("#editor-heading");
const libraryEntries = document.querySelector("#library-entries");
const dictionaryQuery = document.querySelector("#dictionary-query");
const clearDictionaryQuery = document.querySelector("#clear-dictionary-query");
const dictionaryPanel = document.querySelector("#dictionary-panel");
const dictionaryResults = document.querySelector("#dictionary-results");
const dictionaryStatus = document.querySelector("#dictionary-status");
const dictionaryError = document.querySelector("#dictionary-error");
const wordInput = document.querySelector("#entry-word");
const readingInput = document.querySelector("#entry-reading");
const meaningInput = document.querySelector("#entry-meaning");
const themeInput = document.querySelector("#entry-theme");
const customTheme = document.querySelector("#custom-theme");
const customThemeField = document.querySelector("#custom-theme-field");
const suggestions = document.querySelector("#suggestions");
const suggestionNote = document.querySelector("#suggestion-note");
const formError = document.querySelector("#form-error");
const deleteEntry = document.querySelector("#delete-entry");
const deleteDialog = document.querySelector("#delete-dialog");
const confirmDelete = document.querySelector("#confirm-delete");
const study = document.querySelector("#study");
const card = document.querySelector("#card");
const cardSurface = card.querySelector(".card-surface");
const studyFeedback = document.querySelector(".study-feedback");
const frontWord = document.querySelector("#front-word");
const back = document.querySelector("#back");
const empty = document.querySelector("#empty");
const firstAdd = document.querySelector("#first-add");
const finish = document.querySelector("#finish");
const restart = document.querySelector("#restart");
const studyStatus = document.querySelector("#study-status");
const studyProgress = document.querySelector("#study-progress");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const graphemes = new Intl.Segmenter();
const paperShadow = "inset 0 0 0 1px #1616161a, 0 4px 18px #16161630";
let queue = makeStudyQueue();
let showingAnswer = false;
let finishMotion = null;
let arrivalMotion;
let drag = null;
let listSlide = [];
let openingLibrary = false;
let suppressClick = false;
let libraryDirty = false;

function saveBook(next, error) {
  try {
    store.save(next);
  } catch {
    error.textContent = writeError;
    return false;
  }
  cards = next.cards;
  themes = next.themes;
  return true;
}

function readingParts(word, reading) {
  if (!reading || !han.test(word) || word === reading) return [[word]];
  const tokens = word.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu);
  const pattern = tokens.map(token =>
    han.test(token) ? "(.+?)" : token.replace(/[\^$\\.*+?()[\]{}|]/g, "\\$&")
  ).join("");
  const match = new RegExp("^" + pattern + "$", "u").exec(reading);
  if (!match) return [[word, reading]];
  const kanaGroups = match.slice(1);
  return tokens.map(token => han.test(token) ? [token, kanaGroups.shift()] : [token]);
}

function showWord(target, { word, reading }, wrapBase = false) {
  const parts = readingParts(word, reading);
  const nodes = parts.map(([text, reading]) => {
    if (!reading) return document.createTextNode(text);
    const ruby = document.createElement("ruby");
    const kana = document.createElement("rt");
    kana.textContent = reading;
    if (!wrapBase) {
      ruby.append(text, kana);
      return ruby;
    }
    const base = document.createElement("span");
    base.textContent = text;
    base.dataset.reading = reading;
    ruby.append(base, kana);
    return ruby;
  });
  target.replaceChildren(...nodes);
}

const phoneLandscape = matchMedia("(orientation: landscape) and (pointer: coarse)");

function fitStudyText() {
  if (memorizePanel.hidden || study.hidden || !queue.length) return;
  // Measure an untransformed face so fitting also works during a swipe.
  const probe = document.createElement("span");
  probe.className = "face study-measure";
  probe.setAttribute("aria-hidden", "true");
  card.append(probe);
  const bounds = probe.getBoundingClientRect();
  const limit = phoneLandscape.matches ? 90 : Infinity;
  const base = Math.max(1, Math.floor(Math.min(limit, (bounds.width - 4) / 4, bounds.height * .32)));
  const range = document.createRange();
  for (const [text, spelling, reduceAt] of [[frontWord, queue[0].word, 5], [back, queue[0].meaning, 4]]) {
    const copy = text.cloneNode(true);
    copy.removeAttribute("id");
    copy.style.transform = "";
    probe.replaceChildren(copy);
    range.selectNodeContents(copy);
    // Count the spelling alone. Ruby still participates in the actual fit.
    const longText = [...graphemes.segment(spelling.replace(/\s/g, ""))].length >= reduceAt;
    const sizeLimit = longText ? Math.max(1, Math.round(base * .7)) : base;
    copy.dataset.singleLine = "";
    if (longText) {
      copy.style.fontSize = sizeLimit + "px";
      if (copy.offsetWidth > bounds.width - 2) delete copy.dataset.singleLine;
    }
    function measure(size) {
      copy.style.fontSize = size + "px";
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      for (const rect of range.getClientRects()) {
        if (!rect.width) continue;
        left = Math.min(left, rect.left);
        top = Math.min(top, rect.top);
        right = Math.max(right, rect.right);
        bottom = Math.max(bottom, rect.bottom);
      }
      return { left, top, right, bottom };
    }
    let min = 1;
    let max = sizeLimit;
    while (min < max) {
      const size = Math.ceil((min + max) / 2);
      const { left, top, right, bottom } = measure(size);
      if (right - left <= bounds.width - 2 && bottom - top <= bounds.height - 8) min = size;
      else max = size - 1;
    }
    const { left, top, right, bottom } = measure(min);
    const x = (bounds.left + bounds.right - left - right) / 2;
    const y = (bounds.top + bounds.bottom - top - bottom) / 2;
    text.toggleAttribute("data-single-line", copy.hasAttribute("data-single-line"));
    text.style.fontSize = copy.style.fontSize;
    text.style.transform = `translate(${x}px, ${y}px)`;
  }
  probe.remove();
}

// The face changes size with the safe-area insets as well as the viewport.
new ResizeObserver(fitStudyText).observe(frontWord.parentElement);
document.fonts.addEventListener("loadingdone", fitStudyText);

function updateFace() {
  const { word, reading, meaning } = queue[0];
  const showingMeaning = showingAnswer !== (appearance.reverseCards === true);
  card.dataset.back = String(showingMeaning);
  const withReading = readings.checked && reading && reading !== word;
  card.setAttribute("aria-label", showingMeaning
    ? meaning + ", 단어 보기"
    : word + (withReading ? " " + reading : "") + ", 뜻 보기");
}

function inStudy(entry) {
  return studyIds === null || studyIds.has(entry.id);
}

function render(moveFocus = false) {
  arrivalMotion?.cancel();
  const scope = cards.filter(inStudy);
  const hasCards = scope.length > 0;
  study.hidden = queue.length === 0;
  empty.hidden = hasCards;
  if (!hasCards) empty.querySelector("p").textContent = studyIds && cards.length
    ? "선택한 단어가 없습니다." : "아직 단어가 없습니다.";
  finish.hidden = !hasCards || queue.length > 0;
  if (!queue.length) {
    if (moveFocus) (hasCards ? restart : firstAdd).focus();
    return;
  }
  const mastered = scope.filter(entry => entry.mastered).length;
  studyProgress.textContent = `${mastered}/${scope.length}`;
  studyProgress.setAttribute("aria-label", `전체 ${scope.length}개 중 ${mastered}개 암기 완료`);
  showWord(frontWord, queue[0]);
  back.textContent = queue[0].meaning;
  updateFace();
  fitStudyText();
}

function follow(event, released = false) {
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!suppressClick && Math.hypot(dx, dy) < 8) return;
  suppressClick = true;
  const axis = swipeAxis(dx, dy);
  if (!drag.axis && axis) {
    drag.axis = axis;
    if (axis === "y" && dy > 0 && drag.canOpenLibrary) {
      drag.pulling = true;
      if (libraryDirty) renderLibrary();
      libraryPanel.inert = true;
      libraryPanel.setAttribute("aria-hidden", "true");
      preview.dataset.listPull = "";
      libraryPanel.hidden = false;
    }
  }
  if (!drag.axis) return;
  if (drag.pulling) {
    drag.maxDown = Math.max(drag.maxDown, dy);
    if (drag.maxDown - dy > 24) drag.canOpenLibrary = false;
    memorizePanel.style.setProperty("--pull-offset", `${Math.max(0, Math.min(drag.height, dy))}px`);
    const threshold = released ? 64 : drag.height / 2;
    if (drag.canOpenLibrary && dy >= threshold && dy >= Math.abs(dx) * 1.5) return "library";
    return;
  }
  const horizontal = drag.axis === "x";
  const x = horizontal ? dx : Math.max(-16, Math.min(dx / 5, 16));
  const y = horizontal ? Math.max(-16, Math.min(dy / 5, 16)) : dy <= 0 ? dy : Math.min(dy / 5, 24);
  const tilt = reducedMotion.matches ? 0 : Math.max(-8, Math.min(x / 22, 8));
  cardSurface.style.transform = `translate3d(${x}px,${y}px,0) rotate(${tilt}deg)`;
  if (!reducedMotion.matches) cardSurface.style.boxShadow = paperShadow;
  const distance = horizontal ? Math.abs(dx) : -dy;
  const drift = horizontal ? Math.abs(dy) : Math.abs(dx);
  const autoDistance = horizontal ? (dx < 0 ? drag.left : drag.right) : drag.up;
  if (distance >= (released ? 46 : autoDistance) && distance >= drift * 1.1) {
    return horizontal ? "repeat" : "mastered";
  }
}

function clearListPull() {
  if (!preview.hasAttribute("data-list-pull")) return;
  libraryPanel.hidden = true;
  libraryPanel.inert = false;
  libraryPanel.removeAttribute("aria-hidden");
  delete preview.dataset.listPull;
  memorizePanel.style.removeProperty("--pull-offset");
  for (const animation of listSlide) animation.cancel();
  listSlide = [];
  openingLibrary = false;
}

function settleListPull(open) {
  const offset = memorizePanel.style.getPropertyValue("--pull-offset");
  openingLibrary = open;
  const finish = () => {
    if (!open) clearListPull();
    // Leave the transparent study hit area in place while it owns the contact.
    else if (drag) {
      memorizePanel.style.setProperty("--pull-offset", "100dvh");
      for (const slide of listSlide) slide.cancel();
      listSlide = [];
    }
    else showScreen("library");
  };
  if (reducedMotion.matches || (!open && offset === "0px")) {
    finish();
    return;
  }
  const slides = listSlide = [cardSurface, studyFeedback].map(element => element.animate([
    { translate: `0 ${offset}` },
    { translate: open ? "0 100dvh" : "0 0px" }
  ], { duration: open ? 220 : 160, easing: "ease-out", fill: "forwards" }));
  Promise.allSettled(slides.map(slide => slide.finished)).then(() => {
    if (listSlide === slides) finish();
  });
}

function settle(action = "", direction = -1) {
  if (finishMotion || queue.length === 0) return;
  arrivalMotion?.cancel();
  const reviewing = queue;
  if (action) {
    const id = queue[0].id;
    const entry = cards.find(item => item.id === id);
    studyStatus.textContent = "";
    const updated = entry && markReview(entry, action);
    if (updated && updated !== entry) {
      const nextCards = cards.map(item => item === entry ? updated : item);
      if (saveBook({ cards: nextCards, themes, readings: readings.checked }, studyStatus)) {
        libraryDirty = true;
      } else {
        action = "";
      }
    }
  }
  const end = action === "mastered"
    ? "translate3d(0,-110%,0) rotate(-4deg)"
    : action === "repeat"
      ? `translate3d(${direction * 110}%,-12px,0) rotate(${direction * 8}deg)`
      : "none";
  let animation;
  function finish() {
    if (finishMotion !== finish) return;
    finishMotion = null;
    animation?.cancel();
    cardSurface.style.transform = "";
    cardSurface.style.boxShadow = "";
    if (action && queue === reviewing) {
      const moveFocus = study.contains(document.activeElement);
      queue = review(queue, action);
      showingAnswer = false;
      render(moveFocus);
      if (animation && !study.hidden && !reducedMotion.matches) {
        const start = action === "mastered" ? "0,14px" : `${-direction * 14}px,0`;
        arrivalMotion = cardSurface.animate([
          { transform: `translate3d(${start},0)`, opacity: 0 },
          { transform: "none", opacity: 1 }
        ], { duration: 140, easing: "ease-out" });
      }
    }
  }
  finishMotion = finish;
  if (reducedMotion.matches && action) {
    // Fit the next word after the pointer listener, even without an exit animation.
    queueMicrotask(finish);
    return;
  }
  if (reducedMotion.matches || (!action && !cardSurface.style.transform)) {
    finish();
    return;
  }
  animation = cardSurface.animate([
    { transform: cardSurface.style.transform || "none", opacity: 1, boxShadow: cardSurface.style.boxShadow || paperShadow },
    { transform: end, opacity: action ? 0 : 1, boxShadow: "none" }
  ], { duration: action ? 175 : 120, easing: action ? "cubic-bezier(.26,.45,.47,1)" : "ease-out" });
  animation.finished.then(finish, finish);
}

preview.addEventListener("pointerdown", event => {
  if (!drag && event.isPrimary && event.button === 0) suppressClick = false;
}, true);
preview.addEventListener("click", event => {
  if (!suppressClick || event.detail === 0) return;
  event.preventDefault();
  event.stopPropagation();
}, true);
card.addEventListener("click", () => {
  if (finishMotion || openingLibrary || !queue.length) return;
  showingAnswer = !showingAnswer;
  updateFace();
});
card.addEventListener("mousedown", event => {
  // Safari can blur a focused button when it is pressed with a mouse.
  if (document.activeElement === card) event.preventDefault();
});

card.addEventListener("pointerdown", event => {
  if (drag || !event.isPrimary || event.button !== 0) return;
  if (openingLibrary) {
    suppressClick = true;
    return;
  }
  clearListPull();
  finishMotion?.();
  arrivalMotion?.cancel();
  if (!queue.length) return;
  const { left, top, width, height } = card.getBoundingClientRect();
  const x = event.clientX;
  const y = event.clientY;
  const halfway = distance => Math.max(56, Math.min(128, distance / 2));
  // Map the contact to the old card proportions to retain the approved swipe effort.
  const oldPadding = Math.max(14, Math.min(30, width * .05));
  const oldWidth = Math.min(436, width - 24) - 2 - 2 * oldPadding;
  const oldHeight = Math.max(170, oldWidth / 1.56);
  const across = (x - left) / width;
  drag = {
    id: event.pointerId, x, y, height, axis: null, consumed: false,
    started: event.timeStamp,
    canOpenLibrary: y - top <= height * .4, maxDown: 0,
    left: halfway(across * oldWidth), right: halfway((1 - across) * oldWidth),
    up: halfway((y - top) / height * oldHeight)
  };
  card.setPointerCapture(event.pointerId);

});
card.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId || drag.consumed) return;
  const action = follow(event);
  if (!action) return;
  drag.consumed = true;
  // Keep capture until release so this contact cannot click the next card.
  if (action === "library") settleListPull(true);
  else settle(action, event.clientX < drag.x ? -1 : 1);
});
function endDrag() {
  drag = null;
  // If the slide has already finished, only the contact was keeping it in place.
  if (openingLibrary && !listSlide.length) {
    showScreen("library");
  }
}
card.addEventListener("pointerup", event => {
  if (drag?.id !== event.pointerId) return;
  const consumed = drag.consumed;
  const action = consumed ? undefined : follow(event, true);
  const pulling = drag.pulling;
  const direction = event.clientX < drag.x ? -1 : 1;
  if (event.timeStamp - drag.started >= 530) suppressClick = true;
  endDrag();
  if (!consumed && pulling) {
    settleListPull(action === "library");
  } else if (!consumed && suppressClick) {
    settle(action, direction);
  }
});
function cancelDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const { consumed, pulling } = drag;
  endDrag();
  suppressClick = true;
  if (!consumed && pulling) settleListPull(false);
  else if (!consumed) settle();
}
card.addEventListener("pointercancel", cancelDrag);
card.addEventListener("lostpointercapture", cancelDrag);
window.addEventListener("resize", () => {
  if (!drag || drag.consumed) return;
  drag.canOpenLibrary = false;
  if (!drag.pulling) return;
  drag.consumed = true;
  clearListPull();
});
reducedMotion.addEventListener("change", () => {
  if (!reducedMotion.matches || !listSlide.length) return;
  for (const slide of listSlide) slide.finish();
});

card.addEventListener("contextmenu", event => event.preventDefault());
function startReview(ids = null) {
  finishMotion?.();
  studyStatus.textContent = "";
  studyIds = ids;
  queue = makeStudyQueue();
  showingAnswer = false;
  render();
  showScreen("memorize");
}
restart.addEventListener("click", () => startReview(studyIds));
reviewSelected.addEventListener("click", () => {
  const ids = selectedLibraryIds();
  startReview(ids.size ? ids : null);
});
preview.addEventListener("keydown", event => {
  if (["Escape", "ArrowDown"].includes(event.key) && !memorizePanel.hidden && !drag) {
    event.preventDefault();
    if (!event.repeat) showScreen("library");
    return;
  }
  const action = { ArrowUp: "mastered", ArrowLeft: "repeat", ArrowRight: "repeat" }[event.key];
  if (!action || drag || openingLibrary || !queue.length || !memorizePanel.contains(event.target)) return;
  event.preventDefault();
  if (!event.repeat) {
    clearListPull();
    settle(action, event.key === "ArrowRight" ? 1 : -1);
  }
});
function selectionControl(label, change) {
  const wrapper = document.createElement("label");
  wrapper.className = "selection";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("aria-label", label);
  input.addEventListener("change", () => change(input.checked));
  wrapper.append(input);
  return { wrapper, input };
}

function listAction(label, name, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "action";
  button.textContent = label;
  if (name) button.setAttribute("aria-label", name);
  button.addEventListener("click", action);
  return button;
}

function moveTheme(section, destination, grip) {
  const name = section.dataset.theme;
  const index = themes.indexOf(name);
  if (destination < 0 || destination >= themes.length || destination === index) return;
  const nextThemes = [...themes];
  nextThemes.splice(index, 1);
  nextThemes.splice(destination, 0, name);
  if (!saveBook({ cards, themes: nextThemes, readings: readings.checked }, libraryStatus)) return;
  const sections = [...wordGroups.querySelectorAll("[data-theme]")];
  const neighbor = sections[destination];
  const restoreFocus = document.activeElement === grip;
  neighbor[destination < index ? "before" : "after"](section);
  if (restoreFocus) grip.focus();
  libraryStatus.textContent = "";
  groupOrderStatus.textContent = `‘${name}’ 그룹을 ${destination + 1}/${themes.length} 위치로 이동했습니다.`;
}

function enableThemeReorder(section, grip, cancelToggle) {
  let gesture;
  let frame;
  let target;
  const clearTarget = () => {
    if (target) delete target.dataset.drop;
    target = null;
  };
  const updateTarget = () => {
    clearTarget();
    const { x, y } = gesture;
    const bounds = wordGroups.getBoundingClientRect();
    const sections = [...wordGroups.querySelectorAll("[data-theme]")];
    const first = sections[0].getBoundingClientRect();
    if (x < bounds.left || x > bounds.right || y < Math.max(0, first.top) ||
        y >= Math.min(libraryFooter.getBoundingClientRect().top, bounds.bottom)) return -1;
    const neighbors = sections.filter(item => item !== section);
    const before = neighbors.findIndex(item => {
      const header = item.firstElementChild.getBoundingClientRect();
      return y < header.top + header.height / 2;
    });
    const destination = before < 0 ? neighbors.length : before;
    if (destination !== sections.indexOf(section)) {
      target = neighbors[before] ?? neighbors.at(-1);
      target.dataset.drop = before < 0 ? "after" : "before";
    }
    return destination;
  };
  const scrollWhileDragging = () => {
    if (!grip.isConnected) {
      finishDrag(null);
      return;
    }
    const { x, y } = gesture;
    const bounds = wordGroups.getBoundingClientRect();
    const bottom = libraryFooter.getBoundingClientRect().top;
    if (x >= bounds.left && x <= bounds.right && y >= 0 && y <= bottom) {
      const distance = Math.min(0, y - 52) + Math.max(0, y - bottom + 52);
      if (distance) {
        window.scrollBy(0, distance / 3);
        updateTarget();
      }
    }
    frame = requestAnimationFrame(scrollWhileDragging);
  };
  function finishDrag(event) {
    if (!gesture || (event && event.pointerId !== gesture.id)) return;
    if (event?.type === "pointerup") {
      gesture.x = event.clientX;
      gesture.y = event.clientY;
    }
    const destination = event?.type === "pointerup" && gesture.active
      ? updateTarget() : -1;
    clearTarget();
    cancelAnimationFrame(frame);
    gesture = null;
    delete grip.dataset.dragging;
    moveTheme(section, destination, grip);
  }
  grip.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    gesture = {
      id: event.pointerId, startY: event.clientY, x: event.clientX, y: event.clientY, active: false,
      readyAt: event.pointerType === "touch" ? performance.now() + 280 : 0
    };
    grip.setPointerCapture(event.pointerId);
  });
  // Allow a normal vertical scroll until the title has been held briefly.
  grip.addEventListener("touchmove", event => {
    if (gesture?.active && event.cancelable && event.touches.length === 1) event.preventDefault();
  }, { passive: false });
  grip.addEventListener("contextmenu", event => event.preventDefault());
  grip.addEventListener("pointermove", event => {
    if (event.pointerId !== gesture?.id) return;
    gesture.x = event.clientX;
    gesture.y = event.clientY;
    if (!gesture.active && Math.abs(gesture.y - gesture.startY) >= 6) {
      if (performance.now() < gesture.readyAt) {
        finishDrag(null);
        return;
      }
      gesture.active = true;
      suppressClick = true;
      cancelToggle();
      grip.dataset.dragging = "";
      scrollWhileDragging();
    }
    if (gesture.active) updateTarget();
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    grip.addEventListener(type, finishDrag);
  }
  grip.addEventListener("keydown", event => {
    if (event.key === "Escape" && gesture) {
      event.preventDefault();
      if (grip.hasPointerCapture(gesture.id)) grip.releasePointerCapture(gesture.id);
      finishDrag(null);
    }
    if (gesture || !event.altKey || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
    cancelToggle();
    event.preventDefault();
    moveTheme(section, themes.indexOf(section.dataset.theme) + (event.key === "ArrowUp" ? -1 : 1), grip);
  });
}

function deletableCards() {
  return cards.filter(entry => selectedIds.has(entry.id) || selectedThemes.has(entry.theme));
}

function selectedLibraryIds() {
  return new Set([...deletableCards().map(entry => entry.id), ...reviewSelectedIds]);
}

function updateSelectionActions(deletableCount = deletableCards().length) {
  const searching = !dictionaryPanel.hidden;
  bulkDelete.disabled = searching || (deletableCount === 0 && selectedThemes.size === 0);
  bulkMove.disabled = searching || (deletableCount === 0 && reviewSelectedIds.size === 0);
}

function renderLibrary() {
  libraryDirty = false;
  for (const theme of selectedThemes) {
    if (!themes.includes(theme)) selectedThemes.delete(theme);
  }
  const reviewIds = new Set(cards.filter(entry => reviewColor(entry)).map(entry => entry.id));
  for (const id of reviewSelectedIds) {
    if (!reviewIds.has(id)) reviewSelectedIds.delete(id);
  }
  wordGroups.replaceChildren();
  emptyLibrary.hidden = cards.length > 0;
  const refreshSelection = [];
  function updateSelection() {
    refreshSelection.forEach(refresh => refresh());
    const deletable = deletableCards();
    const selectedWords = deletable.length || reviewSelectedIds.size;
    const hasSelection = selectedWords || selectedThemes.size > 0;
    reviewSelected.textContent = hasSelection ? "선택 암기" : "전체 암기";
    reviewSelected.disabled = hasSelection ? !selectedWords : cards.length === 0;
    updateSelectionActions(deletable.length);
  }
  function selectEntries(entries, checked, ids) {
    for (const entry of entries) {
      if (checked) ids.add(entry.id);
      else ids.delete(entry.id);
    }
    updateSelection();
  }
  for (const theme of [reviewGroup, "", ...themes]) {
    const virtual = theme === reviewGroup;
    const group = cards.filter(virtual ? entry => reviewIds.has(entry.id) : entry => entry.theme === theme);
    const section = document.createElement("section");
    section.className = "theme";
    const header = document.createElement("header");
    header.className = "theme-header";
    const title = document.createElement("h2");
    const real = !virtual && theme !== "";
    const name = virtual ? reviewGroupName : theme || "미분류";
    const ids = virtual ? reviewSelectedIds : selectedIds;
    const isSelected = entry => ids.has(entry.id) || (real && selectedThemes.has(theme));
    const groupCheck = selectionControl(name + " 그룹 전체 선택", checked => {
      if (real && checked) selectedThemes.add(theme);
      else selectedThemes.delete(theme);
      selectEntries(group, !real && checked, ids);
    });
    groupCheck.input.disabled = !real && !group.length;
    refreshSelection.push(() => {
      const selected = group.filter(isSelected).length;
      groupCheck.input.checked = real ? selectedThemes.has(theme) : selected > 0 && selected === group.length;
      groupCheck.input.indeterminate = selected > 0 && !groupCheck.input.checked;
    });
    const mastered = group.filter(entry => entry.mastered).length;
    const changeExpanded = () => {
      if (list.hidden) expandedThemes.add(theme);
      else expandedThemes.delete(theme);
      setExpanded(list.hidden);
    };
    let toggleTimer;
    const cancelToggle = () => {
      clearTimeout(toggleTimer);
      toggleTimer = undefined;
    };
    const toggle = listAction("", `${name}, 전체 ${group.length}개 중 ${mastered}개 암기 완료`, event => {
      if (!real || event.detail === 0) {
        cancelToggle();
        changeExpanded();
      } else if (toggleTimer !== undefined) {
        cancelToggle();
        beginRename();
      } else {
        toggleTimer = setTimeout(() => {
          cancelToggle();
          if (toggle.isConnected && !libraryPanel.hidden) changeExpanded();
        }, 320);
      }
    });
    let beginRename;
    toggle.classList.add("theme-toggle");
    const titleText = document.createElement("span");
    titleText.className = "theme-name";
    titleText.textContent = name;
    const count = document.createElement("span");
    count.className = "theme-count";
    count.textContent = `(${mastered}/${group.length})`;
    const caption = document.createElement("span");
    caption.append(titleText, count);
    toggle.append(caption);
    title.append(toggle);
    header.append(groupCheck.wrapper, title);
    const list = document.createElement(group.length ? "ul" : "p");
    list.className = group.length ? "word-list" : "empty-note";
    list.id = "theme-words-" + wordGroups.childElementCount;
    toggle.setAttribute("aria-controls", list.id);
    const setExpanded = expanded => {
      list.hidden = !expanded;
      section.classList.toggle("theme-expanded", expanded);
      toggle.setAttribute("aria-expanded", String(expanded));
    };
    setExpanded(expandedThemes.has(theme));
    if (!group.length) {
      list.textContent = virtual ? "다시 볼 단어가 없습니다." : "단어를 추가해주세요.";
      if (!virtual) list.classList.add("empty-group-note");
    }
    section.append(header, list);
    if (real) {
      section.dataset.theme = theme;
      toggle.classList.add("theme-grip");
      toggle.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown F2");
      enableThemeReorder(section, toggle, cancelToggle);
      const form = document.createElement("form");
      form.className = "theme-rename";
      form.hidden = true;
      beginRename = () => {
        libraryStatus.textContent = "";
        if (form.hidden) input.value = name;
        form.hidden = false;
        input.focus();
        input.select();
      };
      toggle.addEventListener("keydown", event => {
        if (event.key !== "F2") return;
        event.preventDefault();
        cancelToggle();
        beginRename();
      });
      const label = document.createElement("label");
      label.className = "field";
      label.textContent = "새 그룹 이름";
      const input = document.createElement("input");
      input.maxLength = 24;
      input.required = true;
      input.autocomplete = "off";
      label.append(input);
      const save = document.createElement("button");
      save.type = "submit";
      save.className = "action";
      save.textContent = "이름 변경";
      const cancel = listAction("취소", "", () => {
        form.hidden = true;
        toggle.focus();
      });
      form.append(label, save, cancel);
      form.addEventListener("submit", event => {
        event.preventDefault();
        const newName = input.value.normalize("NFKC").trim();
        if (newName === name) {
          cancel.click();
          return;
        }
        if (!newName || newName.length > 24 || themes.includes(newName) || reservedThemes.includes(newName)) {
          libraryStatus.textContent = "사용할 수 있는 새 그룹 이름을 입력해 주세요.";
          return;
        }
        renameTheme(theme, newName);
      });
      header.after(form);
    }
    for (const entry of group) {
      const row = document.createElement("li");
      row.className = "word-row";
      row.dataset.id = entry.id;
      const front = document.createElement("div");
      front.className = "row-front";
      const check = selectionControl(entry.word + " 선택", checked => {
        if (real && selectedThemes.delete(theme)) {
          for (const member of group) ids.add(member.id);
        }
        selectEntries([entry], checked, ids);
      });
      refreshSelection.push(() => { check.input.checked = isSelected(entry); });
      const edit = listAction("", entry.word + " 수정", () => openEditor(entry, "library", virtual));
      let tapStart;
      edit.addEventListener("pointerdown", event => { tapStart = event; });
      edit.addEventListener("pointerup", event => {
        if (tapStart?.pointerId === event.pointerId &&
            Math.hypot(event.clientX - tapStart.clientX, event.clientY - tapStart.clientY) > 8) suppressClick = true;
      });
      edit.className = "entry";
      const word = document.createElement("span");
      word.className = "entry-word";
      word.lang = "ja";
      showWord(word, entry, true);
      const meaning = document.createElement("span");
      meaning.className = "entry-meaning";
      meaning.textContent = entry.meaning;
      edit.append(word, meaning);
      const color = reviewColor(entry);
      if (color) {
        const marker = document.createElement("span");
        marker.className = "entry-marker " + color;
        marker.setAttribute("aria-hidden", "true");
        const status = document.createElement("span");
        status.className = "visually-hidden";
        status.id = list.id + "-review-" + entry.id;
        status.textContent = color === "red" ? "복습 우선" : "복습 필요";
        edit.setAttribute("aria-describedby", status.id);
        edit.append(marker, status);
      }
      front.append(check.wrapper, edit);
      row.append(front);
      list.append(row);
    }
    wordGroups.append(section);
  }
  updateSelection();
}

function renameTheme(old, name) {
  libraryStatus.textContent = "";
  const nextCards = cards.map(entry => entry.theme === old ? { ...entry, theme: name } : entry);
  const nextThemes = themes.map(theme => theme === old ? name : theme);
  if (!saveBook({ cards: nextCards, themes: nextThemes, readings: readings.checked }, libraryStatus)) return;
  if (expandedThemes.delete(old)) expandedThemes.add(name);
  if (selectedThemes.delete(old)) selectedThemes.add(name);
  refreshQueue();
  renderLibrary();
  render();
  const target = [...wordGroups.querySelectorAll("[data-theme]")]
    .find(section => section.dataset.theme === name)?.querySelector(".theme-toggle");
  (target ?? libraryPanel.querySelector("[data-return]")).focus();
  libraryStatus.textContent = "그룹 이름을 변경했습니다.";
}

bulkDelete.addEventListener("click", () => {
  const ids = new Set(deletableCards().map(entry => entry.id));
  const removedThemes = new Set(selectedThemes);
  if (!ids.size && !removedThemes.size) return;
  const summary = `단어 ${ids.size}개와 그룹 ${removedThemes.size}개`;
  const note = removedThemes.size ? "그룹과 단어가 함께 삭제됩니다. 앱에서 복구할 수 없습니다." : "";
  confirmDeletion(bulkDelete, summary + "를 삭제할까요?", note, error => {
    if (!deleteCards(ids, themes.filter(name => !removedThemes.has(name)), error)) return false;
    for (const name of removedThemes) {
      selectedThemes.delete(name);
      expandedThemes.delete(name);
    }
    renderLibrary();
    render();
    libraryStatus.textContent = "";
    return true;
  });
});

function showScreen(screen, focus) {
  clearListPull();
  finishMotion?.();
  if (screen === "library" && libraryDirty) renderLibrary();
  memorizePanel.hidden = screen !== "memorize";
  libraryPanel.hidden = screen !== "library";
  settingsPanel.hidden = screen !== "settings";
  editorPanel.hidden = screen !== "editor";
  if (screen === "library" && dictionaryQuery.value.trim()) {
    showDictionaryResults();
  }
  if (screen === "settings") {
    settingsStatus.textContent = "";
  }
  if (screen === "memorize") {
    fitStudyText();
    (queue.length ? card : empty.hidden ? restart : firstAdd).focus();
  } else if (screen === "editor") {
    wordInput.focus();
  } else {
    (focus ?? (screen === "library" ? libraryPanel : settingsPanel).querySelector("[data-return]")).focus();
  }
}

function showSuggestions() {
  const query = wordInput.value.trim();
  suggestions.replaceChildren();
  suggestionNote.textContent = "";
  if (!query) return;
  const matches = searchDictionary(dictionaryIndex, query, dictionaryResultLimit, { exactJapanese: true });
  if (!matches.length) {
    suggestionNote.textContent = "직접 입력할 수 있습니다.";
    return;
  }
  suggestionNote.textContent = "사전 후보를 선택할 수 있습니다.";
  for (const [word, reading, meaning] of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "action";
    button.textContent = word + "（" + reading + "） · " + meaning;
    button.addEventListener("click", () => {
      wordInput.value = word;
      readingInput.value = reading;
      meaningInput.value = meaning;
      suggestions.replaceChildren();
      suggestionNote.textContent = "";
      meaningInput.focus();
    });
    suggestions.append(button);
  }
}

function setThemeOptions(select, theme) {
  select.replaceChildren(
    new Option("미분류", ""),
    ...themes.map((name, index) => new Option(name, String(index))),
    new Option("새 그룹 만들기", "+new")
  );
  const themeIndex = themes.indexOf(theme);
  select.value = themeIndex < 0 ? "" : String(themeIndex);
}

function readTheme(select, newName, error) {
  if (select.value !== "+new") {
    return select.value === "" ? "" : themes[Number(select.value)];
  }
  const theme = newName.value.trim().normalize("NFKC");
  if (!theme) {
    error.textContent = "새 그룹 이름을 입력해 주세요.";
    return;
  }
  if (reservedThemes.includes(theme) && !themes.includes(theme)) {
    error.textContent = "사용할 수 있는 새 그룹 이름을 입력해 주세요.";
    return;
  }
  return theme;
}

const moveDialog = document.querySelector("#move-dialog");
const moveForm = document.querySelector("#move-form");
const moveDestination = document.querySelector("#move-theme");
const moveNewGroup = document.querySelector("#move-custom-theme");
const moveNewGroupField = document.querySelector("#move-custom-theme-field");
const moveError = document.querySelector("#move-error");
const confirmMove = document.querySelector("#confirm-move");
let pendingMove = new Set();

bulkMove.addEventListener("click", () => {
  pendingMove = selectedLibraryIds();
  if (!pendingMove.size || !dictionaryPanel.hidden) return;
  moveForm.reset();
  setThemeOptions(moveDestination, "");
  const prompt = new Option("그룹 선택", "choose");
  prompt.disabled = true;
  moveDestination.prepend(prompt);
  moveDestination.value = prompt.value;
  moveNewGroupField.hidden = true;
  moveNewGroup.required = false;
  confirmMove.disabled = true;
  moveError.textContent = "";
  moveDialog.showModal();
});
moveDestination.addEventListener("change", () => {
  const creating = moveDestination.value === "+new";
  moveNewGroupField.hidden = !creating;
  moveNewGroup.required = creating;
  confirmMove.disabled = moveDestination.value === "choose";
  moveError.textContent = "";
  if (creating) moveNewGroup.focus();
});
moveForm.addEventListener("submit", event => {
  if (event.submitter?.formMethod === "dialog") return;
  event.preventDefault();
  if (!moveDialog.open || !pendingMove.size || moveDestination.value === "choose") return;
  moveError.textContent = "";
  const theme = readTheme(moveDestination, moveNewGroup, moveError);
  if (theme === undefined) return;
  const nextCards = cards.map(card =>
    pendingMove.has(card.id) && card.theme !== theme ? { ...card, theme } : card);
  if (nextCards.every((card, index) => card === cards[index])) {
    moveError.textContent = "선택한 단어가 이미 이 그룹에 있습니다.";
    return;
  }
  const nextThemes = theme && !themes.includes(theme) ? [...themes, theme] : themes;
  if (!saveBook({ ...currentBook(), cards: nextCards, themes: nextThemes }, moveError)) return;
  selectedIds.clear();
  reviewSelectedIds.clear();
  selectedThemes.clear();
  refreshQueue();
  renderLibrary();
  render();
  moveDialog.close();
});
moveDialog.addEventListener("close", () => {
  if (moveDialog.open) return;
  pendingMove.clear();
  (bulkMove.disabled ? reviewSelected : bulkMove).focus();
});

function updateDictionaryButton(button, label, card) {
  const undoable = card && dictionaryAdditions.has(card);
  button.toggleAttribute("data-added", Boolean(card));
  button.querySelector("use").setAttribute("href", card ? "#ui-icon-check" : "#ui-icon-plus");
  button.disabled = Boolean(card) && !undoable;
  button.setAttribute("aria-label", label + (undoable ? " 추가 취소" : card ? " 추가됨" : " 추가"));
}

function toggleDictionaryWord(row, key, button, label) {
  dictionaryError.textContent = "";
  const existing = cards.find(card => dictionaryWordKey(card) === key);
  if (existing) {
    if (dictionaryAdditions.has(existing)) {
      if (!deleteCards(new Set([existing.id]), themes, dictionaryError)) return;
      dictionaryAdditions.delete(existing);
      renderLibrary();
      render();
      updateDictionaryButton(button, label, cards.find(card => dictionaryWordKey(card) === key));
      return;
    }
    updateDictionaryButton(button, label, existing);
    return;
  }
  const { entries: [entry], next } = planWordImport(currentBook(), [{ values: [...row.slice(0, 3), ""] }]);
  if (entry.status === "skipped") {
    dictionaryError.textContent = entry.issue;
    return;
  }
  if (entry.status !== "new" || !addWords(next, dictionaryError)) return;
  const added = next.cards.at(-1);
  dictionaryAdditions.add(added);
  updateDictionaryButton(button, label, added);
}

function showDictionaryResults() {
  const query = dictionaryQuery.value.trim();
  dictionaryPanel.hidden = !query;
  libraryEntries.hidden = Boolean(query);
  libraryHeading.textContent = query ? "검색" : "단어 목록";
  libraryReturn.setAttribute("aria-label", query ? "단어 목록으로" : "암기 화면으로");
  clearDictionaryQuery.hidden = !dictionaryQuery.value;
  updateSelectionActions();
  dictionaryResults.replaceChildren();
  dictionaryStatus.textContent = "";
  if (!query) return;
  const matches = searchDictionary(dictionaryIndex, query, dictionaryResultLimit + 1);
  if (dictionaryLoad === "loading") dictionaryStatus.textContent = "사전을 불러오는 중입니다.";
  else if (dictionaryLoad === "unavailable") dictionaryStatus.textContent = "사전을 불러올 수 없어 일부 단어만 검색됩니다.";
  else if (!matches.length) dictionaryStatus.textContent = "검색 결과가 없습니다.";
  else if (matches.length > dictionaryResultLimit) {
    dictionaryStatus.textContent = "상위 30개 결과입니다. 검색어를 더 입력하면 범위를 좁힐 수 있습니다.";
  } else {
    dictionaryStatus.textContent = `${matches.length}개 결과`;
  }
  const savedWords = new Map();
  for (const record of cards) {
    const key = dictionaryWordKey(record);
    if (!savedWords.has(key)) savedWords.set(key, record);
  }
  for (const [position, match] of matches.slice(0, dictionaryResultLimit).entries()) {
    const [word, reading, meaning, explanation] = match;
    const key = dictionaryWordKey({ word, reading, meaning });
    const row = document.createElement("li");
    row.className = "dictionary-result";
    const description = document.createElement("div");
    const title = document.createElement("p");
    title.className = "dictionary-result-word";
    title.lang = "ja";
    title.textContent = word;
    const details = document.createElement("p");
    details.className = "suggestion-note";
    const pronunciation = document.createElement("span");
    pronunciation.lang = "ja";
    pronunciation.textContent = reading;
    details.append(pronunciation, " · " + meaning);
    description.append(title, details);
    const label = `${word} ${reading} ${meaning}`;
    const button = listAction("", "", () => toggleDictionaryWord(match, key, button, label));
    button.className = "dictionary-add";
    if (explanation) {
      const note = document.createElement("p");
      note.className = "suggestion-note dictionary-result-note";
      note.id = `dictionary-result-note-${position}`;
      note.textContent = explanation;
      description.append(note);
      button.setAttribute("aria-describedby", note.id);
    }
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("class", "ui-icon");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.append(document.createElementNS(icon.namespaceURI, "use"));
    button.append(icon);
    updateDictionaryButton(button, label, savedWords.get(key));
    row.append(description, button);
    dictionaryResults.append(row);
  }
}

function openEditor(entry = null, from = "memorize", protectDelete = false) {
  editing = entry;
  editorReturn = from;
  editor.reset();
  formError.textContent = "";
  editorHeading.textContent = entry ? "단어 수정" : "단어 추가";
  suggestions.replaceChildren();
  suggestionNote.textContent = "";
  deleteEntry.hidden = !entry || protectDelete;
  wordInput.value = entry?.word ?? "";
  readingInput.value = entry?.reading ?? "";
  meaningInput.value = entry?.meaning ?? "";
  const scope = studyIds ? cards.filter(inStudy) : [];
  const theme = scope[0]?.theme;
  setThemeOptions(themeInput, entry?.theme ?? (scope.every(card => card.theme === theme) ? theme : null));
  customThemeField.hidden = true;
  customTheme.required = false;
  showScreen("editor");
}

for (const button of document.querySelectorAll("[data-library]")) {
  button.addEventListener("click", () => showScreen("library"));
}
libraryReturn.addEventListener("click", () => {
  if (dictionaryPanel.hidden) {
    showScreen("memorize");
  } else {
    clearDictionarySearch();
    libraryReturn.focus();
  }
});
openSettings.addEventListener("click", () => showScreen("settings"));
settingsPanel.querySelector("[data-return]").addEventListener("click", () => showScreen("library", openSettings));
for (const button of document.querySelectorAll("[data-add]")) {
  button.addEventListener("click", () => openEditor(null, libraryPanel.hidden ? "memorize" : "library"));
}
document.querySelector("#editor-return").addEventListener("click", () => showScreen(editorReturn));
function updateDictionaryQuery() {
  dictionaryError.textContent = "";
  showDictionaryResults();
}
function clearDictionarySearch() {
  dictionaryQuery.value = "";
  updateDictionaryQuery();
}
clearDictionaryQuery.addEventListener("click", () => {
  clearDictionarySearch();
  dictionaryQuery.focus();
});
dictionaryQuery.addEventListener("keydown", event => {
  if (event.key === "Escape" && !event.isComposing && dictionaryQuery.value) {
    event.preventDefault();
    clearDictionarySearch();
  }
});
dictionaryQuery.addEventListener("input", event => {
  if (!event.isComposing) updateDictionaryQuery();
});
dictionaryQuery.addEventListener("compositionend", updateDictionaryQuery);
wordInput.addEventListener("input", event => { if (!event.isComposing) showSuggestions(); });
wordInput.addEventListener("compositionend", showSuggestions);
themeInput.addEventListener("change", () => {
  const creating = themeInput.value === "+new";
  customThemeField.hidden = !creating;
  customTheme.required = creating;
  if (creating) customTheme.focus();
});

function refreshQueue(added = []) {
  const current = queue[0]?.id;
  const byId = new Map(cards.map(entry => [entry.id, entry]));
  queue = [...queue.map(entry => byId.get(entry.id)).filter(Boolean), ...added.filter(inStudy)];
  if (queue[0]?.id !== current) showingAnswer = false;
}

function updateBook() {
  renderLibrary();
  render();
  showScreen(editorReturn);
}

editor.addEventListener("submit", event => {
  event.preventDefault();
  const word = wordInput.value.trim().normalize("NFKC");
  const reading = readingInput.value.trim().normalize("NFKC");
  const meaning = meaningInput.value.trim();
  if (!word || !meaning || (han.test(word) && !reading)) {
    formError.textContent = "단어와 뜻을 입력해 주세요. 한자에는 읽는 법이 필요합니다.";
    return;
  }
  formError.textContent = "";
  const theme = readTheme(themeInput, customTheme, formError);
  if (theme === undefined) return;
  const nextThemes = theme && !themes.includes(theme) ? [...themes, theme] : themes;
  const ids = new Set(cards.map(entry => entry.id));
  let id = editing?.id ?? 1;
  if (!editing) while (ids.has(id)) id++;
  const entry = { ...editing, id, word, reading, meaning, theme };
  const nextCards = editing
    ? cards.map(item => item.id === id ? entry : item)
    : [...cards, entry];
  if (!saveBook({ cards: nextCards, themes: nextThemes, readings: readings.checked }, formError)) return;
  refreshQueue(editing ? [] : [entry]);
  updateBook();
});

const deleteError = document.querySelector("#delete-error");
let pendingDeletion;
let deleteTrigger;
let afterDeletion;
function confirmDeletion(trigger, title, message, remove, onSuccess, action = "삭제") {
  const note = document.querySelector("#delete-note");
  document.querySelector("#delete-title").textContent = title;
  note.textContent = message;
  note.hidden = !message;
  if (message) deleteDialog.setAttribute("aria-describedby", note.id);
  else deleteDialog.removeAttribute("aria-describedby");
  confirmDelete.textContent = action;
  deleteError.textContent = "";
  pendingDeletion = remove;
  deleteTrigger = trigger;
  afterDeletion = onSuccess;
  deleteDialog.showModal();
}
deleteDialog.addEventListener("close", () => {
  if (deleteDialog.open) return;
  if (deleteTrigger === bulkDelete && bulkDelete.disabled) {
    (reviewSelected.disabled ? libraryPanel.querySelector("[data-add]") : reviewSelected).focus();
  } else if (deleteTrigger && !deleteTrigger.hidden) {
    deleteTrigger.focus();
  }
  deleteTrigger = null;
  pendingDeletion = null;
  afterDeletion = null;
});

function deleteCards(ids, nextThemes, error) {
  error.textContent = "";
  const nextCards = cards.filter(item => !ids.has(item.id));
  if (!saveBook({ cards: nextCards, themes: nextThemes, readings: readings.checked }, error)) return false;
  for (const id of ids) {
    selectedIds.delete(id);
    reviewSelectedIds.delete(id);
    studyIds?.delete(id);
  }
  refreshQueue();
  return true;
}

deleteEntry.addEventListener("click", () => {
  if (!editing || deleteEntry.hidden) return;
  confirmDeletion(deleteEntry, `‘${editing.word}’ 단어를 삭제할까요?`, "",
    error => deleteCards(new Set([editing.id]), themes, error), updateBook);
});
confirmDelete.addEventListener("click", () => {
  if (!pendingDeletion?.(deleteError)) return;
  const onSuccess = afterDeletion;
  if (onSuccess) deleteTrigger = null;
  deleteDialog.close();
  onSuccess?.();
});

const settingsStatus = document.querySelector("#settings-status");
const studyColor = document.querySelector("#study-color");
const nightMode = document.querySelector("#night-mode");
const reverseCards = document.querySelector("#reverse-cards");
const shuffleCards = document.querySelector("#shuffle-cards");
const resetButton = document.querySelector("#reset-wordbook");
let wordbookResetCount = 0;

function renderAppearance() {
  studyColor.value = appearance.studyColor;
  paintSwatch();
  nightMode.checked = appearance.night;
  reverseCards.checked = appearance.reverseCards === true;
  shuffleCards.checked = appearance.shuffleCards === true;
  const color = appearance.night ? "#202322" : appearance.studyColor;
  const channels = color.slice(1).match(/../g).map(hex => parseInt(hex, 16) / 255);
  const [red, green, blue] = channels.map(value =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const dark = 0.2126 * red + 0.7152 * green + 0.0722 * blue < 0.179;
  const root = document.documentElement;
  root.toggleAttribute("data-night", appearance.night);
  root.style.setProperty("--card-background", color);
  root.style.setProperty("--card-ink", dark ? "#fff" : color === "#FFFFFF" ? "#161616" : "#000");
  root.style.setProperty("--card-reading", color === "#FFFFFF" ? "#645e50" : "var(--card-ink)");
  root.style.setProperty("--card-progress", color === "#FFFFFF" ? "#D9D9D9" : "var(--card-ink)");
  root.style.setProperty("--card-focus", color === "#FFFFFF" ? "#3c6380" : "var(--card-ink)");
  document.querySelector('meta[name="theme-color"]').content = appearance.night ? "#181a19" : "#f5f1e9";
}

function changeAppearance(next) {
  settingsStatus.textContent = "";
  if (saveBook({ cards, themes, readings: readings.checked, appearance: next }, settingsStatus)) appearance = next;
  renderAppearance();
}

function paintSwatch() {
  studyColor.parentElement.style.setProperty("--study-swatch", studyColor.value);
}

document.querySelector("#open-study-color").addEventListener("click", () => studyColor.click());
studyColor.addEventListener("input", paintSwatch);
studyColor.addEventListener("change", () => changeAppearance({ ...appearance, studyColor: studyColor.value.toUpperCase() }));
nightMode.addEventListener("change", () => changeAppearance({ ...appearance, night: nightMode.checked }));
reverseCards.addEventListener("change", () => {
  const wasReversed = appearance.reverseCards === true;
  changeAppearance({ ...appearance, reverseCards: reverseCards.checked });
  if (wasReversed === reverseCards.checked) return;
  showingAnswer = false;
  if (queue.length) updateFace();
});
shuffleCards.addEventListener("change", () => changeAppearance({ ...appearance, shuffleCards: shuffleCards.checked }));
renderAppearance();

resetButton.addEventListener("click", () => {
  settingsStatus.textContent = "";
  confirmDeletion(resetButton, "단어장을 초기화할까요?",
    "현재 저장된 단어, 그룹, 암기 기록과 설정이 모두 삭제됩니다. 필요한 단어와 암기 기록은 먼저 백업을 내보냅니다.",
    resetWordbook, () => {
      settingsStatus.textContent = "단어장을 초기화했습니다.";
      resetButton.focus();
    }, "초기화");
});

function resetWordbook(error) {
  try {
    store.reset();
  } catch {
    error.textContent = writeError;
    return false;
  }
  wordbookResetCount++;
  cards = [];
  themes = [];
  studyIds = null;
  queue = [];
  showingAnswer = false;
  editing = null;
  selectedIds.clear();
  reviewSelectedIds.clear();
  selectedThemes.clear();
  expandedThemes.clear();
  appearance = defaultAppearance;
  readings.checked = true;
  preview.classList.remove("hide-readings");
  editor.reset();
  clearDictionarySearch();
  studyStatus.textContent = "";
  libraryStatus.textContent = "";
  groupOrderStatus.textContent = "";
  renderAppearance();
  renderLibrary();
  render();
  return true;
}

function currentBook() {
  return { cards, themes, readings: readings.checked };
}

function addWords(next, error) {
  const added = next.cards.slice(cards.length);
  if (!saveBook(next, error)) return false;
  refreshQueue(added);
  if (libraryPanel.hidden) libraryDirty = true;
  else renderLibrary();
  render();
  return true;
}

const starterDialog = document.querySelector("#starter-download-dialog");
const openStarterDownload = document.querySelector("#open-starter-download");
const starterOptions = document.querySelector("#starter-options");
const starterStatus = document.querySelector("#starter-status");
openStarterDownload.addEventListener("click", () => {
  starterStatus.textContent = "";
  starterStatus.classList.remove("form-error");
  openStarterDownload.focus();
  starterDialog.showModal();
});
for (const [theme, words] of Object.entries(starterPacks)) {
  const label = `${theme}(${words.length}개)`;
  const button = listAction(label, `${label} 다운로드`, () => {
    const rows = words.map(word => ({ values: [...word, theme] }));
    const { next } = planWordImport(currentBook(), rows);
    const count = next.cards.length - cards.length;
    const failed = count > 0 && !addWords(next, starterStatus);
    starterStatus.classList.toggle("form-error", failed);
    if (failed) return;
    starterStatus.textContent = count
      ? `${theme} 단어 ${count}개를 추가했습니다.`
      : `${theme} 단어가 이미 모두 있습니다.`;
  });
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "⤓";
  button.append(icon);
  const row = document.createElement("li");
  row.append(button);
  starterOptions.append(row);
}

const importDialog = document.querySelector("#word-import-dialog");
const importInput = document.querySelector("#word-file");
const importGuide = document.querySelector("#word-import-guide");
const importStatus = document.querySelector("#word-import-status");
const importError = document.querySelector("#word-import-error");
const importPreview = document.querySelector("#word-import-preview");
const importRows = document.querySelector("#word-import-rows");
const importPages = document.querySelector("#word-import-pages");
const previousRows = document.querySelector("#word-import-prev");
const nextRows = document.querySelector("#word-import-next");
const confirmImport = document.querySelector("#confirm-word-import");
const importPageSize = 12;
let importPlan;
let readingTask;
let importPage;

function stopReading() {
  if (!readingTask) return;
  readingTask.worker.terminate();
  clearTimeout(readingTask.timeout);
  readingTask = null;
}

function resetImport() {
  stopReading();
  importInput.value = "";
  importPlan = null;
  importGuide.hidden = false;
  importPreview.hidden = true;
  confirmImport.disabled = true;
  importStatus.textContent = "";
  importError.textContent = "";
}

function showImportRows() {
  const start = importPage * importPageSize;
  const entries = importPlan.entries.slice(start, start + importPageSize);
  importRows.replaceChildren(...entries.map(({ number, status, card, issue }) => {
    const row = document.createElement("li");
    const label = { new: "추가", duplicate: "중복", skipped: "건너뜀" };
    row.dataset.result = status;
    const detail = card ? [card.word, card.reading || "—", card.meaning, card.theme || "미분류"].join(" · ") : issue;
    row.textContent = `${number}행 · ${label[status]}: ${detail}`;
    return row;
  }));
  importRows.scrollTop = 0;
  importPages.hidden = importPlan.entries.length <= importPageSize;
  previousRows.disabled = start === 0;
  nextRows.disabled = start + entries.length === importPlan.entries.length;
  document.querySelector("#word-import-page").textContent =
    `${importPage + 1}/${Math.ceil(importPlan.entries.length / importPageSize)}`;
}

const openImport = document.querySelector("#open-word-import");
openImport.addEventListener("click", () => {
  settingsStatus.textContent = "";
  resetImport();
  openImport.focus();
  importDialog.showModal();
});
importDialog.addEventListener("close", () => { if (!importDialog.open) resetImport(); });
document.querySelector("#choose-word-file").addEventListener("click", () => {
  resetImport();
  importInput.click();
});
importInput.addEventListener("change", () => {
  const [file] = importInput.files;
  resetImport();
  if (!file || !importDialog.open) return;
  if (!/\.xlsx$/i.test(file.name) || !file.size || file.size > 5 * 1024 * 1024) {
    importError.textContent = "내용이 있는 5 MB 이하의 .xlsx 파일을 선택합니다.";
    return;
  }
  importStatus.textContent = "파일을 읽는 중입니다.";
  let worker;
  try {
    worker = new Worker(new URL("./xlsx-worker.js", import.meta.url));
  } catch {
    importStatus.textContent = "";
    importError.textContent = "파일 읽기를 시작할 수 없습니다. 새로고침한 뒤 다시 시도합니다.";
    return;
  }
  const finishRead = ({ rows, error }) => {
    if (!importDialog.open || readingTask?.worker !== worker) return;
    stopReading();
    importStatus.textContent = "";
    if (error) {
      importError.textContent = error;
      return;
    }
    if (!rows.length) {
      importError.textContent = "추가할 행이 없습니다. 첫 번째 시트의 2행부터 단어를 입력합니다.";
      return;
    }
    const base = currentBook();
    importPlan = { ...planWordImport(base, rows), base, count: 0 };
    importPlan.count = importPlan.next.cards.length - base.cards.length;
    const skipped = importPlan.entries.filter(entry => entry.status === "skipped").length;
    const duplicates = rows.length - importPlan.count - skipped;
    importStatus.textContent = `새 단어 ${importPlan.count}개 · 중복 ${duplicates}개 · 건너뜀 ${skipped}개`;
    if (!importPlan.count) importError.textContent = "추가할 새 단어가 없습니다. 행별 결과를 확인합니다.";
    confirmImport.textContent = `단어 ${importPlan.count}개 추가`;
    confirmImport.disabled = !importPlan.count;
    importPage = 0;
    showImportRows();
    importGuide.hidden = true;
    importPreview.hidden = false;
    importDialog.scrollTop = 0;
  };
  readingTask = { worker, timeout: setTimeout(() => finishRead({
    error: "파일을 읽는 데 시간이 너무 오래 걸립니다. 필요한 단어만 새 파일로 저장합니다."
  }), 12_000) };
  worker.onmessage = event => finishRead(event.data);
  worker.onerror = () => finishRead({ error: "파일을 읽을 수 없습니다. 페이지를 새로고침하고 다시 시도합니다." });
  try {
    worker.postMessage(file);
  } catch {
    finishRead({ error: "파일을 열 수 없습니다. 이 기기에 저장된 .xlsx 파일을 다시 선택합니다." });
  }
});
previousRows.addEventListener("click", () => {
  importPage--;
  showImportRows();
  if (previousRows.disabled) nextRows.focus();
});
nextRows.addEventListener("click", () => {
  importPage++;
  showImportRows();
  if (nextRows.disabled) previousRows.focus();
});
confirmImport.addEventListener("click", () => {
  if (!importDialog.open || !importPlan?.count) return;
  const { base, next, count } = importPlan;
  if (base.cards !== cards || base.themes !== themes || base.readings !== readings.checked) {
    resetImport();
    importError.textContent = "단어장이 바뀌었습니다. 파일을 다시 선택해 미리보기를 확인합니다.";
    return;
  }
  if (!addWords(next, importError)) return;
  resetImport();
  importDialog.close();
  settingsStatus.textContent = `단어 ${count}개를 가져왔습니다.`;
});

document.querySelector("#export-backup").addEventListener("click", () => {
  if (!store) {
    settingsStatus.textContent = "단어장을 읽을 수 없어 백업을 만들 수 없습니다.";
    return;
  }
  const file = new Blob([encodeBackup({ cards, themes, readings: readings.checked })], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "일본어-단어장-백업.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
});

const backupInput = document.querySelector("#import-backup");
document.querySelector("#choose-backup").addEventListener("click", () => backupInput.click());
backupInput.addEventListener("change", async () => {
  const [file] = backupInput.files;
  backupInput.value = "";
  if (!file) return;
  const resetCount = wordbookResetCount;
  let next;
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error("backup too large");
    const text = await file.text();
    if (resetCount !== wordbookResetCount) return;
    next = mergeBackup(currentBook(), text);
  } catch {
    if (resetCount === wordbookResetCount) {
      settingsStatus.textContent = "백업 파일을 가져올 수 없습니다. 기존 단어장은 유지됩니다.";
    }
    return;
  }
  const added = next.cards.slice(cards.length);
  if (!addWords(next, settingsStatus)) return;
  settingsStatus.textContent = `단어 ${added.length}개를 가져왔습니다.`;
});

readings.checked = saved?.readings !== false;
preview.classList.toggle("hide-readings", !readings.checked);
readings.addEventListener("change", () => {
  settingsStatus.textContent = "";
  if (!saveBook({ cards, themes, readings: readings.checked }, settingsStatus)) {
    readings.checked = !readings.checked;
    return;
  }
  preview.classList.toggle("hide-readings", !readings.checked);
  if (queue.length) {
    updateFace();
    fitStudyText();
  }
});
renderLibrary();
render();
if ("serviceWorker" in navigator && isSecureContext) {
  navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Offline setup", error));
}
