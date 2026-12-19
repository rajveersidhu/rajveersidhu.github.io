const demos = [...document.querySelectorAll("video[data-demo]")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const visibleDemos = new Set();

function syncDemos() {
  for (const demo of demos) {
    if (visibleDemos.has(demo) && !document.hidden && !reducedMotion.matches) {
      demo.play().catch(() => {});
    } else {
      demo.pause();
    }
  }
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= 0.35) visibleDemos.add(entry.target);
      else visibleDemos.delete(entry.target);
    }
    syncDemos();
  }, { rootMargin: "-8% 0px -8% 0px", threshold: 0.35 });

  demos.forEach((demo) => observer.observe(demo));
  document.addEventListener("visibilitychange", syncDemos);
  reducedMotion.addEventListener("change", syncDemos);
}
