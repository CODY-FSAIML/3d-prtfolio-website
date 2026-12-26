import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TIMELINE } from '../config/sceneConfig';

gsap.registerPlugin(ScrollTrigger);

export interface ScrollStateRef {
  /** Raw ScrollTrigger progress 0..1 */
  targetProgress: number;
  /** Smoothed cinema-damped progress 0..1 (updated in useFrame) */
  smoothProgress: number;
  /** Scroll velocity for subtle camera FOV & bike pitch/banking response */
  velocity: number;
  /** Opening reveal sequence 0..1 (darkness -> moonlight -> lights on -> gate revealed) */
  introProgress: number;
  /** True once user begins scrolling */
  hasScrolled: boolean;
}

/**
 * Wires GSAP ScrollTrigger to the invisible scroll track and orchestrates
 * the reversible opening reveal timeline without triggering React re-renders per frame.
 */
export function useScrollTimeline(
  ready: boolean,
  trackRef: React.RefObject<HTMLDivElement | null>,
  progressRailRef: React.RefObject<HTMLDivElement | null>,
  veilRef: React.RefObject<HTMLDivElement | null>,
  onScrolledChange: (scrolled: boolean) => void
): React.MutableRefObject<ScrollStateRef> {
  const stateRef = useRef<ScrollStateRef>({
    targetProgress: 0,
    smoothProgress: 0,
    velocity: 0,
    introProgress: 0,
    hasScrolled: false,
  });

  useEffect(() => {
    if (!trackRef.current) return;

    const trigger = ScrollTrigger.create({
      trigger: trackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const s = stateRef.current;
        s.targetProgress = self.progress;

        if (progressRailRef.current) {
          progressRailRef.current.style.transform = `scaleY(${self.progress.toFixed(4)})`;
        }

        const isScrolled = self.progress > 0.015;
        if (isScrolled !== s.hasScrolled) {
          s.hasScrolled = isScrolled;
          onScrolledChange(isScrolled);
        }

        // If visitor scrolls immediately during opening reveal, smoothly finish the reveal
        if (self.progress > 0.02 && s.introProgress < 1) {
          s.introProgress = Math.min(1, s.introProgress + 0.08);
        }
      },
    });

    return () => {
      trigger.kill();
    };
  }, [trackRef, progressRailRef, onScrolledChange]);

  // Opening cinematic reveal timeline once assets finish loading
  useEffect(() => {
    if (!ready) return;

    const s = stateRef.current;
    const proxy = { t: 0 };

    const tl = gsap.timeline({
      onUpdate: () => {
        s.introProgress = Math.max(s.introProgress, proxy.t);
        if (veilRef.current) {
          // Fade dark veil out cleanly over the first half of the reveal
          const fade = Math.max(0, 1 - s.introProgress * 1.9);
          veilRef.current.style.opacity = fade.toFixed(3);
        }
      },
      onComplete: () => {
        s.introProgress = 1;
        if (veilRef.current) {
          veilRef.current.style.opacity = '0';
          veilRef.current.style.display = 'none';
        }
      },
    });

    tl.to(proxy, {
      t: 1,
      duration: TIMELINE.introDuration,
      ease: 'power2.inOut',
    });

    return () => {
      tl.kill();
    };
  }, [ready, veilRef]);

  return stateRef;
}
