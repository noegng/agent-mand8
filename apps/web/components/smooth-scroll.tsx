'use client';
// Smoothed wheel scrolling (Lenis), and anchor links that glide to their section under the sticky header.
// Touch keeps the device's own inertia; "reduce motion" turns the smoothing off (Lenis's respectReducedMotion).
import * as React from 'react';
import Lenis from 'lenis';

export function SmoothScroll() {
  React.useEffect(() => {
    const lenis = new Lenis({ autoRaf: true, lerp: 0.09, anchors: { offset: -72 }, stopInertiaOnNavigate: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
