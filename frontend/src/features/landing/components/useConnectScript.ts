import { useCallback, useEffect, useRef, useState } from 'react';
import { CONNECT } from '../content';

const CHAR_MS = 28;
/** Pause on the finished chat before it restarts by itself. */
const LOOP_PAUSE_MS = 4000;

/** Start time (ms) of each beat in the scripted chat. Rows fade in by CSS transition delay. */
export const AT = {
  chip: 300,
  userOne: 900,
  toolOne: 3100,
  toolOneDone: 4300,
  answerOne: 4600,
  userTwo: 6000,
  toolTwo: 7500,
  toolTwoDone: 8500,
  answerTwo: 8800,
} as const;

/** Typed bubbles: index matches the `slot` each bubble registers. */
const TYPED = [
  { text: CONNECT.userOne, from: AT.userOne },
  { text: CONNECT.userTwo, from: AT.userTwo },
] as const;
const END_MS = Math.max(...TYPED.map((x) => x.from + x.text.length * CHAR_MS));

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Plays the demo after `start` and restarts it after a pause (never under reduced motion). Row reveals are CSS transitions (flip `play`); typing writes
 * straight to the DOM from requestAnimationFrame, so React does not re-render per character.
 */
export function useConnectScript(start: boolean) {
  const [play, setPlay] = useState(false);
  const [run, setRun] = useState(0);
  const slots = useRef<(HTMLElement | null)[]>([]);

  const restart = useCallback(() => {
    slots.current.forEach((el) => {
      if (el) {
        el.textContent = '';
      }
    });
    setPlay(false);
    setRun((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!start) {
      return;
    }
    if (prefersReduced()) {
      TYPED.forEach((x, i) => {
        const el = slots.current[i];
        if (el) {
          el.textContent = x.text;
        }
      });
      setPlay(true);
      return;
    }
    let raf = 0;
    let began = 0;
    const frame = (now: number) => {
      const t = now - began;
      TYPED.forEach((x, i) => {
        const el = slots.current[i];
        if (el) {
          el.textContent = x.text.slice(0, Math.max(0, Math.floor((t - x.from) / CHAR_MS)));
        }
      });
      if (t < END_MS) {
        raf = requestAnimationFrame(frame);
      }
    };
    // One frame with everything hidden, so a replay restarts the transitions from zero.
    raf = requestAnimationFrame((now) => {
      began = now;
      setPlay(true);
      raf = requestAnimationFrame(frame);
    });
    const loop = window.setTimeout(restart, AT.answerTwo + LOOP_PAUSE_MS);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(loop);
    };
  }, [start, run, restart]);

  const replay = useCallback(() => {
    if (!prefersReduced()) {
      restart();
    }
  }, [restart]);

  const slot = (i: number) => (el: HTMLElement | null) => {
    slots.current[i] = el;
  };

  return { play, replay, slot };
}
