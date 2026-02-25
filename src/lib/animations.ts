import gsap from "gsap";

// ============================================
// AURA GSAP Animation Presets
// All animations use transform/opacity only (no layout-triggering props)
// ============================================

/**
 * Slide in from left with elastic ease — for new email entries
 */
export function slideInLeft(element: Element | null, delay = 0): gsap.core.Tween | null {
  if (!element) return null;
  return gsap.fromTo(
    element,
    { x: -40, opacity: 0 },
    {
      x: 0,
      opacity: 1,
      duration: 0.5,
      delay,
      ease: "elastic.out(1, 0.7)",
    }
  );
}

/**
 * Stagger list items — for new email list on refresh
 */
export function staggerList(
  elements: Element[] | NodeListOf<Element>,
  options?: { fromY?: number; duration?: number }
): gsap.core.Tween | null {
  if (!elements) return null;
  const { fromY = -12, duration = 0.35 } = options ?? {};
  return gsap.fromTo(
    elements,
    { y: fromY, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration,
      stagger: 0.05,
      ease: "power2.out",
    }
  );
}

/**
 * Fade update — subtle flash for data update on existing item
 */
export function fadeUpdate(element: Element | null): void {
  if (!element) return;
  gsap.fromTo(
    element,
    { opacity: 0.4 },
    { opacity: 1, duration: 0.4, ease: "power1.out" }
  );
}

/**
 * Number flip — GSAP counter animation for unread badge / countdown
 */
export function animateNumber(
  setter: (val: number) => void,
  from: number,
  to: number,
  duration = 0.4
): void {
  const obj = { value: from };
  gsap.to(obj, {
    value: to,
    duration,
    ease: "power2.out",
    onUpdate: () => setter(Math.round(obj.value)),
    onComplete: () => setter(to),
  });
}

/**
 * Panel expand — height tween with overflow clip
 */
export function panelExpand(
  element: Element | null,
  targetHeight: number
): gsap.core.Tween | null {
  if (!element) return null;
  return gsap.to(element, {
    height: targetHeight,
    duration: 0.4,
    ease: "power2.out",
    overflow: "hidden",
  });
}

/**
 * Panel collapse — collapse to header height (36px)
 */
export function panelCollapse(element: Element | null): gsap.core.Tween | null {
  if (!element) return null;
  return gsap.to(element, {
    height: 36,
    duration: 0.35,
    ease: "power2.in",
    overflow: "hidden",
  });
}

/**
 * Fade in panel — used on HUD show
 */
export function fadeInPanel(element: Element | null, delay = 0): gsap.core.Tween | null {
  if (!element) return null;
  return gsap.fromTo(
    element,
    { opacity: 0, scale: 0.97 },
    {
      opacity: 1,
      scale: 1,
      duration: 0.45,
      delay,
      ease: "power2.out",
    }
  );
}

/**
 * Fade out panel — used on HUD hide
 */
export function fadeOutPanel(element: Element | null): gsap.core.Tween | null {
  if (!element) return null;
  return gsap.to(element, {
    opacity: 0,
    scale: 0.97,
    duration: 0.3,
    ease: "power2.in",
  });
}

/**
 * Liquid fill — progress bar on initial load
 */
export function liquidFill(
  element: Element | null,
  targetPercent: number
): gsap.core.Tween | null {
  if (!element) return null;
  return gsap.fromTo(
    element,
    { width: "0%", opacity: 0.5 },
    {
      width: `${targetPercent}%`,
      opacity: 1,
      duration: 1.2,
      ease: "power3.out",
    }
  );
}

/**
 * Color morph — status change on project card
 */
export function colorMorph(
  element: HTMLElement | null,
  toColor: string
): gsap.core.Tween | null {
  if (!element) return null;
  return gsap.to(element, {
    backgroundColor: toColor,
    duration: 0.5,
    ease: "power1.inOut",
  });
}

/**
 * Pulse ripple — brief pulse on status change
 */
export function pulseRipple(element: Element | null): void {
  if (!element) return;
  gsap.fromTo(
    element,
    { scale: 1 },
    {
      scale: 1.06,
      duration: 0.15,
      ease: "power2.out",
      yoyo: true,
      repeat: 1,
    }
  );
}

/**
 * Scatter particles — brief particle acceleration on data refresh
 * Emits a custom event that the Three.js scene listens to
 */
export function triggerParticleScatter(): void {
  window.dispatchEvent(new CustomEvent("aura:data-refresh"));
}

/**
 * Stagger HUD panels on initial load — cascading fade in
 */
export function staggerHUDPanels(
  elements: HTMLElement[]
): void {
  gsap.fromTo(
    elements,
    { opacity: 0, y: 16 },
    {
      opacity: 1,
      y: 0,
      duration: 0.5,
      stagger: 0.1,
      ease: "power2.out",
    }
  );
}
