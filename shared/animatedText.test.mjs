import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ANIMATED_TEXT_STANDALONE_CSS,
  ANIMATED_TEXT_STANDALONE_JS,
  DEFAULT_ANIMATED_TEXT_CONFIG,
  HOMEPAGE_ANIMATED_MESSAGES,
  HOMEPAGE_HIGHLIGHT_WORDS,
  buildStaticAnimatedTextInnerHtml,
  getLongestMessage,
  injectAnimatedTextRuntimeIntoHtml,
  mountAnimatedTextElement,
  parseAnimatedTextConfigFromDataset,
  parseHighlightWords,
  parseMessagesAttribute,
  sanitizeHighlightColor,
  segmentHighlightedText,
  sliceHighlightedSegments,
} from "../src/lib/animatedTextRuntime.ts";

test("approved homepage messages and highlight words match owner directive verbatim", () => {
  assert.deepEqual([...HOMEPAGE_ANIMATED_MESSAGES], [
    "Bina Laman Web Percuma anda dalam 5 minit",
    "Percuma Sub Domain untuk Perniagaan Anda",
  ]);
  assert.deepEqual([...HOMEPAGE_HIGHLIGHT_WORDS], ["Percuma", "5 minit", "Sub Domain"]);
  assert.equal(DEFAULT_ANIMATED_TEXT_CONFIG.typingSpeed, 70);
  assert.equal(DEFAULT_ANIMATED_TEXT_CONFIG.erasingSpeed, 35);
  assert.equal(DEFAULT_ANIMATED_TEXT_CONFIG.pauseDuration, 1500);
  assert.equal(DEFAULT_ANIMATED_TEXT_CONFIG.loop, true);
  assert.equal(DEFAULT_ANIMATED_TEXT_CONFIG.alignment, "center");
  assert.equal(DEFAULT_ANIMATED_TEXT_CONFIG.cursor, true);
  assert.equal(
    getLongestMessage(HOMEPAGE_ANIMATED_MESSAGES),
    "Bina Laman Web Percuma anda dalam 5 minit",
  );
});

test("segmentHighlightedText and sliceHighlightedSegments handle phrases, case, and unicode", () => {
  const segs = segmentHighlightedText(
    "Bina Laman Web Percuma anda dalam 5 minit",
    ["Percuma", "5 minit", "Sub Domain"],
    true,
  );
  assert.deepEqual(segs, [
    { text: "Bina Laman Web ", highlighted: false },
    { text: "Percuma", highlighted: true },
    { text: " anda dalam ", highlighted: false },
    { text: "5 minit", highlighted: true },
  ]);

  const partial = sliceHighlightedSegments(
    "Percuma Sub Domain ✨",
    11,
    ["Percuma", "Sub Domain"],
    true,
  );
  assert.deepEqual(partial, [
    { text: "Percuma", highlighted: true },
    { text: " ", highlighted: false },
    { text: "Sub", highlighted: true },
  ]);

  const disabled = segmentHighlightedText("Percuma 5 minit", ["Percuma"], false);
  assert.deepEqual(disabled, [{ text: "Percuma 5 minit", highlighted: false }]);
});

test("config parsing, clamping, and XSS-safe color sanitization", () => {
  assert.equal(sanitizeHighlightColor("#00d4a4"), "#00d4a4");
  assert.equal(sanitizeHighlightColor("rgba(0, 212, 164, 0.9)"), "rgba(0, 212, 164, 0.9)");
  assert.equal(sanitizeHighlightColor("red; background:url(javascript:alert(1))"), "#2de3b8");

  assert.deepEqual(parseMessagesAttribute('["Satu", "", "  Dua  "]'), ["Satu", "Dua"]);
  assert.deepEqual(parseMessagesAttribute("Pertama\n\nKedua"), ["Pertama", "Kedua"]);
  assert.deepEqual(parseMessagesAttribute(""), []);

  assert.deepEqual(parseHighlightWords("Percuma, 5 minit, percuma, Sub Domain"), [
    "Percuma",
    "5 minit",
    "Sub Domain",
  ]);

  const cfg = parseAnimatedTextConfigFromDataset({
    "data-messages": '["Hello"]',
    "data-highlight-enabled": "false",
    "data-highlight-color": "evil()",
    "data-typing-speed": "5",
    "data-erasing-speed": "999",
    "data-pause-duration": "100",
    "data-loop": "false",
    "data-alignment": "left",
    "data-cursor": "0",
  });
  assert.deepEqual(cfg.messages, ["Hello"]);
  assert.equal(cfg.highlightEnabled, false);
  assert.equal(cfg.highlightColor, "#2de3b8");
  assert.equal(cfg.typingSpeed, 20);
  assert.equal(cfg.erasingSpeed, 200);
  assert.equal(cfg.pauseDuration, 300);
  assert.equal(cfg.loop, false);
  assert.equal(cfg.alignment, "left");
  assert.equal(cfg.cursor, false);
});

