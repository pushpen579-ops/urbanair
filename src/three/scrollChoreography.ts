import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export interface ScrollChoreographyTarget {
  cityRotationY: number;
  cityTiltX: number;
  cameraPosX: number;
  cameraPosY: number;
  cameraPosZ: number;
  lookAtX: number;
  lookAtY: number;
  lookAtZ: number;
  bloomStrength: number;
}

export const INITIAL_CHOREOGRAPHY_TARGET: ScrollChoreographyTarget = {
  cityRotationY: -0.35,
  cityTiltX: 0,
  cameraPosX: 16,
  cameraPosY: 13.5,
  cameraPosZ: 27,
  lookAtX: -2,
  lookAtY: 5.5,
  lookAtZ: 0,
  bloomStrength: 0.44,
};

/**
 * Attaches GSAP ScrollTrigger timelines to document scroll progress,
 * driving smooth 3D city rotations, camera orbit movements, and bloom intensity.
 */
export function setupScrollChoreography(
  target: ScrollChoreographyTarget,
  reducedMotion: boolean,
): () => void {
  Object.assign(target, INITIAL_CHOREOGRAPHY_TARGET);

  if (reducedMotion) {
    return () => {};
  }

  const ctx = gsap.context(() => {
    const masterTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.25,
      },
    });

    // Phase 1 -> 2: Sweep over the central observatory spire into Live AQI focus
    masterTimeline
      .to(
        target,
        {
          cityRotationY: 0.45,
          cityTiltX: 0.04,
          cameraPosX: 7.5,
          cameraPosY: 18.5,
          cameraPosZ: 21.5,
          lookAtX: 0,
          lookAtY: 4.5,
          lookAtZ: 0,
          bloomStrength: 0.56,
          duration: 1,
          ease: 'power1.inOut',
        },
        0,
      )
      // Phase 2 -> 3: High-altitude cartographic overhead orbit for Explore Map
      .to(
        target,
        {
          cityRotationY: 1.25,
          cityTiltX: 0.08,
          cameraPosX: -12.5,
          cameraPosY: 27.5,
          cameraPosZ: 16.5,
          lookAtX: 0,
          lookAtY: 1.5,
          lookAtZ: 0,
          bloomStrength: 0.48,
          duration: 1,
          ease: 'power1.inOut',
        },
        1,
      )
      // Phase 3 -> 4: Low architectural horizon glide for Forecast & AI sections
      .to(
        target,
        {
          cityRotationY: 2.15,
          cityTiltX: 0.02,
          cameraPosX: -18,
          cameraPosY: 9.5,
          cameraPosZ: -14,
          lookAtX: 0,
          lookAtY: 7.2,
          lookAtZ: 0,
          bloomStrength: 0.62,
          duration: 1,
          ease: 'power1.inOut',
        },
        2,
      )
      // Phase 4 -> 5: Pull back to wide panoramic framing for Insights & Attribution
      .to(
        target,
        {
          cityRotationY: 2.85,
          cityTiltX: 0,
          cameraPosX: 11,
          cameraPosY: 16,
          cameraPosZ: -25,
          lookAtX: 0,
          lookAtY: 5,
          lookAtZ: 0,
          bloomStrength: 0.42,
          duration: 1,
          ease: 'power1.inOut',
        },
        3,
      );
  });

  return () => {
    ctx.revert();
  };
}
