<?php

namespace App\Support\GrapesEditor;

/**
 * Injects the lightweight standalone Animated Text CSS/JS runtime into rendered
 * or published HTML documents ONLY when a `data-gosme-animated-text` component
 * is present. Idempotent and has zero dependency on GrapesJS.
 */
final class AnimatedTextRuntimeInjector
{
    public const MARKER_ATTR = 'data-gosme-animated-text';

    public const RUNTIME_MARKER = 'data-gosme-at-runtime="1"';

    public const STYLE_MARKER = 'data-gosme-at-style="1"';

    public static function injectIfNeeded(string $html): string
    {
        if (! str_contains($html, self::MARKER_ATTR)) {
            return $html;
        }

        if (str_contains($html, self::RUNTIME_MARKER)) {
            return $html;
        }

        $output = $html;
        $styleTag = '<style '.self::STYLE_MARKER.">\n".self::standaloneCss()."\n</style>";
        $scriptTag = '<script '.self::RUNTIME_MARKER.">\n".self::standaloneJs()."\n</script>";

        if (! str_contains($output, self::STYLE_MARKER)) {
            if (preg_match('/<\/head>/i', $output) === 1) {
                $output = (string) preg_replace('/<\/head>/i', $styleTag."\n</head>", $output, 1);
            } else {
                $output = $styleTag."\n".$output;
            }
        }

        if (preg_match('/<\/body>/i', $output) === 1) {
            $output = (string) preg_replace('/<\/body>/i', $scriptTag."\n</body>", $output, 1);
        } else {
            $output .= "\n".$scriptTag;
        }

        return $output;
    }

    public static function standaloneCss(): string
    {
        return <<<'CSS'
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
CSS;
    }

    public static function standaloneJs(): string
    {
        return <<<'JS'
(function(){
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__gosmeAnimatedTextRuntimeLoaded) return;
  window.__gosmeAnimatedTextRuntimeLoaded = true;
  var HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  var FUNC_RE = /^(?:rgba?|hsla?)\(\s*[0-9.%\s,/+-]+\)$/i;
  var timers = new WeakMap();
  function safeColor(v){ v = String(v || '').trim(); return (HEX_RE.test(v) || FUNC_RE.test(v)) ? v : '#2de3b8'; }
  function clamp(v, fb, min, max){ var n = parseFloat(String(v == null ? '' : v)); if (!isFinite(n)) return fb; return Math.min(max, Math.max(min, Math.round(n))); }
  function boolVal(v, fb){ if (v == null || v === '') return fb; var s = String(v).trim().toLowerCase(); if (s === 'true' || s === '1' || s === 'yes' || s === 'on') return true; if (s === 'false' || s === '0' || s === 'no' || s === 'off') return false; return fb; }
  function parseMsgs(raw){
    var s = String(raw || '').trim(); if (!s) return [];
    if (s.charAt(0) === '[') { try { var arr = JSON.parse(s); if (Array.isArray(arr)) return arr.map(function(x){ return String(x || '').trim(); }).filter(Boolean); } catch (e) {} }
    return s.split(/\r?\n/).map(function(x){ return x.trim(); }).filter(Boolean);
  }
  function parseWords(raw){
    var out = [], seen = {};
    String(raw || '').split(/[,\r\n]+/).forEach(function(p){ var w = p.trim(); var k = w.toLowerCase(); if (w && !seen[k]) { seen[k] = true; out.push(w); } });
    return out;
  }
  function escRe(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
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
    sizer.textContent = longest + (showCursor ? '\u2009' : '');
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
JS;
    }
}
