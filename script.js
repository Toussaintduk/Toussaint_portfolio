const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Mobile navigation ---------- */
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const isExpanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!isExpanded));
    navToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
    navLinks.classList.toggle("is-open", !isExpanded);
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Open navigation");
      navLinks.classList.remove("is-open");
    }
  });
}

/* ---------- Generic chip filter ---------- */
function setupFilter({ chips, items, attr, chipAttr, onChange }) {
  const apply = (value) => {
    let visible = 0;
    chips.forEach((chip) => {
      const active = chip.getAttribute(chipAttr) === value;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
    items.forEach((item) => {
      const tags = (item.getAttribute(attr) || "").split(/\s+/);
      const show = value === "all" || tags.includes(value);
      item.hidden = !show;
      if (show) visible += 1;
    });
    if (onChange) onChange(visible);
  };
  chips.forEach((chip) => chip.addEventListener("click", () => apply(chip.getAttribute(chipAttr))));
  return apply;
}

const projectCount = document.querySelector("#project-count");
const applyProjectFilter = setupFilter({
  chips: document.querySelectorAll("[data-filter]"),
  items: document.querySelectorAll(".project-card"),
  attr: "data-domains",
  chipAttr: "data-filter",
  onChange: (n) => {
    if (projectCount) projectCount.textContent = String(n);
  },
});

/* Certifications: highlight matching cards instead of hiding them */
const certChips = document.querySelectorAll("[data-cert-skill]");
const certCards = document.querySelectorAll(".cert-card");
certChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const skill = chip.getAttribute("data-cert-skill");
    certChips.forEach((c) => {
      const on = c === chip;
      c.classList.toggle("is-active", on);
      c.setAttribute("aria-pressed", String(on));
    });
    certCards.forEach((card) => {
      const match = skill === "all" || (card.getAttribute("data-skills") || "").split(" ").includes(skill);
      card.classList.toggle("is-dimmed", !match);
      card.classList.toggle("is-match", match && skill !== "all");
    });
  });
});

/* 3D tilt toward the cursor */
if (!prefersReducedMotion && window.matchMedia("(hover: hover)").matches) {
  document.querySelectorAll(".tilt").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--ry", `${x * 8}deg`);
      card.style.setProperty("--rx", `${-y * 8}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--rx", "0deg");
    });
  });
}

/* Focus cards and in-page links that jump to filtered projects */
document.querySelectorAll("[data-filter-target]").forEach((el) => {
  el.addEventListener("click", (event) => {
    event.preventDefault();
    applyProjectFilter(el.getAttribute("data-filter-target"));
    document.querySelector("#work")?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  });
});

/* ---------- Volunteering tabs (WAI-ARIA tabs pattern) ---------- */
const tabs = Array.from(document.querySelectorAll(".vol-tab"));

function selectTab(tab, focus = false) {
  tabs.forEach((t) => {
    const selected = t === tab;
    t.setAttribute("aria-selected", String(selected));
    t.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(t.getAttribute("aria-controls"));
    if (panel) {
      panel.hidden = !selected;
      if (selected) {
        panel.classList.remove("is-entering");
        void panel.offsetWidth;
        panel.classList.add("is-entering");
        animateCounts(panel);
      }
    }
  });
  if (focus) tab.focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (event) => {
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (event.key in keys) {
      event.preventDefault();
      selectTab(tabs[(index + keys[event.key] + tabs.length) % tabs.length], true);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectTab(tabs[0], true);
    } else if (event.key === "End") {
      event.preventDefault();
      selectTab(tabs[tabs.length - 1], true);
    }
  });
});

/* ---------- Count-up numbers ---------- */
function animateCounts(scope) {
  scope.querySelectorAll("[data-count]").forEach((el) => {
    const target = Number(el.getAttribute("data-count"));
    if (prefersReducedMotion || !target) {
      el.textContent = target.toLocaleString("en-US");
      return;
    }
    const duration = 900;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased).toLocaleString("en-US");
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* ---------- Reveal on scroll, active nav, counts on first view ---------- */
if ("IntersectionObserver" in window) {
  const revealTargets = document.querySelectorAll(
    ".focus-card, .logo-strip, .project-card, .cert-card, .timeline-item, .vol-explorer, .recognition-strip"
  );
  if (!prefersReducedMotion) {
    revealTargets.forEach((el) => el.classList.add("reveal"));
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealTargets.forEach((el) => revealObserver.observe(el));
  }

  const explorer = document.querySelector(".vol-explorer");
  if (explorer) {
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const panel = explorer.querySelector(".vol-panel:not([hidden])");
          if (panel) animateCounts(panel);
          countObserver.disconnect();
        }
      });
    }, { threshold: 0.3 });
    countObserver.observe(explorer);
  }

  const navAnchors = Array.from(document.querySelectorAll(".nav-links a[href^='#']"));
  const sections = navAnchors
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navAnchors.forEach((a) =>
            a.classList.toggle("is-current", a.getAttribute("href") === `#${entry.target.id}`)
          );
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => navObserver.observe(s));
}

/* ---------- Back to top ---------- */
const backToTop = document.querySelector(".back-to-top");
if (backToTop) {
  const toggleBackToTop = () => backToTop.classList.toggle("is-shown", window.scrollY > 900);
  window.addEventListener("scroll", toggleBackToTop, { passive: true });
  toggleBackToTop();
}

