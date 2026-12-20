const portfolioLink = document.querySelector("[data-portfolio-back]");
const portfolio = new URL(portfolioLink.href);
const portfolioDirectory = new URL("./", portfolio);
const browserNavigation = window.navigation;

function isPortfolio(url) {
  return url.origin === portfolio.origin &&
    (url.pathname === portfolio.pathname || url.pathname === portfolioDirectory.pathname);
}

// Older browsers expose the referring page but cannot inspect history entries.
if (!browserNavigation?.currentEntry && document.referrer &&
    isPortfolio(new URL(document.referrer)) && history.length > 1) {
  let stepsBack = history.state?.stepsToPortfolio ?? 1;
  history.replaceState({ ...history.state, stepsToPortfolio: stepsBack }, "");
  window.addEventListener("hashchange", () => {
    // A new fragment creates an unmarked entry. Traversals restore its saved state.
    stepsBack = history.state?.stepsToPortfolio ?? stepsBack + 1;
    history.replaceState({ ...history.state, stepsToPortfolio: stepsBack }, "");
  });
}

portfolioLink.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const current = browserNavigation?.currentEntry;
  if (current) {
    const previousPage = browserNavigation.entries().slice(0, current.index).reverse()
      .find((entry) => new URL(entry.url).pathname !== window.location.pathname);

    if (previousPage && isPortfolio(new URL(previousPage.url))) {
      event.preventDefault();
      browserNavigation.traverseTo(previousPage.key).committed.catch(() => {
        window.location.assign(portfolioLink.href);
      });
    }
  } else if (history.state?.stepsToPortfolio && history.length > history.state.stepsToPortfolio) {
    event.preventDefault();
    history.go(-history.state.stepsToPortfolio);
  }
});

if ("IntersectionObserver" in window) {
  let demos = [...document.querySelectorAll("video[data-demo]")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let wasReduced = reducedMotion.matches;
  const visibleDemos = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= 0.35) visibleDemos.add(entry.target);
      else visibleDemos.delete(entry.target);
    }
    syncDemos();
  }, { rootMargin: "-8% 0px -8% 0px", threshold: 0.35 });

  function syncDemos() {
    const reduce = reducedMotion.matches;
    const motionRestored = wasReduced && !reduce;
    wasReduced = reduce;

    if (motionRestored) {
      // Give Safari fresh media elements after an accessibility setting change.
      observer.disconnect();
      observer.takeRecords();
      visibleDemos.clear();
      demos = demos.map((demo) => {
        demo.pause();
        const replacement = demo.cloneNode(true);
        demo.replaceWith(replacement);
        observer.observe(replacement);
        return replacement;
      });
    }

    for (const demo of demos) {
      if (visibleDemos.has(demo) && !document.hidden && !reduce) {
        demo.play().catch(() => {});
      } else {
        demo.pause();
      }
    }
  }

  demos.forEach((demo) => observer.observe(demo));
  document.addEventListener("visibilitychange", syncDemos);
  window.addEventListener("pageshow", syncDemos);
  reducedMotion.addEventListener("change", syncDemos);
}
