export const HOMEPAGE_ANIMATED_MESSAGES = [
  "Bina Laman Web Percuma anda dalam 5 minit",
  "Percuma Sub Domain untuk Perniagaan Anda",
] as const;

export const HOMEPAGE_HIGHLIGHT_WORDS = ["Percuma", "5 minit", "Sub Domain"] as const;

export type AnimatedTextType = "typewriter" | "typewriter-highlight";
export type AnimatedTextAlignment = "left" | "center" | "right";

export type AnimatedTextConfig = {
  messages: string[];
  animationType: AnimatedTextType;
  highlightEnabled: boolean;
  highlightWords: string[];
  highlightColor: string;
  typingSpeed: number;
  erasingSpeed: number;
  pauseDuration: number;
  loop: boolean;
  alignment: AnimatedTextAlignment;
  cursor: boolean;
};

export const DEFAULT_ANIMATED_TEXT_CONFIG: AnimatedTextConfig = {
  messages: [...HOMEPAGE_ANIMATED_MESSAGES],
  animationType: "typewriter",
  highlightEnabled: true,
  highlightWords: [...HOMEPAGE_HIGHLIGHT_WORDS],
  highlightColor: "#2de3b8",
  typingSpeed: 70,
  erasingSpeed: 35,
  pauseDuration: 1500,
  loop: true,
  alignment: "center",
  cursor: true,
};

export type TextSegment = {
  text: string;
  highlighted: boolean;
};

export type AnimatedTextHandle = {
  destroy: () => void;
  pause: () => void;
  resume: () => void;
  isPaused: () => boolean;
};

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNC_COLOR_RE = /^(?:rgba?|hsla?)\(\s*[0-9.%\s,/+-]+\)$/i;

export function sanitizeHighlightColor(raw: string | null | undefined, fallback = "#2de3b8"): string {
  const value = String(raw ?? "").trim();
  if (HEX_COLOR_RE.test(value) || FUNC_COLOR_RE.test(value)) {
    return value;
  }
  return fallback;
}

function clampNumber(raw: string | number | null | undefined, fallback: number, min: number, max: number): number {
  const parsed = typeof raw === "number" ? raw : Number.parseFloat(String(raw ?? ""));
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function parseBoolean(raw: string | boolean | null | undefined, fallback: boolean): boolean {
  if (typeof raw === "boolean") return raw;
  if (raw === null || raw === undefined) return fallback;
  const normalized = String(raw).trim().toLowerCase();
  if (normalized === "") return fallback;
  if (normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "on") return true;
  if (normalized === "false" || normalized === "0" || normalized === "no" || normalized === "off") return false;
  return fallback;
}

export function parseMessagesAttribute(raw: string | null | undefined): string[] {
  if (raw === null || raw === undefined) return [];
  const trimmed = String(raw).trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item ?? "").trim()).filter((item) => item.length > 0);
      }
    } catch {
      // Fall through to newline parsing for manually edited HTML attributes.
    }
  }
  return trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function parseHighlightWords(raw: string | null | undefined): string[] {
  if (raw === null || raw === undefined) return [];
  const seen = new Set<string>();
  const words: string[] = [];
  for (const part of String(raw).split(/[,\r\n]+/)) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      words.push(clean);
    }
  }
  return words;
}

