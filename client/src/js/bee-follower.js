/**
 * Floating mini OlympIQ winged owl mascot that smoothly follows the pointer
 * on desktop viewports and hides automatically during active exams.
 */
(() => {
  const finePointer = window.matchMedia("(pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!finePointer.matches || reducedMotion.matches || document.querySelector(".bee-follower")) {
    return;
  }

  const OFFSET_X = 20;
  const OFFSET_Y = -20;
  const FOLLOW_SPEED = 0.13;

  const isExamFocused = () =>
    document.documentElement.classList.contains("exam-focus-active") ||
    Boolean(document.querySelector(".exam-content, .guest-exam-wide"));

  const buddy = document.createElement("div");
  buddy.className = "bee-follower";
  buddy.setAttribute("aria-hidden", "true");
  buddy.innerHTML = `
    <svg viewBox="0 0 48 48" width="36" height="36" fill="none">
      <!-- Fluttering wings -->
      <ellipse class="bee-wing bee-wing-back" cx="31" cy="19" rx="7" ry="10.5" transform="rotate(26 31 19)" />
      <ellipse class="bee-wing bee-wing-front" cx="17" cy="19" rx="7" ry="10.5" transform="rotate(-26 17 19)" />
      <!-- Golden star sparkle above head -->
      <path d="M24 3l1.6 3.4 3.4 1.6-3.4 1.6L24 13l-1.6-3.4L19 8l3.4-1.6L24 3Z" fill="#fbbf24" />
      <!-- Cute ear tufts -->
      <path d="M13 18l5-4 4 3M35 18l-5-4-4 3" stroke="#143752" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Rounded teal owl body -->
      <ellipse cx="24" cy="29" rx="12.5" ry="12" fill="#14b8a6" stroke="#143752" stroke-width="2.2" />
      <!-- Cozy cream belly -->
      <ellipse cx="24" cy="33" rx="7.5" ry="6.5" fill="#d9faf4" />
      <!-- Oversized white glasses & sparkling eyes -->
      <circle cx="19" cy="24" r="5" fill="#ffffff" stroke="#143752" stroke-width="2" />
      <circle cx="29" cy="24" r="5" fill="#ffffff" stroke="#143752" stroke-width="2" />
      <path d="M23.5 24h1" stroke="#143752" stroke-width="2" />
      <circle cx="19" cy="24" r="2.1" fill="#143752" />
      <circle cx="29" cy="24" r="2.1" fill="#143752" />
      <circle cx="19.7" cy="23.2" r="0.8" fill="#ffffff" />
      <circle cx="29.7" cy="23.2" r="0.8" fill="#ffffff" />
      <!-- Rosy cheeks & smiling beak -->
      <circle cx="14.5" cy="28" r="1.8" fill="#fb7185" fill-opacity="0.7" />
      <circle cx="33.5" cy="28" r="1.8" fill="#fb7185" fill-opacity="0.7" />
      <path d="M22 27.5l2 3 2-3Z" fill="#fbbf24" stroke="#143752" stroke-width="1.4" stroke-linejoin="round" />
    </svg>
  `;
  document.body.appendChild(buddy);

  let targetX = -100;
  let targetY = -100;
  let currentX = -100;
  let currentY = -100;
  let facing = 1;
  let visible = false;
  let rafId = 0;

  const hideBuddy = () => {
    visible = false;
    buddy.classList.remove("is-visible");
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const animate = (time) => {
    if (isExamFocused()) {
      hideBuddy();
      return;
    }

    const dx = targetX - currentX;
    const dy = targetY - currentY;

    currentX += dx * FOLLOW_SPEED;
    currentY += dy * FOLLOW_SPEED;

    if (Math.abs(dx) > 1.4) {
      facing = dx > 0 ? 1 : -1;
    }

    const bob = Math.sin(time * 0.008) * 3;
    const tilt = Math.max(-12, Math.min(12, dx * 0.16));

    buddy.style.transform = `translate3d(${currentX.toFixed(1)}px, ${(currentY + bob).toFixed(1)}px, 0) scaleX(${facing}) rotate(${tilt.toFixed(1)}deg)`;
    rafId = window.requestAnimationFrame(animate);
  };

  const showAt = (clientX, clientY) => {
    if (isExamFocused()) {
      hideBuddy();
      return;
    }

    targetX = clientX + OFFSET_X;
    targetY = clientY + OFFSET_Y;

    if (!visible) {
      currentX = targetX;
      currentY = targetY;
      visible = true;
      buddy.classList.add("is-visible");
      if (!rafId) {
        rafId = window.requestAnimationFrame(animate);
      }
    }
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") {
        return;
      }
      showAt(event.clientX, event.clientY);
    },
    { passive: true }
  );

  document.addEventListener("mouseleave", hideBuddy);
  window.addEventListener("blur", hideBuddy);
})();
