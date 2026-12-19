const hero = document.querySelector(".hero");
const role = document.querySelector(".role-card");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

hero.addEventListener("pointermove", (event) => {
  if (!finePointer.matches || event.pointerType !== "mouse") return;

  const card = role.getBoundingClientRect();
  role.style.setProperty("--glint-x", (event.clientX - card.left) + "px");
  role.style.setProperty("--glint-y", (event.clientY - card.top) + "px");
});

function resetReflection() {
  role.style.removeProperty("--glint-x");
  role.style.removeProperty("--glint-y");
}

hero.addEventListener("pointerleave", resetReflection);
finePointer.addEventListener("change", resetReflection);

const navigation = document.querySelector(".navigation");
const links = [...navigation.querySelectorAll('nav a[href^="#"]')];
const sections = links.map((link) => document.querySelector(link.hash));
let scrollFrame = null;
let currentIndex = -1;

function markCurrentSection() {
  scrollFrame = null;
  const upperArea = Math.max(navigation.getBoundingClientRect().bottom + 20, window.innerHeight * 0.24);
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
  const index = atEnd
    ? sections.length - 1
    : sections.findLastIndex((section) => section.getBoundingClientRect().top <= upperArea);
  if (index === currentIndex) return;

  links[currentIndex]?.removeAttribute("aria-current");
  links[index]?.setAttribute("aria-current", "location");
  currentIndex = index;
}

function queueSectionCheck() {
  if (scrollFrame === null) scrollFrame = requestAnimationFrame(markCurrentSection);
}

window.addEventListener("scroll", queueSectionCheck, { passive: true });
window.addEventListener("resize", queueSectionCheck);
markCurrentSection();

const form = document.querySelector("#contact-form");
if (window.location.protocol !== "file:" && "fetch" in window) {
  const status = form.querySelector(".form-status");
  const submit = form.querySelector('button[type="submit"]');
  const fields = form.querySelectorAll("input, textarea");
  const buttonLabel = submit.innerHTML;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;

    status.textContent = "";
    status.removeAttribute("data-error");
    const message = new FormData(form);
    submit.disabled = true;
    fields.forEach((field) => { field.readOnly = true; });
    submit.textContent = "Sending…";
    try {
      const response = await fetch(form.action, {
        method: form.method,
        body: message,
        headers: { Accept: "application/json" },
        signal: window.AbortSignal?.timeout?.(15000),
      });
      if (!response.ok) throw new Error(String(response.status));

      form.reset();
      status.textContent = "Message sent. Thank you for getting in touch.";
    } catch {
      status.setAttribute("data-error", "");
      status.textContent = "I couldn’t confirm delivery. Your message is still here. You can also reach me on LinkedIn.";
    } finally {
      submit.innerHTML = buttonLabel;
      submit.disabled = false;
      fields.forEach((field) => { field.readOnly = false; });
    }
  });
}