export function parseAnimatedTextConfigFromDataset(
  attrs: Record<string, string | null | undefined>,
  defaults: AnimatedTextConfig = DEFAULT_ANIMATED_TEXT_CONFIG,
): AnimatedTextConfig {
  const hasMessagesAttr = Object.prototype.hasOwnProperty.call(attrs, "data-messages") && attrs["data-messages"] !== undefined && attrs["data-messages"] !== null;
  const messages = hasMessagesAttr ? parseMessagesAttribute(attrs["data-messages"]) : [...defaults.messages];

  const hasWordsAttr =
    Object.prototype.hasOwnProperty.call(attrs, "data-highlight-words") &&
    attrs["data-highlight-words"] !== undefined &&
    attrs["data-highlight-words"] !== null;
  const highlightWords = hasWordsAttr ? parseHighlightWords(attrs["data-highlight-words"]) : [...defaults.highlightWords];

  const rawType = String(attrs["data-animation-type"] ?? defaults.animationType).trim().toLowerCase();
  const animationType: AnimatedTextType =
    rawType === "typewriter-highlight" ? "typewriter-highlight" : "typewriter";

  const rawAlign = String(attrs["data-alignment"] ?? defaults.alignment).trim().toLowerCase();
  const alignment: AnimatedTextAlignment =
    rawAlign === "left" || rawAlign === "right" ? rawAlign : "center";

  return {
    messages,
    animationType,
    highlightEnabled: parseBoolean(attrs["data-highlight-enabled"], defaults.highlightEnabled),
    highlightWords,
    highlightColor: sanitizeHighlightColor(attrs["data-highlight-color"], defaults.highlightColor),
    typingSpeed: clampNumber(attrs["data-typing-speed"], defaults.typingSpeed, 20, 300),
    erasingSpeed: clampNumber(attrs["data-erasing-speed"], defaults.erasingSpeed, 10, 200),
    pauseDuration: clampNumber(attrs["data-pause-duration"], defaults.pauseDuration, 300, 8000),
    loop: parseBoolean(attrs["data-loop"], defaults.loop),
    alignment,
    cursor: parseBoolean(attrs["data-cursor"], defaults.cursor),
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function segmentHighlightedText(
  text: string,
  highlightWords: readonly string[],
  highlightEnabled: boolean,
): TextSegment[] {
  if (!text) return [];
  if (!highlightEnabled) return [{ text, highlighted: false }];

  const cleaned = [...new Set(highlightWords.map((w) => w.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );
  if (cleaned.length === 0) return [{ text, highlighted: false }];

  const pattern = new RegExp(`(${cleaned.map(escapeRegExp).join("|")})`, "giu");
  const segments: TextSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    const hit = match[0];
    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start), highlighted: false });
    }
    if (hit) {
      segments.push({ text: hit, highlighted: true });
    }
    lastIndex = start + hit.length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), highlighted: false });
  }

  return segments;
}

export function sliceHighlightedSegments(
  fullText: string,
  visibleChars: number,
  highlightWords: readonly string[],
  highlightEnabled: boolean,
): TextSegment[] {
  if (!fullText || visibleChars <= 0) return [];
  const fullSegments = segmentHighlightedText(fullText, highlightWords, highlightEnabled);
  const sliced: TextSegment[] = [];
  let remaining = Math.floor(visibleChars);

  for (const seg of fullSegments) {
    if (remaining <= 0) break;
    const codepoints = Array.from(seg.text);
    if (codepoints.length <= remaining) {
      sliced.push(seg);
      remaining -= codepoints.length;
    } else {
      sliced.push({
        text: codepoints.slice(0, remaining).join(""),
        highlighted: seg.highlighted,
      });
      remaining = 0;
    }
  }

  return sliced;
}

export function getLongestMessage(messages: readonly string[]): string {
  let longest = "";
  for (const msg of messages) {
    if (Array.from(msg).length > Array.from(longest).length) {
      longest = msg;
    }
  }
  return longest;
}

export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderSegmentsToNode(container: Element, segments: readonly TextSegment[]): void {
  const doc = container.ownerDocument;
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
  for (const seg of segments) {
    if (seg.highlighted) {
      const span = doc.createElement("span");
      span.className = "gosme-at-hl";
      span.appendChild(doc.createTextNode(seg.text));
      container.appendChild(span);
    } else {
      container.appendChild(doc.createTextNode(seg.text));
    }
  }
}

