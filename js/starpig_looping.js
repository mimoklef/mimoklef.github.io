// L'avion de Starpig se balade librement dans son bloc : virages, loopings, trajets au hasard
(function () {
  const sky = document.querySelector(".starpig-sky");
  const plane = sky && sky.querySelector(".starpig-plane");

  if (!plane || !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const TAU = Math.PI * 2;
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  let width, height, size, speed, radius, margin;
  let x, y, angle = 0, turn = 0;
  let target = null, targetAge = 0;
  let loopLeft = 0, loopSide = 1, nextLoop = 2;
  let smokeDistance = 0;
  let visible = false, running = false, lastTime = null;

  const measure = () => {
    width = sky.clientWidth;
    height = sky.clientHeight;
    size = clamp(width * 0.08, 52, 84);
    speed = clamp(width * 0.24, 150, 290);
    radius = clamp(Math.min(width, height) * 0.16, 42, 66);
    margin = size * 0.6;
    plane.style.setProperty("--plane", size + "px");
  };

  const pickTarget = () => {
    for (let i = 0; i < 8; i++) {
      target = { x: random(margin, width - margin), y: random(margin, height - margin) };
      if (Math.hypot(target.x - x, target.y - y) > Math.min(width, height) * 0.5) break;
    }
    targetAge = 0;
  };

  // Un looping n'est lancé que s'il tient en entier dans le bloc
  const tryLoop = () => {
    const sides = Math.random() < 0.5 ? [1, -1] : [-1, 1];
    for (const side of sides) {
      const cx = x - Math.sin(angle) * radius * side;
      const cy = y + Math.cos(angle) * radius * side;
      const room = radius + margin * 0.6;
      if (cx > room && cx < width - room && cy > room && cy < height - room) {
        loopSide = side;
        loopLeft = TAU * (Math.random() < 0.25 ? 2 : 1);
        nextLoop = random(3, 7);
        return;
      }
    }
  };

  const puff = () => {
    const smoke = document.createElement("span");
    smoke.className = "starpig-smoke";
    smoke.style.left = `${x - Math.cos(angle) * size * 0.55}px`;
    smoke.style.top = `${y - Math.sin(angle) * size * 0.55}px`;
    smoke.addEventListener("animationend", () => smoke.remove());
    sky.insertBefore(smoke, plane);
  };

  const step = (dt) => {
    const maxTurn = speed / radius;

    if (loopLeft > 0) {
      turn = maxTurn * loopSide;
      loopLeft -= maxTurn * dt;
    } else {
      targetAge += dt;
      nextLoop -= dt;
      if (Math.hypot(target.x - x, target.y - y) < size || targetAge > 3.5) pickTarget();

      // S'il fonce vers un bord, il vire vers le centre avant de le toucher
      const nose = radius * 1.5;
      const aheadX = x + Math.cos(angle) * nose;
      const aheadY = y + Math.sin(angle) * nose;
      const nearEdge = aheadX < margin || aheadX > width - margin ||
        aheadY < margin || aheadY > height - margin;
      const goal = nearEdge ? { x: clamp(x, width * 0.3, width * 0.7), y: height / 2 } : target;

      const wanted = Math.atan2(goal.y - y, goal.x - x);
      const gap = Math.atan2(Math.sin(wanted - angle), Math.cos(wanted - angle));
      const steer = clamp(gap * (nearEdge ? 6 : 2.5), -maxTurn, maxTurn);
      turn += (steer - turn) * Math.min(1, dt * (nearEdge ? 14 : 7));
      if (nextLoop <= 0 && !nearEdge) tryLoop();
    }

    angle += turn * dt;
    x += Math.cos(angle) * speed * dt;
    y += Math.sin(angle) * speed * dt;

    smokeDistance += speed * dt;
    if (smokeDistance > 24) {
      smokeDistance = 0;
      puff();
    }

    plane.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angle}rad)`;
  };

  const frame = (now) => {
    if (!visible) {
      running = false;
      lastTime = null;
      return;
    }
    // Pas de bond si l'onglet était en pause
    const dt = lastTime === null ? 0 : Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    step(dt);
    requestAnimationFrame(frame);
  };

  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (!visible || running) return;
    measure();
    if (x === undefined) {
      x = -size;
      y = height * 0.6;
      pickTarget();
      plane.style.visibility = "visible";
    }
    running = true;
    requestAnimationFrame(frame);
  }, { threshold: 0.1 }).observe(sky);

  window.addEventListener("resize", () => {
    if (x === undefined) return;
    measure();
    x = clamp(x, 0, width);
    y = clamp(y, 0, height);
    loopLeft = 0;
    pickTarget();
  });
})();
