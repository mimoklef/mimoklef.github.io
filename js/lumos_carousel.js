// Sur mobile, les cartes postales de Lumos Culturae défilent en boucle, au doigt ou toutes seules
(function () {
  const track = document.querySelector(".lumos-postcards");
  if (!track || !window.PointerEvent) return;

  const cards = Array.from(track.children);
  const mobile = window.matchMedia("(max-width: 640px)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const AUTO_MS = 4500;

  let centers = [];
  let total = 0;
  let width = 0;
  let position = 0;
  let index = 0;
  let animation = null;
  let auto = null;
  let onScreen = false;
  let touched = false;
  let drag = null;

  const modulo = (value, size) => ((value % size) + size) % size;

  // Chaque carte est replacée du côté où elle est attendue : la file n'a pas de fin
  const render = () => {
    cards.forEach((card, i) => {
      const offset = modulo(centers[i] - position + total / 2, total) - total / 2;
      card.style.setProperty("--x", `${offset + width / 2 - centers[i]}px`);
    });
  };

  const measure = () => {
    const style = getComputedStyle(track);
    const gap = parseFloat(style.columnGap) || 0;
    width = track.clientWidth;
    centers = cards.map((card) => card.offsetLeft + card.offsetWidth / 2);
    total = cards.reduce((sum, card) => sum + card.offsetWidth + gap, 0);
    position = centers[index];
    render();
  };

  const glideTo = (destination) => {
    cancelAnimationFrame(animation);
    const from = position;
    const start = performance.now();
    const duration = calm ? 1 : 420;
    const frame = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      position = from + (destination - from) * (1 - Math.pow(1 - t, 3));
      render();
      if (t < 1) {
        animation = requestAnimationFrame(frame);
      } else {
        position = centers[index];
        render();
      }
    };
    animation = requestAnimationFrame(frame);
  };

  // Va à la carte i par le chemin le plus court, ou dans le sens imposé (1 ou -1)
  const goTo = (i, direction) => {
    index = modulo(i, cards.length);
    let distance = modulo(centers[index] - position, total);
    if (direction ? direction < 0 : distance > total / 2) distance -= total;
    glideTo(position + distance);
  };

  const schedule = () => {
    clearInterval(auto);
    if (mobile.matches && onScreen && !touched && !calm) {
      auto = setInterval(() => goTo(index + 1, 1), AUTO_MS);
    }
  };

  track.addEventListener("pointerdown", (event) => {
    if (!mobile.matches || !event.isPrimary) return;
    touched = true;
    schedule();
    cancelAnimationFrame(animation);
    drag = { id: event.pointerId, x: event.clientX, from: position, lastX: event.clientX, lastTime: event.timeStamp, speed: 0 };
    track.setPointerCapture(event.pointerId);
  });

  track.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const elapsed = event.timeStamp - drag.lastTime;
    if (elapsed > 0) {
      drag.speed = (drag.lastX - event.clientX) / elapsed;
      drag.lastX = event.clientX;
      drag.lastTime = event.timeStamp;
    }
    position = drag.from + drag.x - event.clientX;
    render();
  });

  const release = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const moved = position - drag.from;
    const flick = event.timeStamp - drag.lastTime < 80 ? drag.speed : 0;
    drag = null;
    if (event.type === "pointerup" && (Math.abs(moved) > width * 0.18 || (Math.abs(flick) > 0.3 && Math.abs(moved) > 12))) {
      goTo(index + (moved > 0 ? 1 : -1));
    } else {
      goTo(index);
    }
  };
  track.addEventListener("pointerup", release);
  track.addEventListener("pointercancel", release);

  const setup = () => {
    drag = null;
    cancelAnimationFrame(animation);
    track.classList.toggle("is-carousel", mobile.matches);
    if (mobile.matches) {
      measure();
    } else {
      width = track.clientWidth;
      cards.forEach((card) => card.style.removeProperty("--x"));
    }
    schedule();
  };

  setup();
  // Sur mobile, la barre d'adresse qui se replie déclenche aussi "resize"
  window.addEventListener("resize", () => {
    if (track.clientWidth !== width) setup();
  });
  window.addEventListener("load", setup);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (onScreen && mobile.matches && !drag) measure();
      schedule();
    }, { threshold: 0.4 }).observe(track);
  }
})();