export function buildStaticAnimatedTextInnerHtml(config: AnimatedTextConfig): string {
  const messages = config.messages.filter((m) => m.trim().length > 0);
  const first = messages[0] ?? "";
  const longest = getLongestMessage(messages);
  const srText = messages.join(". ");
  const initialSegments = segmentHighlightedText(first, config.highlightWords, config.highlightEnabled)
    .map((seg) =>
      seg.highlighted
        ? `<span class="gosme-at-hl">${escapeHtml(seg.text)}</span>`
        : escapeHtml(seg.text),
    )
    .join("");

  const cursorHtml = config.cursor
    ? `<span class="gosme-at-cursor" data-gosme-at-cursor="1" aria-hidden="true"></span>`
    : "";

  return [
    `<span class="gosme-at-sr">${escapeHtml(srText)}</span>`,
    `<span class="gosme-at-stage" aria-hidden="true">`,
    `<span class="gosme-at-sizer">${escapeHtml(longest)}${config.cursor ? "\u2009" : ""}</span>`,
    `<span class="gosme-at-live"><span data-gosme-at-output="1">${initialSegments}</span>${cursorHtml}</span>`,
    `</span>`,
  ].join("");
}

const activeDestroyers = new WeakMap<HTMLElement, () => void>();

export function unmountAnimatedTextElement(el: HTMLElement): void {
  const existing = activeDestroyers.get(el);
  if (existing) {
    existing();
    activeDestroyers.delete(el);
  }
}

