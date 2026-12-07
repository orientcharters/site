// 1. Find where the object sits inside its 1440x1080 image, so it turns around
//    its own middle and not the middle of the frame.
function measure(img) {
  try {
    const w = 144, h = 108;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    let left = w, right = -1, top = h, bottom = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 60) {
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
    }
    if (right < 0) return;
    img.style.setProperty("--cx", `${((left + right + 1) / 2 / w) * 100}%`);
    img.style.setProperty("--cy", `${((top + bottom + 1) / 2 / h) * 100}%`);
  } catch {
    // Browsers block this when the page is opened as a file. Use a local server.
  }
}

for (const img of document.querySelectorAll("[data-measure]")) {
  if (img.complete && img.naturalWidth) measure(img);
  else img.addEventListener("load", () => measure(img), { once: true });
}

// 2. Throw the items onto the table once enough of the frame is visible.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (const scene of document.querySelectorAll("[data-throw-at]")) {
    scene.classList.add("waiting");
    const observer = new IntersectionObserver(
      async (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        const items = [...scene.querySelectorAll(".thrown")];
        await Promise.allSettled(items.map((img) => img.decode()));
        scene.classList.replace("waiting", "landed");
      },
      { threshold: Number(scene.dataset.throwAt) }
    );
    observer.observe(scene);
  }
}

// 3. Older browsers only: work out scroll progress by hand.
if (!CSS.supports("animation-timeline", "--scene")) {
  document.documentElement.classList.add("no-timeline");
  const scenes = [...document.querySelectorAll(".scene")];
  const update = () => {
    for (const scene of scenes) {
      const { top, height } = scene.getBoundingClientRect();
      const p = (innerHeight - top) / (innerHeight + height);
      scene.style.setProperty("--p", Math.min(1, Math.max(0, p)));
    }
  };
  addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  addEventListener("resize", update);
  addEventListener("load", update);
  update();
}
