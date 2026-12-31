import { useEffect, useRef, useState } from 'react';
import { CONNECT } from '../content';

const CHAR_MS = 14;

/**
 * Start time (ms) of each beat in the scripted chat. Rows fade in by CSS transition delay.
 * The whole script ends within 5 seconds, so it needs no pause control.
 */
export const AT = {
  chip: 150,
  userOne: 450,
  toolOne: 1550,
  toolOneDone: 2150,
  answerOne: 2300,
  userTwo: 3000,
  toolTwo: 3750,
  toolTwoDone: 4250,
  answerTwo: 4400,
} as const;

/** Typed bubbles: index matches the `slot` each bubble registers. */
const TYPED = [
  { text: CONNECT.userOne, from: AT.userOne },
  { text: CONNECT.userTwo, from: AT.userTwo },
] as const;
const END_MS = Math.max(...TYPED.map((x) => x.from + x.text.length * CHAR_MS));

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Plays the demo once after `start`. Row reveals are CSS transitions (flip `play`); typing writes
 * straight to the DOM from requestAnimationFrame, so React does not re-render per character.
 */
export function useConnectScript(start: boolean) {
  const [play, setPlay] = useState(false);
  const slots = useRef<(HTMLElement | null)[]>([]);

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
    // One frame with everything hidden, so the transitions start from zero.
    raf = requestAnimationFrame((now) => {
      began = now;
      setPlay(true);
      raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [start]);

  const slot = (i: number) => (el: HTMLElement | null) => {
    slots.current[i] = el;
  };

  return { play, slot };
}