export function mountAnimatedTextElement(
  el: HTMLElement,
  configOverride?: Partial<AnimatedTextConfig>,
): AnimatedTextHandle {
  // Always cancel any existing instance attached to this node first (prevents duplicate timers).
  unmountAnimatedTextElement(el);

  const attrs: Record<string, string | null | undefined> = {
    "data-messages": el.getAttribute("data-messages"),
    "data-animation-type": el.getAttribute("data-animation-type"),
    "data-highlight-enabled": el.getAttribute("data-highlight-enabled"),
    "data-highlight-words": el.getAttribute("data-highlight-words"),
    "data-highlight-color": el.getAttribute("data-highlight-color"),
    "data-typing-speed": el.getAttribute("data-typing-speed"),
    "data-erasing-speed": el.getAttribute("data-erasing-speed"),
    "data-pause-duration": el.getAttribute("data-pause-duration"),
    "data-loop": el.getAttribute("data-loop"),
    "data-alignment": el.getAttribute("data-alignment"),
    "data-cursor": el.getAttribute("data-cursor"),
  };

  const baseConfig = parseAnimatedTextConfigFromDataset(attrs);
  const config: AnimatedTextConfig = {
    ...baseConfig,
    ...configOverride,
    highlightColor: sanitizeHighlightColor(configOverride?.highlightColor ?? baseConfig.highlightColor),
  };

  el.classList.add("gosme-at-root");
  el.style.setProperty("--gosme-at-accent", config.highlightColor);
  el.style.textAlign = config.alignment;

  const doc = el.ownerDocument;
  const win = doc.defaultView ?? (typeof window !== "undefined" ? window : null);

  let srEl = el.querySelector<HTMLElement>(".gosme-at-sr");
  let stageEl = el.querySelector<HTMLElement>(".gosme-at-stage");
  let sizerEl = el.querySelector<HTMLElement>(".gosme-at-sizer");
  let outputEl = el.querySelector<HTMLElement>("[data-gosme-at-output]");
  let cursorEl = el.querySelector<HTMLElement>("[data-gosme-at-cursor]");

  if (!stageEl || !outputEl || !sizerEl || !srEl) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
    srEl = doc.createElement("span");
    srEl.className = "gosme-at-sr";

    stageEl = doc.createElement("span");
    stageEl.className = "gosme-at-stage";
    stageEl.setAttribute("aria-hidden", "true");

    sizerEl = doc.createElement("span");
    sizerEl.className = "gosme-at-sizer";

    const liveEl = doc.createElement("span");
    liveEl.className = "gosme-at-live";

    outputEl = doc.createElement("span");
    outputEl.setAttribute("data-gosme-at-output", "1");
    liveEl.appendChild(outputEl);

    cursorEl = doc.createElement("span");
    cursorEl.className = "gosme-at-cursor";
    cursorEl.setAttribute("data-gosme-at-cursor", "1");
    cursorEl.setAttribute("aria-hidden", "true");
    liveEl.appendChild(cursorEl);

    stageEl.appendChild(sizerEl);
    stageEl.appendChild(liveEl);
    el.appendChild(srEl);
    el.appendChild(stageEl);
  }

  const messages = config.messages.filter((m) => m.trim().length > 0);
  srEl.textContent = messages.join(". ");
  sizerEl.textContent = `${getLongestMessage(messages)}${config.cursor ? "\u2009" : ""}`;

  let timerId: number | null = null;
  let destroyed = false;
  let paused = false;
  let msgIdx = 0;
  let charCount = 0;
  let phase: "typing" | "pausing" | "erasing" | "gap" | "done" = "typing";

  const mediaQuery = win?.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
  let prefersReduced = Boolean(mediaQuery?.matches);

  const clearTimer = () => {
    if (timerId !== null && win) {
      win.clearTimeout(timerId);
    }
    timerId = null;
  };

  const setCursorVisible = (visible: boolean) => {
    if (cursorEl) {
      cursorEl.style.display = visible && config.cursor ? "inline-block" : "none";
    }
  };

  const renderStaticFirst = () => {
    clearTimer();
    const first = messages[0] ?? "";
    renderSegmentsToNode(
      outputEl!,
      segmentHighlightedText(first, config.highlightWords, config.highlightEnabled),
    );
    setCursorVisible(false);
  };

  if (messages.length === 0) {
    renderSegmentsToNode(outputEl, []);
    setCursorVisible(false);
    const noopHandle: AnimatedTextHandle = {
      destroy: () => {
        destroyed = true;
        clearTimer();
        activeDestroyers.delete(el);
      },
      pause: () => {
        paused = true;
      },
      resume: () => {
        paused = false;
      },
      isPaused: () => paused,
    };
    activeDestroyers.set(el, noopHandle.destroy);
    return noopHandle;
  }

  const schedule = (ms: number) => {
    clearTimer();
    if (destroyed || paused || prefersReduced || !win) return;
    timerId = win.setTimeout(tick, ms);
  };

  const tick = () => {
    timerId = null;
    if (destroyed || paused || prefersReduced || !el.isConnected) {
      if (!el.isConnected) destroy();
      return;
    }

    const currentMsg = messages[msgIdx] ?? "";
    const totalChars = Array.from(currentMsg).length;

    if (phase === "typing") {
      charCount += 1;
      renderSegmentsToNode(
        outputEl!,
        sliceHighlightedSegments(currentMsg, charCount, config.highlightWords, config.highlightEnabled),
      );
      setCursorVisible(true);
      if (charCount >= totalChars) {
        if (!config.loop && msgIdx === messages.length - 1) {
          phase = "done";
          setCursorVisible(false);
          return;
        }
        phase = "pausing";
        schedule(config.pauseDuration);
      } else {
        schedule(config.typingSpeed);
      }
      return;
    }

    if (phase === "pausing") {
      phase = "erasing";
      schedule(config.erasingSpeed);
      return;
    }

    if (phase === "erasing") {
      charCount = Math.max(0, charCount - 1);
      renderSegmentsToNode(
        outputEl!,
        sliceHighlightedSegments(currentMsg, charCount, config.highlightWords, config.highlightEnabled),
      );
      setCursorVisible(true);
      if (charCount <= 0) {
        phase = "gap";
        schedule(260);
      } else {
        schedule(config.erasingSpeed);
      }
      return;
    }

    if (phase === "gap") {
      msgIdx = (msgIdx + 1) % messages.length;
      charCount = 0;
      phase = "typing";
      schedule(config.typingSpeed);
    }
  };

  const startOrStopForMotion = () => {
    if (destroyed) return;
    if (prefersReduced) {
      renderStaticFirst();
      return;
    }
    if (paused || phase === "done") return;
    setCursorVisible(true);
    schedule(config.typingSpeed);
  };

  const onMotionChange = (event: MediaQueryListEvent) => {
    prefersReduced = event.matches;
    if (prefersReduced) {
      renderStaticFirst();
    } else if (!paused) {
      msgIdx = 0;
      charCount = 0;
      phase = "typing";
      renderSegmentsToNode(outputEl!, []);
      startOrStopForMotion();
    }
  };

  if (mediaQuery?.addEventListener) {
    mediaQuery.addEventListener("change", onMotionChange);
  }

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    clearTimer();
    if (mediaQuery?.removeEventListener) {
      mediaQuery.removeEventListener("change", onMotionChange);
    }
    activeDestroyers.delete(el);
  };

  activeDestroyers.set(el, destroy);

  if (prefersReduced) {
    renderStaticFirst();
  } else {
    renderSegmentsToNode(outputEl, []);
    setCursorVisible(true);
    schedule(180);
  }

  return {
    destroy,
    pause: () => {
      paused = true;
      clearTimer();
      setCursorVisible(false);
    },
    resume: () => {
      if (destroyed || prefersReduced || phase === "done") return;
      if (!paused) return;
      paused = false;
      setCursorVisible(true);
      schedule(config.typingSpeed);
    },
    isPaused: () => paused,
  };
}

