const root = document.documentElement;
const viewToggle = document.querySelector(".view-toggle");
const garden = document.querySelector(".monet-garden");
const waterCanvas = garden.querySelector("canvas");
const reflectionToggle = garden.querySelector(".reflection-toggle");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let monetRequested = false;
let cancelSwitch;
let idlePaint;

function paintWater() {
  if (waterCanvas.hasAttribute("data-painted")) return;

  const context = waterCanvas.getContext("2d");
  if (!context) return;

  context.setTransform(waterCanvas.width, 0, 0, waterCanvas.height, 0, 0);

  // A fixed seed keeps the brushwork in place during a resize or view change.
  let seed = 149;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (colors) => colors[Math.floor(random() * colors.length)];

  function brush(x, y, length, depth, tilt, color, opacity) {
    const bend = (random() - .5) * depth;
    const endY = y + tilt;
    context.fillStyle = color;
    context.globalAlpha = opacity;
    context.beginPath();
    context.moveTo(x, y + bend);
    context.bezierCurveTo(x + length * .22, y - depth, x + length * .85, endY - depth, x + length, endY);
    context.quadraticCurveTo(x + length * .86, endY + depth, x + length * .58, y + depth * .32);
    context.quadraticCurveTo(x + length * .09, y + depth, x, y + bend);
    context.fill();

    context.globalAlpha = opacity * .32;
    context.fillRect(x + length * .18, y - depth, length * .64, depth * .13);
    context.fillRect(x + length * .1, y + depth * .68, length * .45, depth * .17);
  }

  const reeds = ["#4b7267", "#648776", "#849773", "#a9b380", "#c1c796", "#426d68"];
  const shallows = ["#789998", "#a7b7bb", "#8faeba", "#c5c6d9", "#dbd3d9", "#628a96"];
  const shadows = ["#667995", "#586c89", "#526d87", "#828aad", "#aaa5c1", "#8b94b4"];

  // Broken brush marks shift from reflected greenery to deeper violet water.
  for (let mark = 0; mark < 1300; mark += 1) {
    const x = random();
    const y = random();
    const depth = y + Math.sin(x * 7) * .14 + (random() - .5) * .28;
    const palette = depth < .34 ? reeds : depth < .66 ? shallows : shadows;
    const length = .008 + random() ** 2 * (.045 + y * .063);
    brush(x - length / 2, y, length, .002 + random() * .016, (random() - .5) * .025, pick(palette), .32 + random() * .55);
  }

  const banks = [
    { x: .25, y: .22, width: .25, height: .22, colors: reeds },
    { x: .77, y: .31, width: .24, height: .22, colors: ["#476c71", "#60877a", "#799c84", "#9caf7e"] },
    { x: .33, y: .54, width: .28, height: .18, colors: ["#c9c1db", "#b2b5d1", "#ebe0d1", "#adbfc8"] },
    { x: .72, y: .61, width: .25, height: .16, colors: ["#d8b2bc", "#e7c9c8", "#d3cadc", "#b396af", "#eee0c7"] },
    { x: .48, y: .86, width: .35, height: .16, colors: ["#57768a", "#87a6a3", "#b1b1ce", "#ddd0d7", "#7b90a6"] },
  ];

  for (const bank of banks) {
    for (let mark = 0; mark < 130; mark += 1) {
      const x = bank.x + (random() + random() - 1) * bank.width;
      const y = bank.y + (random() + random() - 1) * bank.height;
      const length = .009 + random() ** 2 * .092;
      brush(x - length / 2, y, length, .002 + random() * .008, (random() - .5) * .012, pick(bank.colors), .35 + random() * .58);
    }
  }

  const lilies = [[.27, .58], [.43, .69], [.62, .48], [.72, .76], [.83, .65], [.55, .86]];
  for (const [x, y] of lilies) {
    for (let mark = 0; mark < 20; mark += 1) {
      const padX = x + (random() - .5) * .15;
      const padY = y + (random() - .5) * .065;
      brush(padX, padY, .012 + random() * .05, .003 + random() * .008, -.003, pick(reeds), .78);
    }
    for (let mark = 0; mark < 8; mark += 1) {
      const petalX = x + (random() - .5) * .065;
      const petalY = y - random() * .038;
      brush(petalX, petalY, .006 + random() * .018, .004 + random() * .007,
        (random() - .5) * .014, pick(["#f7e5d7", "#f1cdd5", "#cb8ea8", "#e3adad", "#faf1d7"]), .9);
    }
  }

  waterCanvas.dataset.painted = "";
}

