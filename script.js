
/* Home page scripts: drawing board, "about" animation, nav highlighting.
   (The theme toggle lives in theme.js.) */


/* ---------- 1. Drawing board ----------
   Mouse and pen draw. On touch screens one finger draws, two fingers scroll the page. */
function initDrawingBoard() {
  const canvas = document.querySelector("#home canvas");
  const ctx = canvas.getContext("2d");


  let drawing = false;
  let last = null;
  let size = { w: 0, h: 0, ratio: 1 };
  const touches = new Map(); // active fingers: id -> {x, y}
  let lastMid = null;        // centre point of two fingers
  const backup = document.createElement("canvas"); // the drawing as it was before this touch
  let pending = { x: 0, y: 0 };                    // scroll waiting for the next frame
  let frame = 0;

  // The script handles touch itself, so the browser must not scroll or zoom on the canvas
  canvas.style.touchAction = "none";


  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function middle() {
    const [a, b] = [...touches.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  // Match the canvas to its CSS size (and stay sharp on retina screens).
  // Resizing a canvas wipes it, so we copy the drawing and put it back.
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === size.w && rect.height === size.h && ratio === size.ratio) return;

    const saved = document.createElement("canvas");
    saved.width = canvas.width;
    saved.height = canvas.height;
    saved.getContext("2d").drawImage(canvas, 0, 0);

    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.drawImage(saved, 0, 0, saved.width / size.ratio, saved.height / size.ratio);

    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    size = { w: rect.width, h: rect.height, ratio };
  }

  function line(from, to) {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  // Scroll once per frame, instead of once per finger movement (smoother)
  function scrollSoon(dx, dy) {
    pending.x += dx;
    pending.y += dy;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      window.scrollBy({ left: pending.x, top: pending.y, behavior: "instant" });
      pending = { x: 0, y: 0 };
      frame = 0;
    });
  }

  // A second finger means "scroll", so remove any mark the first finger just made
  function undoStroke() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(backup, 0, 0);
    ctx.restore();
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId); // keep receiving moves if the pointer leaves the canvas

    if (e.pointerType === "touch") {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size >= 2) {   // second finger: stop drawing, start scrolling
        if (drawing) undoStroke();
        drawing = false;
        lastMid = middle();
        return;
      }
    }

    if (e.pointerType === "touch") {
      backup.width = canvas.width;
      backup.height = canvas.height;
      backup.getContext("2d").drawImage(canvas, 0, 0);
    }

    drawing = true;
    last = point(e);
    line(last, { x: last.x + 0.01, y: last.y }); // a dot for a simple click
  });

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" && touches.has(e.pointerId)) {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size >= 2) {   // two fingers: scroll the page
        const mid = middle();
        scrollSoon(lastMid.x - mid.x, lastMid.y - mid.y);
        lastMid = mid;
        return;
      }
    }

    if (!drawing) return;
    const next = point(e);
    line(last, next);
    last = next;
  });

  function end(e) {
    touches.delete(e.pointerId);
    drawing = false; // a finger left after scrolling doesn't start drawing; lift and touch again
    lastMid = null;
  }

  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);

  window.addEventListener("resize", resize);
  resize();
}


/* ---------- 2. "About" tagline slides in once ---------- */
function initAboutAnimation() {
  const tagline = document.querySelector(".tagline");

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    tagline.classList.add("is-visible");
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible", "animate__animated", "animate__slideInRight");
      observer.unobserve(entry.target); // play once
    });
  }, { threshold: 0.3 });

  observer.observe(tagline);
}


/* ---------- 3. Strike through the nav link of the section in view ---------- */
function initNavSpy() {
  const navLinks = document.querySelectorAll('.site-nav li a[href^="#"]');

  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.removeAttribute("aria-current"));
      document
        .querySelector(`.site-nav li a[href="#${entry.target.id}"]`)
        ?.setAttribute("aria-current", "true");
    });
  }, { rootMargin: "-50% 0px -50% 0px" }); // a section counts when it crosses the middle of the screen

  document.querySelectorAll("main section[id]").forEach((s) => spy.observe(s));
}


initDrawingBoard();
initAboutAnimation();
initNavSpy();