test("static HTML builder escapes untrusted characters safely", () => {
  const html = buildStaticAnimatedTextInnerHtml({
    ...DEFAULT_ANIMATED_TEXT_CONFIG,
    messages: ['<script>alert("x")</script> Percuma'],
    highlightWords: ["Percuma"],
  });
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes('<span class="gosme-at-hl">Percuma</span>'));
});

test("standalone HTML injector is conditional, idempotent, and JS parses cleanly", () => {
  assert.doesNotThrow(() => new Function(ANIMATED_TEXT_STANDALONE_JS));
  assert.match(ANIMATED_TEXT_STANDALONE_CSS, /prefers-reduced-motion:\s*no-preference/);
  assert.match(ANIMATED_TEXT_STANDALONE_CSS, /prefers-reduced-motion:\s*reduce/);

  const plain = "<!doctype html><html><head></head><body><p>Biasa</p></body></html>";
  assert.equal(injectAnimatedTextRuntimeIntoHtml(plain), plain);

  const withComp =
    '<!doctype html><html><head></head><body><div data-gosme-animated-text="1"></div></body></html>';
  const once = injectAnimatedTextRuntimeIntoHtml(withComp);
  assert.ok(once.includes('data-gosme-at-style="1"'));
  assert.ok(once.includes('data-gosme-at-runtime="1"'));

  const twice = injectAnimatedTextRuntimeIntoHtml(once);
  assert.equal(twice, once);
  assert.equal(twice.match(/data-gosme-at-runtime="1"/g)?.length, 1);
});

