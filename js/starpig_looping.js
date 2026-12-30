// L'avion de Starpig traverse son bloc et fait un looping quand on arrive dessus
(function () {
  const sky = document.querySelector(".starpig-sky");
  const plane = sky && sky.querySelector(".starpig-plane");

  if (!plane || !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const PAUSE_MS = 6000;
  let visible = false;
  let flying = false;
  let timer = null;

  const fly = () => {
    timer = null;
    if (!visible || flying) return;
    flying = true;

    const width = sky.clientWidth;
    const height = sky.clientHeight;
    const size = Math.min(84, Math.max(52, width * 0.08));
    const radius = Math.min(height * 0.3, width * 0.24, 150);
    const centerX = width / 2;
    const bottomY = height / 2 + radius;
    const start = -size;
    const leg = centerX - start;
    const loop = 2 * Math.PI * radius;
    const total = 2 * leg + loop;
    const speed = Math.min(520, Math.max(260, width * 0.42));
    let startTime = null;
    let lastSmoke = 0;

    plane.style.setProperty("--plane", size + "px");

    const frame = (now) => {
      if (startTime === null) startTime = now;
      const distance = ((now - startTime) / 1000) * speed;

      if (distance >= total) {
        plane.style.visibility = "hidden";
        flying = false;
        if (visible) timer = setTimeout(fly, PAUSE_MS);
        return;
      }

      let x;
      let y = bottomY;
      let angle = 0;
      if (distance < leg) {
        x = start + distance;
      } else if (distance < leg + loop) {
        angle = (distance - leg) / radius;
        x = centerX + radius * Math.sin(angle);
        y = bottomY - radius + radius * Math.cos(angle);
      } else {
        x = centerX + distance - leg - loop;
      }

      plane.style.visibility = "visible";
      plane.style.transform =
        `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${-angle}rad)`;

      if (now - lastSmoke > 60) {
        lastSmoke = now;
        const smoke = document.createElement("span");
        smoke.className = "starpig-smoke";
        smoke.style.left = `${x - Math.cos(angle) * size * 0.55}px`;
        smoke.style.top = `${y + Math.sin(angle) * size * 0.55}px`;
        smoke.addEventListener("animationend", () => smoke.remove());
        sky.insertBefore(smoke, plane);
      }

      requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
  };

  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    clearTimeout(timer);
    timer = null;
    if (visible && !flying) timer = setTimeout(fly, 400);
  }, { threshold: 0.35 }).observe(sky);
})();