export function syncAnimatedTextInDocument(doc: Document): void {
  const nodes = doc.querySelectorAll<HTMLElement>('[data-gosme-animated-text="1"]');
  nodes.forEach((node) => {
    mountAnimatedTextElement(node);
  });
}

export function cleanupAnimatedTextInDocument(doc: Document): void {
  const nodes = doc.querySelectorAll<HTMLElement>('[data-gosme-animated-text="1"]');
  nodes.forEach((node) => {
    unmountAnimatedTextElement(node);
  });
}

export const ANIMATED_TEXT_STANDALONE_CSS = `
.gosme-at-root{position:relative;display:block;max-width:100%;box-sizing:border-box;overflow-wrap:break-word;word-wrap:break-word;--gosme-at-accent:#2de3b8}
.gosme-at-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.gosme-at-stage{display:inline-grid;grid-template-areas:"slot";align-items:baseline;max-width:100%;min-height:1.4em}
.gosme-at-sizer,.gosme-at-live{grid-area:slot;max-width:100%;white-space:normal;overflow-wrap:break-word}
.gosme-at-sizer{visibility:hidden;pointer-events:none;user-select:none}
.gosme-at-hl{color:var(--gosme-at-accent,#2de3b8);text-shadow:0 0 18px color-mix(in srgb,var(--gosme-at-accent,#2de3b8) 42%,transparent);text-decoration-line:underline;text-decoration-thickness:2px;text-underline-offset:4px;text-decoration-color:color-mix(in srgb,var(--gosme-at-accent,#2de3b8) 55%,transparent)}
.gosme-at-cursor{display:inline-block;width:2px;height:1.05em;margin-left:3px;vertical-align:-0.14em;border-radius:2px;background:var(--gosme-at-accent,#2de3b8);box-shadow:0 0 10px color-mix(in srgb,var(--gosme-at-accent,#2de3b8) 60%,transparent)}
@keyframes gosme-at-blink{0%,45%{opacity:1}55%,100%{opacity:0.12}}
@media (prefers-reduced-motion:no-preference){.gosme-at-cursor{animation:gosme-at-blink 1.05s ease-in-out infinite}}
@media (prefers-reduced-motion:reduce){.gosme-at-cursor{display:none !important}}
`.trim();