function createFakeDom(reducedMotion = false) {
  let nextTimerId = 1;
  const timers = new Map();
  const mqListeners = new Set();

  const fakeWin = {
    setTimeout(fn, ms) {
      const id = nextTimerId++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    matchMedia() {
      return {
        matches: reducedMotion,
        addEventListener(_, cb) {
          mqListeners.add(cb);
        },
        removeEventListener(_, cb) {
          mqListeners.delete(cb);
        },
      };
    },
    runNext() {
      const first = timers.entries().next();
      if (first.done) return false;
      const [id, entry] = first.value;
      timers.delete(id);
      entry.fn();
      return true;
    },
    timerCount() {
      return timers.size;
    },
  };

  function makeNode(tag) {
    const attrs = new Map();
    const classes = new Set();
    const node = {
      tagName: tag.toUpperCase(),
      isConnected: true,
      ownerDocument: fakeDoc,
      children: [],
      firstChild: null,
      className: "",
      textContent: "",
      style: {
        display: "",
        textAlign: "",
        vars: new Map(),
        setProperty(k, v) {
          this.vars.set(k, v);
        },
      },
      classList: {
        add(c) {
          classes.add(c);
        },
        has(c) {
          return classes.has(c);
        },
      },
      getAttribute(k) {
        return attrs.has(k) ? attrs.get(k) : null;
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
      },
      appendChild(child) {
        node.children.push(child);
        node.firstChild = node.children[0] ?? null;
        return child;
      },
      removeChild(child) {
        const idx = node.children.indexOf(child);
        if (idx >= 0) node.children.splice(idx, 1);
        node.firstChild = node.children[0] ?? null;
        return child;
      },
      querySelector(sel) {
        if (sel === ".gosme-at-sr") return node._sr ?? null;
        if (sel === ".gosme-at-stage") return node._stage ?? null;
        if (sel === ".gosme-at-sizer") return node._sizer ?? null;
        if (sel === "[data-gosme-at-output]") return node._output ?? null;
        if (sel === "[data-gosme-at-cursor]") return node._cursor ?? null;
        return null;
      },
      renderedText() {
        if (node.tagName === "#TEXT") return node.nodeValue;
        return node.children.map((c) => (c.renderedText ? c.renderedText() : c.nodeValue ?? "")).join("");
      },
    };
    return node;
  }

  const fakeDoc = {
    defaultView: fakeWin,
    createElement: (tag) => makeNode(tag),
    createTextNode: (value) => ({ tagName: "#TEXT", nodeValue: String(value) }),
  };

  function makeAnimatedEl(attrObj) {
    const el = makeNode("div");
    for (const [k, v] of Object.entries(attrObj)) {
      el.setAttribute(k, v);
    }
    el._sr = makeNode("span");
    el._stage = makeNode("span");
    el._sizer = makeNode("span");
    el._output = makeNode("span");
    el._cursor = makeNode("span");
    return el;
  }

  return { fakeWin, makeAnimatedEl };
}

test("runtime respects reduced motion, empty messages, loop=false, multiple instances, and destroy", () => {
  // 1. Reduced motion renders static first message with zero timers.
  {
    const { fakeWin, makeAnimatedEl } = createFakeDom(true);
    const el = makeAnimatedEl({
      "data-messages": '["Bina Laman Web Percuma", "Percuma Sub Domain"]',
      "data-highlight-words": "Percuma",
    });
    const handle = mountAnimatedTextElement(el);
    assert.equal(el._output.renderedText(), "Bina Laman Web Percuma");
    assert.equal(el._cursor.style.display, "none");
    assert.equal(fakeWin.timerCount(), 0);
    handle.destroy();
  }

  // 2. Empty messages safe with zero timers.
  {
    const { fakeWin, makeAnimatedEl } = createFakeDom(false);
    const el = makeAnimatedEl({ "data-messages": "[]" });
    const handle = mountAnimatedTextElement(el);
    assert.equal(el._output.renderedText(), "");
    assert.equal(fakeWin.timerCount(), 0);
    handle.destroy();
  }

  // 3. loop=false types through and stops cleanly on last message.
  {
    const { fakeWin, makeAnimatedEl } = createFakeDom(false);
    const el = makeAnimatedEl({
      "data-messages": '["Hi", "Go"]',
      "data-typing-speed": "20",
      "data-erasing-speed": "10",
      "data-pause-duration": "300",
      "data-loop": "false",
    });
    const handle = mountAnimatedTextElement(el);
    let steps = 0;
    while (fakeWin.runNext() && steps < 40) steps += 1;
    assert.equal(el._output.renderedText(), "Go");
    assert.equal(el._cursor.style.display, "none");
    assert.equal(fakeWin.timerCount(), 0);
    handle.destroy();
  }

  // 4. Two independent instances + re-mount cancels old timer + destroy clears timers.
  {
    const { fakeWin, makeAnimatedEl } = createFakeDom(false);
    const el1 = makeAnimatedEl({ "data-messages": '["Satu"]' });
    const el2 = makeAnimatedEl({ "data-messages": '["Dua"]' });
    const h1 = mountAnimatedTextElement(el1);
    const h2 = mountAnimatedTextElement(el2);
    assert.equal(fakeWin.timerCount(), 2);
    // Re-mounting el1 must NOT stack timers (still 2 active timers total).
    const h1b = mountAnimatedTextElement(el1);
    assert.equal(fakeWin.timerCount(), 2);
    h1.destroy();
    h1b.destroy();
    assert.equal(fakeWin.timerCount(), 1);
    h2.destroy();
    assert.equal(fakeWin.timerCount(), 0);
  }
});
