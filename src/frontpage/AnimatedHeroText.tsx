import { Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_ANIMATED_TEXT_CONFIG,
  HOMEPAGE_ANIMATED_MESSAGES,
  HOMEPAGE_HIGHLIGHT_WORDS,
  getLongestMessage,
  segmentHighlightedText,
  sliceHighlightedSegments,
} from "../lib/animatedTextRuntime.ts";

const MESSAGES = [...HOMEPAGE_ANIMATED_MESSAGES];
const HIGHLIGHT_WORDS = [...HOMEPAGE_HIGHLIGHT_WORDS];
const TYPING_MS = DEFAULT_ANIMATED_TEXT_CONFIG.typingSpeed;
const ERASING_MS = DEFAULT_ANIMATED_TEXT_CONFIG.erasingSpeed;
const PAUSE_MS = DEFAULT_ANIMATED_TEXT_CONFIG.pauseDuration;
const GAP_MS = 260;

type Phase = "typing" | "pausing" | "erasing" | "gap";

export function AnimatedHeroText() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [paused, setPaused] = useState(false);
  const [msgIndex, setMsgIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || paused || MESSAGES.length === 0) return;
    const activeMessage = MESSAGES[msgIndex] ?? "";
    const totalChars = Array.from(activeMessage).length;

    let delay = TYPING_MS;
    if (phase === "pausing") delay = PAUSE_MS;
    else if (phase === "erasing") delay = ERASING_MS;
    else if (phase === "gap") delay = GAP_MS;

    const timer = window.setTimeout(() => {
      if (phase === "typing") {
        if (charCount + 1 >= totalChars) {
          setCharCount(totalChars);
          setPhase("pausing");
        } else {
          setCharCount((c) => c + 1);
        }
      } else if (phase === "pausing") {
        setPhase("erasing");
      } else if (phase === "erasing") {
        if (charCount <= 1) {
          setCharCount(0);
          setPhase("gap");
        } else {
          setCharCount((c) => c - 1);
        }
      } else {
        setMsgIndex((i) => (i + 1) % MESSAGES.length);
        setCharCount(0);
        setPhase("typing");
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion, paused, msgIndex, charCount, phase]);

  const longestMessage = useMemo(() => getLongestMessage(MESSAGES), []);

  const visibleSegments = useMemo(() => {
    if (prefersReducedMotion) {
      return segmentHighlightedText(MESSAGES[0] ?? "", HIGHLIGHT_WORDS, true);
    }
    return sliceHighlightedSegments(MESSAGES[msgIndex] ?? "", charCount, HIGHLIGHT_WORDS, true);
  }, [prefersReducedMotion, msgIndex, charCount]);

  return (
    <div className="gosme-hero-animated-wrap" data-testid="gosme-hero-animated-text">
      <span className="sr-only">
        Bina Laman Web Percuma anda dalam 5 minit. Percuma Sub Domain untuk Perniagaan Anda.
      </span>
      <p className="gosme-hero-animated-line" aria-hidden="true">
        <span className="gosme-at-stage">
          <span className="gosme-at-sizer">{longestMessage}{"\u2009"}</span>
          <span className="gosme-at-live">
            {visibleSegments.map((seg, i) =>
              seg.highlighted ? (
                <span key={`${msgIndex}-${i}`} className="gosme-at-hl">
                  {seg.text}
                </span>
              ) : (
                <span key={`${msgIndex}-${i}`}>{seg.text}</span>
              ),
            )}
            {!prefersReducedMotion && !paused && <span className="gosme-at-cursor" aria-hidden="true" />}
          </span>
        </span>
      </p>
      {!prefersReducedMotion && (
        <button
          type="button"
          className="gosme-at-toggle"
          onClick={() => setPaused((prev) => !prev)}
          aria-label={paused ? "Mainkan animasi teks" : "Jeda animasi teks"}
          title={paused ? "Mainkan animasi teks" : "Jeda animasi teks"}
        >
          {paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