export const ANIMATED_TEXT_STANDALONE_JS = `
(function(){
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__gosmeAnimatedTextRuntimeLoaded) return;
  window.__gosmeAnimatedTextRuntimeLoaded = true;
  var HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  var FUNC_RE = /^(?:rgba?|hsla?)\\(\\s*[0-9.%\\s,/+-]+\\)$/i;
  var timers = new WeakMap();
  function safeColor(v){ v = String(v || '').trim(); return (HEX_RE.test(v) || FUNC_RE.test(v)) ? v : '#2de3b8'; }
  function clamp(v, fb, min, max){ var n = parseFloat(String(v == null ? '' : v)); if (!isFinite(n)) return fb; return Math.min(max, Math.max(min, Math.round(n))); }
  function boolVal(v, fb){ if (v == null || v === '') return fb; var s = String(v).trim().toLowerCase(); if (s === 'true' || s === '1' || s === 'yes' || s === 'on') return true; if (s === 'false' || s === '0' || s === 'no' || s === 'off') return false; return fb; }
  function parseMsgs(raw){
    var s = String(raw || '').trim(); if (!s) return [];
    if (s.charAt(0) === '[') { try { var arr = JSON.parse(s); if (Array.isArray(arr)) return arr.map(function(x){ return String(x || '').trim(); }).filter(Boolean); } catch (e) {} }
    return s.split(/\\r?\\n/).map(function(x){ return x.trim(); }).filter(Boolean);
  }
  function parseWords(raw){
    var out = [], seen = {};
    String(raw || '').split(/[,\\r\\n]+/).forEach(function(p){ var w = p.trim(); var k = w.toLowerCase(); if (w && !seen[k]) { seen[k] = true; out.push(w); } });
    return out;
  }
  function escRe(s){ return s.replace(/[.*+?^$\{}()|[\\]\\\\]/g, '\\\\$&'); }
  function segment(text, words, enabled){
    if (!text) return [];
    if (!enabled || !words.length) return [{ t: text, h: false }];
    var sorted = words.slice().sort(function(a, b){ return b.length - a.length; });
    var re = new RegExp('(' + sorted.map(escRe).join('|') + ')', 'gi');
    var res = [], last = 0, m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) res.push({ t: text.slice(last, m.index), h: false });
      res.push({ t: m[0], h: true });
      last = m.index + m[0].length;
      if (m[0].length === 0) break;
    }
    if (last < text.length) res.push({ t: text.slice(last), h: false });
    return res;
  }
  function sliceSegs(text, count, words, enabled){
    var segs = segment(text, words, enabled), out = [], rem = Math.floor(count);
    for (var i = 0; i < segs.length && rem > 0; i++) {
      var chars = Array.from(segs[i].t);
      if (chars.length <= rem) { out.push(segs[i]); rem -= chars.length; }
      else { out.push({ t: chars.slice(0, rem).join(''), h: segs[i].h }); rem = 0; }
    }
    return out;
  }
  function renderSegs(node, segs){
    while (node.firstChild) node.removeChild(node.firstChild);
    for (var i = 0; i < segs.length; i++) {
      if (segs[i].h) {
        var sp = document.createElement('span');
        sp.className = 'gosme-at-hl';
        sp.appendChild(document.createTextNode(segs[i].t));
        node.appendChild(sp);
      } else {
        node.appendChild(document.createTextNode(segs[i].t));
      }
    }
  }
  function mount(el){
    var prev = timers.get(el);
    if (prev) { window.clearTimeout(prev); timers.delete(el); }
    var msgs = parseMsgs(el.getAttribute('data-messages'));
    var hlEnabled = boolVal(el.getAttribute('data-highlight-enabled'), true);
    var hlWords = parseWords(el.getAttribute('data-highlight-words'));
    var color = safeColor(el.getAttribute('data-highlight-color'));
    var typeMs = clamp(el.getAttribute('data-typing-speed'), 70, 20, 300);
    var eraseMs = clamp(el.getAttribute('data-erasing-speed'), 35, 10, 200);
    var pauseMs = clamp(el.getAttribute('data-pause-duration'), 1500, 300, 8000);
    var loop = boolVal(el.getAttribute('data-loop'), true);
    var align = String(el.getAttribute('data-alignment') || 'center').toLowerCase();
    var showCursor = boolVal(el.getAttribute('data-cursor'), true);
    el.classList.add('gosme-at-root');
    el.style.setProperty('--gosme-at-accent', color);
    el.style.textAlign = (align === 'left' || align === 'right') ? align : 'center';
    var sr = el.querySelector('.gosme-at-sr');
    var stage = el.querySelector('.gosme-at-stage');
    var sizer = el.querySelector('.gosme-at-sizer');
    var output = el.querySelector('[data-gosme-at-output]');
    var cursor = el.querySelector('[data-gosme-at-cursor]');
    if (!sr || !stage || !sizer || !output) {
      while (el.firstChild) el.removeChild(el.firstChild);
      sr = document.createElement('span'); sr.className = 'gosme-at-sr';
      stage = document.createElement('span'); stage.className = 'gosme-at-stage'; stage.setAttribute('aria-hidden', 'true');
      sizer = document.createElement('span'); sizer.className = 'gosme-at-sizer';
      var live = document.createElement('span'); live.className = 'gosme-at-live';
      output = document.createElement('span'); output.setAttribute('data-gosme-at-output', '1');
      cursor = document.createElement('span'); cursor.className = 'gosme-at-cursor'; cursor.setAttribute('data-gosme-at-cursor', '1'); cursor.setAttribute('aria-hidden', 'true');
      live.appendChild(output); live.appendChild(cursor);
      stage.appendChild(sizer); stage.appendChild(live);
      el.appendChild(sr); el.appendChild(stage);
    }
    var longest = '';
    for (var i = 0; i < msgs.length; i++) { if (Array.from(msgs[i]).length > Array.from(longest).length) longest = msgs[i]; }
    sr.textContent = msgs.join('. ');
    sizer.textContent = longest + (showCursor ? '\\u2009' : '');
    if (!msgs.length) { renderSegs(output, []); if (cursor) cursor.style.display = 'none'; return; }
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { renderSegs(output, segment(msgs[0], hlWords, hlEnabled)); if (cursor) cursor.style.display = 'none'; return; }
    var idx = 0, ch = 0, phase = 'typing';
    function setCursor(on){ if (cursor) cursor.style.display = (on && showCursor) ? 'inline-block' : 'none'; }
    function step(){
      timers.delete(el);
      if (!el.isConnected) return;
      var m = msgs[idx] || '', total = Array.from(m).length;
      if (phase === 'typing') {
        ch++; renderSegs(output, sliceSegs(m, ch, hlWords, hlEnabled)); setCursor(true);
        if (ch >= total) {
          if (!loop && idx === msgs.length - 1) { setCursor(false); return; }
          phase = 'pausing'; timers.set(el, window.setTimeout(step, pauseMs));
        } else { timers.set(el, window.setTimeout(step, typeMs)); }
      } else if (phase === 'pausing') {
        phase = 'erasing'; timers.set(el, window.setTimeout(step, eraseMs));
      } else if (phase === 'erasing') {
        ch = Math.max(0, ch - 1); renderSegs(output, sliceSegs(m, ch, hlWords, hlEnabled)); setCursor(true);
        if (ch <= 0) { phase = 'gap'; timers.set(el, window.setTimeout(step, 260)); }
        else { timers.set(el, window.setTimeout(step, eraseMs)); }
      } else {
        idx = (idx + 1) % msgs.length; ch = 0; phase = 'typing'; timers.set(el, window.setTimeout(step, typeMs));
      }
    }
    renderSegs(output, []);
    setCursor(true);
    timers.set(el, window.setTimeout(step, 180));
  }
  function boot(){
    var nodes = document.querySelectorAll('[data-gosme-animated-text="1"]');
    for (var i = 0; i < nodes.length; i++) mount(nodes[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
`.trim();

export function injectAnimatedTextRuntimeIntoHtml(fullHtml: string): string {
  if (!fullHtml.includes("data-gosme-animated-text")) {
    return fullHtml;
  }
  if (fullHtml.includes('data-gosme-at-runtime="1"')) {
    return fullHtml;
  }

  let output = fullHtml;
  const styleTag = `<style data-gosme-at-style="1">\n${ANIMATED_TEXT_STANDALONE_CSS}\n</style>`;
  const scriptTag = `<script data-gosme-at-runtime="1">\n${ANIMATED_TEXT_STANDALONE_JS}\n</script>`;

  if (!output.includes('data-gosme-at-style="1"')) {
    if (/<\/head>/i.test(output)) {
      output = output.replace(/<\/head>/i, `${styleTag}\n</head>`);
    } else {
      output = `${styleTag}\n${output}`;
    }
  }

  if (/<\/body>/i.test(output)) {
    output = output.replace(/<\/body>/i, `${scriptTag}\n</body>`);
  } else {
    output = `${output}\n${scriptTag}`;
  }

  return output;
}