function applyRequestedView() {
  if (monetRequested) root.dataset.view = "monet";
  else delete root.dataset.view;

  garden.hidden = !monetRequested;
}

function paintWaterAfterFrame() {
  if (!monetRequested || waterCanvas.hasAttribute("data-painted")) return;
  // Let the new view reach the screen before drawing a cold canvas.
  requestAnimationFrame(() => setTimeout(() => {
    if (monetRequested && !cancelSwitch) paintWater();
  }, 0));
}

function setRippleOrigin() {
  const button = viewToggle.getBoundingClientRect();
  const x = button.left + button.width / 2;
  const y = button.top + button.height / 2;
  const farthestX = Math.max(x, root.clientWidth - x);
  const farthestY = Math.max(y, root.clientHeight - y);

  root.style.setProperty("--monet-ripple-x", `${x}px`);
  root.style.setProperty("--monet-ripple-y", `${y}px`);
  root.style.setProperty("--monet-ripple-end", `${Math.hypot(farthestX, farthestY)}px`);
}

viewToggle.addEventListener("pointerdown", (event) => {
  if (event.button === 0) viewToggle.setAttribute("data-pressing", "");
});

for (const event of ["pointerup", "pointercancel", "pointerleave"]) {
  viewToggle.addEventListener(event, () => viewToggle.removeAttribute("data-pressing"));
}

viewToggle.addEventListener("click", async () => {
  monetRequested = !monetRequested;
  viewToggle.setAttribute("aria-pressed", String(monetRequested));

  if (idlePaint !== undefined) {
    window.cancelIdleCallback(idlePaint);
    idlePaint = undefined;
  }

  if (cancelSwitch) {
    cancelSwitch();
    applyRequestedView();
    return;
  }

  if (reducedMotion.matches) {
    applyRequestedView();
    paintWaterAfterFrame();
    return;
  }

  try {
    if (typeof document.startViewTransition === "function" && typeof CSS.registerProperty === "function" &&
        CSS.supports("mask-image", "radial-gradient(black, transparent)")) {
      setRippleOrigin();
      root.classList.add("is-view-changing");
      const transition = document.startViewTransition(applyRequestedView);
      // An early reversal skips the snapshots and rejects this promise.
      transition.ready.catch(() => {});
      cancelSwitch = () => transition.skipTransition();
      await transition.finished;
    } else {
      applyRequestedView();
      const fade = document.querySelector("main").animate?.([{ opacity: .65 }, { opacity: 1 }], {
        duration: 220,
        easing: "ease-out",
      });
      if (fade) {
        cancelSwitch = () => fade.cancel();
        await fade.finished;
      }
    }
  } catch {
    applyRequestedView();
  } finally {
    root.classList.remove("is-view-changing");
    root.style.removeProperty("--monet-ripple-x");
    root.style.removeProperty("--monet-ripple-y");
    root.style.removeProperty("--monet-ripple-end");
    cancelSwitch = undefined;
    paintWaterAfterFrame();
  }
});

reflectionToggle.addEventListener("click", () => {
  const paused = garden.toggleAttribute("data-paused");
  reflectionToggle.textContent = paused ? "Resume reflections" : "Pause reflections";
});

viewToggle.hidden = false;
idlePaint = window.requestIdleCallback?.(() => {
  idlePaint = undefined;
  paintWater();
});
