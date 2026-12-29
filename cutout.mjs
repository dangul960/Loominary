let worker,
  release,
  chain = Promise.resolve();
function stop() {
  worker?.terminate();
  worker = null;
}
function predict(pixels) {
  const run = () =>
    new Promise((ok, no) => {
      clearTimeout(release);
      worker ??= new Worker(new URL("./segment.mjs", import.meta.url), {
        type: "module",
      });
      const fail = (err) => {
        clearTimeout(limit);
        stop();
        console.warn(err);
        no(
          Error(
            "Cutout unavailable. Connect once to load the model, then try again.",
          ),
        );
      };
      const limit = setTimeout(() => fail("Model timed out"), 60000);
      worker.onerror = fail;
      worker.onmessage = ({ data }) => {
        if (data.error) return fail(data.error);
        clearTimeout(limit);
        release = setTimeout(stop, 45000);
        ok(data.mask);
      };
      worker.postMessage(pixels, [pixels.buffer]);
    });
  chain = chain.then(run, run);
  return chain;
}
function surface(w, h) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
}
const retry =
  "Could not isolate a garment. Lay one piece flat with space around the edges on a contrasting surface.";
export async function isolate(file) {
  let img = new Image(),
    url = URL.createObjectURL(file);
  try {
    img.src = url;
    try {
      await img.decode();
    } catch {
      throw Error("Cannot read this photo. Try a JPEG or PNG.");
    }
    let scale = Math.min(1, 1024 / Math.max(img.width, img.height)),
      w = Math.round(img.width * scale),
      h = Math.round(img.height * scale);
    if (Math.min(w, h) < 30) throw Error(retry);
    const src = surface(w, h),
      small = surface(320, 320);
    src.fillStyle = "white";
    src.fillRect(0, 0, w, h);
    src.drawImage(img, 0, 0, w, h);
    small.drawImage(src.canvas, 0, 0, 320, 320);
    const rgb = small.getImageData(0, 0, 320, 320).data;
    const prob = await predict(rgb.slice());
    let lo = 1,
      hi = 0;
    for (let v of prob) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    if (!(hi - lo > 0.25 && hi > 0.4)) throw Error(retry);
    // Remove trapped background between sleeves when its color is common along the frame.
    const hist = new Uint32Array(4096),
      fg = new Uint32Array(4096);
    function bin(j) {
      return (
        (rgb[j * 4] >> 4) * 256 +
        (rgb[j * 4 + 1] >> 4) * 16 +
        (rgb[j * 4 + 2] >> 4)
      );
    }
    for (let j = 0; j < prob.length; j++) {
      let x = j % 320,
        y = Math.floor(j / 320);
      if (prob[j] < 0.1 && (x < 24 || x > 295 || y < 24 || y > 295))
        hist[bin(j)]++;
      if (prob[j] > 0.8) fg[bin(j)]++;
    }
    for (let j = 0; j < prob.length; j++) {
      let b = bin(j);
      if (hist[b] > 45 && hist[b] > fg[b] * 1.5) prob[j] *= 0.15;
    }
    let mask = surface(w, h),
      out = surface(w, h),
      original = src.getImageData(0, 0, w, h).data;
    function adjust(threshold) {
      let data = small.createImageData(320, 320);
      for (let j = 0; j < prob.length; j++)
        data.data[j * 4 + 3] =
          255 * (0.5 + ((prob[j] - lo) / (hi - lo) - threshold / 100) * 4);
      small.putImageData(data, 0, 0);
      mask.clearRect(0, 0, w, h);
      mask.drawImage(small.canvas, 0, 0, w, h);
    }
    function compose() {
      out.globalCompositeOperation = "source-over";
      out.drawImage(src.canvas, 0, 0);
      out.globalCompositeOperation = "destination-in";
      out.drawImage(mask.canvas, 0, 0);
    }
    function render() {
      let a = mask.getImageData(0, 0, w, h).data,
        left = w,
        right = 0,
        top = h,
        bottom = 0,
        count = 0,
        edges = 0;
      let bins = new Map();
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let k = 4 * (y * w + x);
          if (a[k + 3] < 100) continue;
          left = Math.min(left, x);
          top = Math.min(top, y);
          right = Math.max(right, x);
          bottom = Math.max(bottom, y);
          count++;
          if (!x || !y || x === w - 1 || y === h - 1) edges++;
          if (count % 16 === 0) {
            let r = original[k],
              g = original[k + 1],
              b = original[k + 2],
              id = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5),
              v = bins.get(id) || [0, 0, 0, 0];
            v[0] += r;
            v[1] += g;
            v[2] += b;
            v[3]++;
            bins.set(id, v);
          }
        }
      if (
        count < w * h * 0.015 ||
        count > w * h * 0.91 ||
        edges > (w + h) * 0.9
      )
        throw Error(retry);
      compose();
      let canvas = surface(640, 640),
        dw = right - left + 1,
        dh = bottom - top + 1,
        r = 580 / Math.max(dw, dh);
      canvas.fillStyle = "white";
      canvas.fillRect(0, 0, 640, 640);
      canvas.imageSmoothingQuality = "high";
      canvas.drawImage(
        out.canvas,
        left,
        top,
        dw,
        dh,
        (640 - dw * r) / 2,
        (640 - dh * r) / 2,
        dw * r,
        dh * r,
      );
      let [red, green, blue, n] = [...bins.values()].sort(
        (a, b) => b[3] - a[3],
      )[0];
      return {
        src: canvas.canvas.toDataURL("image/jpeg", 0.91),
        color: closest(red / n, green / n, blue / n),
      };
    }
    function refine(canvas, mode, size, onchange) {
      canvas.width = w;
      canvas.height = h;
      let g = canvas.getContext("2d");
      function draw() {
        compose();
        g.clearRect(0, 0, w, h);
        g.drawImage(out.canvas, 0, 0);
      }
      draw();
      let prev;
      function paint(e) {
        if (!prev) return;
        let rect = canvas.getBoundingClientRect(),
          x = ((e.clientX - rect.left) * w) / rect.width,
          y = ((e.clientY - rect.top) * h) / rect.height;
        const turn = document.documentElement.dataset.turn;
        if (turn === "left") [x, y] = [w * (1 - y / h), (h * x) / w];
        if (turn === "right") [x, y] = [(w * y) / h, h * (1 - x / w)];
        mask.save();
        mask.globalCompositeOperation =
          mode.value === "Erase" ? "destination-out" : "source-over";
        mask.lineWidth = (+size.value * w) / (turn ? rect.height : rect.width);
        mask.lineCap = "round";
        mask.beginPath();
        mask.moveTo(prev.x ?? x + 0.01, prev.y ?? y);
        mask.lineTo(x, y);
        mask.stroke();
        mask.restore();
        prev = { x, y };
        draw();
      }
      canvas.onpointerdown = (e) => {
        canvas.setPointerCapture(e.pointerId);
        prev = {};
        paint(e);
      };
      canvas.onpointermove = paint;
      canvas.onlostpointercapture = () => {
        prev = null;
        onchange();
      };
      return draw;
    }
    adjust(50);
    return { adjust, render, refine };
  } finally {
    URL.revokeObjectURL(url);
  }
}
function closest(r, g, b) {
  if (b < 100 && b - r > 15 && b - g > 9 && b > 1.35 * r) return "Navy";
  if (g - r > 19 && b - r > 19 && Math.abs(g - b) < 17 && g < 145)
    return "Teal";
  let colors = {
    Black: "19191d",
    Charcoal: "414149",
    Gray: "88888a",
    Silver: "c5c5ca",
    White: "f6f6f6",
    Ivory: "f3ebd6",
    Beige: "cbb89c",
    Tan: "b78a5d",
    Brown: "674432",
    Navy: "1e2e51",
    Blue: "3d67a1",
    "Light blue": "99bce3",
    Teal: "196365",
    Green: "326345",
    Olive: "676435",
    Yellow: "e3c044",
    Orange: "d87532",
    Red: "b52c30",
    Burgundy: "691929",
    Pink: "e59ba9",
    Purple: "714983",
    Lavender: "b8a3cc",
  };
  let distance = ([, hex]) =>
    Math.hypot(
      ...[r, g, b].map((c, i) => c - parseInt(hex.slice(2 * i, 2 * i + 2), 16)),
    );
  return Object.entries(colors).sort((a, b) => distance(a) - distance(b))[0][0];
}