/* ---------- Coursera track toggle ---------- */
const courseTabs = Array.from(document.querySelectorAll(".course-toggle [role='tab']"));
function selectCourseTab(tab, focus = false) {
  courseTabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(t.getAttribute("aria-controls"));
    if (panel) {
      panel.hidden = !on;
      if (on) {
        panel.classList.remove("is-entering");
        void panel.offsetWidth;
        panel.classList.add("is-entering");
      }
    }
  });
  if (focus) tab.focus();
}
courseTabs.forEach((tab, i) => {
  tab.addEventListener("click", () => selectCourseTab(tab));
  tab.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const d = e.key === "ArrowRight" ? 1 : -1;
      selectCourseTab(courseTabs[(i + d + courseTabs.length) % courseTabs.length], true);
    }
  });
});

/* ---------- Cursor spotlight on cards ---------- */
if (!prefersReducedMotion && window.matchMedia("(hover: hover)").matches) {
  document.querySelectorAll(".spotlight").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });
}

/* ---------- Scroll progress ---------- */
const progress = document.querySelector(".scroll-progress");
if (progress) {
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();
}

/* ---------- Background: neural network with energy pulses ---------- */
(() => {
  const canvas = document.querySelector(".bg-canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const GREEN = "68, 176, 214";
  const ORANGE = "243, 164, 93";
  const LINK = 150;
  let w = 0, h = 0, dpr = 1, nodes = [], pulses = [], raf = 0;
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(70, Math.max(26, (w * h) / 22000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: 1.2 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
    }));
    pulses = [];
  }

  function spawnPulse() {
    const a = nodes[Math.floor(Math.random() * nodes.length)];
    let best = null, bestD = Infinity;
    for (const b of nodes) {
      if (b === a) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < LINK && d < bestD && Math.random() > 0.3) { best = b; bestD = d; }
    }
    if (best) pulses.push({ a, b: best, t: 0, speed: 0.008 + Math.random() * 0.01 });
  }

  function frame(time) {
    ctx.clearRect(0, 0, w, h);
    for (const n of nodes) {
      n.x += n.vx; n.y += n.vy;
      if (n.x < -20) n.x = w + 20; if (n.x > w + 20) n.x = -20;
      if (n.y < -20) n.y = h + 20; if (n.y > h + 20) n.y = -20;
      const dm = Math.hypot(n.x - mouse.x, n.y - mouse.y);
      if (dm < 160) { n.x += (n.x - mouse.x) * 0.004; n.y += (n.y - mouse.y) * 0.004; }
    }
    // links
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) {
          ctx.strokeStyle = `rgba(${GREEN}, ${0.24 * (1 - d / LINK)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const a = nodes[i];
      const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (dm < 190) {
        ctx.strokeStyle = `rgba(${ORANGE}, ${0.35 * (1 - dm / 190)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
    }
    // nodes (breathing)
    for (const n of nodes) {
      const glow = 0.55 + 0.3 * Math.sin(time / 900 + n.phase);
      ctx.fillStyle = `rgba(${GREEN}, ${glow})`;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
    }
    // energy pulses travelling along links
    if (Math.random() < 0.09 && pulses.length < 18) spawnPulse();
    pulses = pulses.filter((p) => p.t <= 1);
    for (const p of pulses) {
      p.t += p.speed;
      const x = p.a.x + (p.b.x - p.a.x) * p.t;
      const y = p.a.y + (p.b.y - p.a.y) * p.t;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, `rgba(${ORANGE}, .9)`);
      g.addColorStop(1, `rgba(${ORANGE}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });

  if (prefersReducedMotion) {
    frame(0);
    cancelAnimationFrame(raf);
    return;
  }
  raf = requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else raf = requestAnimationFrame(frame);
  });
})();

/* ---------- Hero photo slideshow ---------- */
(() => {
  const slideshow = document.querySelector("[data-hero-slideshow]");
  if (!slideshow) return;

  const slides = Array.from(slideshow.querySelectorAll("[data-hero-slide]"));
  const controls = Array.from(slideshow.querySelectorAll("[data-slide-to]"));
  const status = slideshow.querySelector(".slide-status");
  let activeIndex = 0;
  let timer = 0;

  const showSlide = (nextIndex, restart = false) => {
    activeIndex = (nextIndex + slides.length) % slides.length;
    slides.forEach((slide, index) => {
      const active = index === activeIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
    controls.forEach((control, index) => {
      const active = index === activeIndex;
      control.classList.toggle("is-active", active);
      control.setAttribute("aria-pressed", String(active));
    });
    if (status) status.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    if (restart) startRotation();
  };

  const stopRotation = () => {
    window.clearInterval(timer);
    timer = 0;
  };

  const startRotation = () => {
    stopRotation();
    if (!prefersReducedMotion && slides.length > 1) {
      timer = window.setInterval(() => showSlide(activeIndex + 1), 5200);
    }
  };

  controls.forEach((control) => {
    control.addEventListener("click", () => showSlide(Number(control.dataset.slideTo), true));
  });

  slideshow.addEventListener("pointerenter", stopRotation);
  slideshow.addEventListener("pointerleave", startRotation);
  slideshow.addEventListener("focusin", stopRotation);
  slideshow.addEventListener("focusout", (event) => {
    if (!slideshow.contains(event.relatedTarget)) startRotation();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopRotation();
    else startRotation();
  });

  showSlide(0);
  startRotation();
})();

const currentYear = document.querySelector("#current-year");
if (currentYear) {
  currentYear.textContent = String(new Date().getFullYear());
}
