/* global window, document */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function prefersLight() {
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
}

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // ignore
  }
}

function getStoredTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

function initTheme() {
  const stored = getStoredTheme();
  if (stored === "dark" || stored === "light") {
    setTheme(stored);
    return;
  }
  setTheme(prefersLight() ? "light" : "dark");
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  toast.style.opacity = "1";
  window.clearTimeout(showToast._t);
  showToast._t = window.setTimeout(() => {
    toast.style.opacity = "0";
    window.setTimeout(() => {
      toast.hidden = true;
    }, 200);
  }, 1400);
}

function initYear() {
  const y = $("#year");
  if (y) y.textContent = String(new Date().getFullYear());
}

function initReveal() {
  const els = $$(".reveal");
  if (!els.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      }
    },
    { threshold: 0.12 }
  );

  for (const el of els) io.observe(el);
}

function initSmoothScroll() {
  const links = $$('a[href^="#"]');
  for (const a of links) {
    a.addEventListener("click", (ev) => {
      const href = a.getAttribute("href");
      if (!href || href === "#") return;
      const target = $(href);
      if (!target) return;
      ev.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      history.pushState(null, "", href);
    });
  }
}

function initScrollSpy() {
  const navLinks = $$(".nav-link");
  if (!navLinks.length) return;

  const sections = navLinks
    .map((a) => a.getAttribute("href"))
    .filter(Boolean)
    .map((id) => $(id))
    .filter(Boolean);

  const setActive = (id) => {
    for (const a of navLinks) {
      const is = a.getAttribute("href") === id;
      a.classList.toggle("is-active", is);
      if (is) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      // 一番「見えている」セクションを採用
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => (b.intersectionRatio || 0) - (a.intersectionRatio || 0))[0];
      if (visible?.target?.id) setActive(`#${visible.target.id}`);
    },
    { rootMargin: "-45% 0px -52% 0px", threshold: [0.05, 0.12, 0.2, 0.35] }
  );

  for (const s of sections) io.observe(s);
}

function initMobileNav() {
  const btn = $("#navToggle");
  const nav = $("#mobileNav");
  if (!btn || !nav) return;

  const setOpen = (open) => {
    btn.setAttribute("aria-expanded", String(open));
    nav.hidden = !open;
    btn.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
  };

  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    setOpen(open);
  });

  for (const a of $$(".mobile-link", nav)) {
    a.addEventListener("click", () => setOpen(false));
  }

  // Escで閉じる
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
}

function initThemeToggle() {
  const btn = $("#themeToggle");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    const next = cur === "dark" ? "light" : "dark";
    setTheme(next);
    showToast(next === "dark" ? "ダークテーマ" : "ライトテーマ");
  });
}

function initCopyEmail() {
  const btn = $("#copyEmailBtn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    const email = btn.getAttribute("data-email") || "";
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      showToast("メールをコピーしました");
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = email;
      ta.setAttribute("readonly", "true");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("メールをコピーしました");
    }
  });
}

function animateCount(el, to, duration = 900) {
  const start = performance.now();
  const from = 0;
  const tick = (now) => {
    const t = clamp((now - start) / duration, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    const v = Math.round(from + (to - from) * eased);
    el.textContent = String(v);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function initCounters() {
  const els = $$("[data-count]");
  if (!els.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target;
        const to = Number(el.getAttribute("data-count") || "0");
        animateCount(el, to);
        io.unobserve(el);
      }
    },
    { threshold: 0.6 }
  );

  for (const el of els) io.observe(el);
}

initTheme();
initYear();
initReveal();
initSmoothScroll();
initScrollSpy();
initMobileNav();
initThemeToggle();
initCopyEmail();
initCounters();

