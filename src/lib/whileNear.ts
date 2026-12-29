// A browser keeps only a handful of WebGL contexts per page (16 on desktop Chrome, 8 on Android)
// and, when one more is made, silently kills the OLDEST: the hero went blank that way. The page has
// about fifteen WebGL surfaces, so each engine lives only while its section is near the screen:
// `start` runs when the element comes within `near` of the viewport; once it's beyond `far` (a
// wider band), the cleanup it returned runs, but only after the scrolling has settled. Releasing
// a context makes the GPU finish its work, which used to freeze a frame mid-scroll. Coming back
// before then keeps the running engine.

export function whileNear(el: Element, start: () => () => void, near = "50% 0px", far = "120% 0px"): () => void {
  let stop: (() => void) | null = null;
  let cancelPending: (() => void) | null = null;
  const enter = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      if (cancelPending) {
        cancelPending(); // back before it was released: keep it
        cancelPending = null;
      } else if (!stop) stop = start();
    },
    { rootMargin: near },
  );
  const leave = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting || !stop || cancelPending) return;
      cancelPending = afterScrollSettles(() => {
        cancelPending = null;
        stop?.();
        stop = null;
      });
    },
    { rootMargin: far },
  );
  enter.observe(el);
  leave.observe(el);
  return () => {
    enter.disconnect();
    leave.disconnect();
    cancelPending?.();
    cancelPending = null;
    stop?.();
    stop = null;
  };
}

/** Runs `fn` once the page hasn't scrolled for a moment (and the browser is idle); returns a cancel. */
function afterScrollSettles(fn: () => void, quietMs = 500): () => void {
  let timer = 0,
    idle = 0,
    idleIsTimeout = false;
  const run = () => {
    window.removeEventListener("scroll", wait);
    if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(fn, { timeout: 1000 });
    else {
      idleIsTimeout = true; // Safari before requestIdleCallback
      idle = window.setTimeout(fn, 0);
    }
  };
  const wait = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(run, quietMs);
  };
  window.addEventListener("scroll", wait, { passive: true });
  wait();
  return () => {
    window.removeEventListener("scroll", wait);
    window.clearTimeout(timer);
    if (idle) {
      if (idleIsTimeout) window.clearTimeout(idle);
      else window.cancelIdleCallback(idle);
    }
  };
}

/** A canvas whose context was lost (or released) can never make another: swap in a fresh copy. */
export function freshCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const copy = canvas.cloneNode() as HTMLCanvasElement;
  canvas.replaceWith(copy);
  return copy;
}
