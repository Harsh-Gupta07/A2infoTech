const intro = document.querySelector(".intro");
if (intro) {
  try {
    if (!sessionStorage.getItem("a2-intro") && !location.hash) {
      intro.classList.add("play");
      sessionStorage.setItem("a2-intro", "seen");
    }
  } catch {
    /* Browsing with storage disabled */
  }
  intro.addEventListener("animationend", (e) => {
    if (e.animationName === "curtain") intro.remove();
  });
}
const header = document.querySelector("header");
const toggle = header.querySelector("button");
function menu(open) {
  toggle.setAttribute("aria-expanded", String(open));
}
toggle.onclick = (event) => {
  const opening = toggle.getAttribute("aria-expanded") !== "true";
  menu(opening);
  if (opening && event.detail === 0) header.querySelector("nav a").focus();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!toggle.contains(e.target)) menu(false);
});
header.addEventListener("focusout", (e) => {
  if (!header.contains(e.relatedTarget)) menu(false);
});

const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const scenes = document.querySelectorAll(".scene,.hero");
function scrollEffects() {
  header.classList.toggle("solid", scrollY > 32);
  scenes.forEach((scene) => {
    const rect = scene.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    const offset = Math.max(-1, Math.min(1, -rect.top / rect.height));
    scene.style.setProperty(
      "--drift",
      (motion.matches ? offset * rect.height * 0.065 : 0) + "px",
    );
  });
}
scrollEffects();
addEventListener("scroll", scrollEffects, { passive: true });
motion.addEventListener("change", scrollEffects);
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) =>
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    }),
  );
  document
    .querySelectorAll("article,.stats div,.scene h2,.cta,.rows,.gallery,h2,.stack article,.toolGrid,.serviceList article")
    .forEach((el) => {
      el.classList.add("reveal");
      observer.observe(el);
    });
}

// Keep the original numbers in the HTML for accessibility and no-JS browsing.
const counters = [...document.querySelectorAll(".stats b")];
const runningCounters = new Map();
function finishCounters() {
  for (const [node, state] of runningCounters) {
    cancelAnimationFrame(state.frame);
    node.firstChild.nodeValue = state.original;
  }
  runningCounters.clear();
}
function countUp(node) {
  const text = node.firstChild;
  const original = text.nodeValue;
  const target = Number(original.trim());
  if (!Number.isFinite(target) || !motion.matches) return;
  const state = { original, frame: 0 };
  runningCounters.set(node, state);
  text.nodeValue = "0";
  let start;
  function tick(timestamp) {
    if (start === undefined) start = timestamp;
    const progress = Math.min((timestamp - start) / 1600, 1);
    text.nodeValue = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
    if (progress < 1) state.frame = requestAnimationFrame(tick);
    else {
      text.nodeValue = original;
      runningCounters.delete(node);
    }
  }
  state.frame = requestAnimationFrame(tick);
}
if ("IntersectionObserver" in window) {
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      counterObserver.unobserve(entry.target);
    });
  }, { threshold: 0.35 });
  counters.forEach((counter) => counterObserver.observe(counter));
}
motion.addEventListener("change", () => {
  if (!motion.matches) finishCounters();
});

const slides = document.querySelectorAll(".slide");
let current = 0;
document.querySelectorAll(".pager button").forEach((button, i) => {
  button.onclick = () => {
    current = (current + (i ? 1 : -1) + slides.length) % slides.length;
    slides.forEach((slide, n) =>
      slide.classList.toggle("active", current === n),
    );
    document.querySelector(".pager span").textContent = "0" + (current + 1);
    document
      .querySelector(".pager i")
      .style.setProperty("--position", current * 100 + "%");
  };
});
const rows = document.querySelectorAll("details");
const pictures = document.querySelectorAll(".sticky img");
rows.forEach((row, index) => {
  row.ontoggle = () => {
    if (!row.open) return;
    rows.forEach((other) => {
      if (row !== other) other.open = false;
    });
    pictures.forEach((picture, i) =>
      picture.classList.toggle("chosen", i === index),
    );
  };
});

document.querySelectorAll(".tile").forEach((tile) => {
  tile.addEventListener("click", () => {
    tile.setAttribute(
      "aria-pressed",
      String(tile.getAttribute("aria-pressed") !== "true"),
    );
  });
  tile.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !motion.matches) return;
    const bounds = tile.getBoundingClientRect();
    tile.style.setProperty(
      "--rx",
      (0.5 - (event.clientY - bounds.top) / bounds.height) * 16 + "deg",
    );
    tile.style.setProperty(
      "--ry",
      ((event.clientX - bounds.left) / bounds.width - 0.5) * 16 + "deg",
    );
  });
  tile.addEventListener("pointerleave", () => {
    tile.style.removeProperty("--rx");
    tile.style.removeProperty("--ry");
  });
});
