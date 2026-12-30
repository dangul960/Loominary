// Decode per-output int8 weights once. All garment inference stays on-device.
const layers = [600, 72, 36, 10];
export function decodeModel(buffer) {
  if (
    buffer.byteLength !== 47100 ||
    new DataView(buffer).getUint32(0) !== 0x4c4d3138
  )
    throw Error("Invalid model");
  let offset = 4;
  const weights = [];
  for (let i = 1; i < layers.length; i++) {
    const columns = layers[i],
      count = columns * layers[i - 1];
    const scale = new Float32Array(buffer, offset, columns);
    const bias = new Float32Array(buffer, offset + 4 * columns, columns);
    offset += 8 * columns;
    const packed = new Int8Array(buffer, offset, count);
    offset += count;
    const matrix = Float32Array.from(packed, (v, j) => v * scale[j % columns]);
    if (!bias.every(Number.isFinite) || !matrix.every(Number.isFinite))
      throw Error("Invalid model");
    weights.push({ bias, matrix });
  }
  return weights;
}
let model;
async function classifier() {
  model ??= fetch(new URL("./garments.bin", import.meta.url))
    .then(async (response) => {
      if (!response.ok) throw Error();
      return decodeModel(await response.arrayBuffer());
    })
    .catch(() => {
      model = null;
      return null;
    });
  return model;
}
const angles = Array.from({ length: 8 }, (_, i) => [
  Math.cos((i * Math.PI) / 8),
  Math.sin((i * Math.PI) / 8),
]);
// Eight edge orientations per 4x4 patch complement the normalized silhouette.
function visualFeatures(input) {
  const features = new Float32Array(600);
  features.set(input);
  for (let i = 0; i < 400; i++) {
    const x = i % 20,
      y = Math.floor(i / 20);
    const dx = (x < 19 ? input[i + 1] : 0) - (x ? input[i - 1] : 0);
    const dy = (y < 19 ? input[i + 20] : 0) - (y ? input[i - 20] : 0);
    if (!dx && !dy) continue;
    const base = 400 + 8 * ((y >> 2) * 5 + (x >> 2));
    for (let j = 0; j < 8; j++) {
      const c = angles[j][0],
        s = angles[j][1];
      features[base + j] += Math.max(
        0,
        0.99 * Math.abs(dx * c + dy * s) - 0.84 * Math.abs(dy * c - dx * s),
      );
    }
  }
  for (let i = 400; i < 600; i += 8) {
    let norm = 0.1;
    for (let j = i; j < i + 8; j++) norm += features[j] ** 2;
    const scale = 2 / Math.sqrt(norm);
    for (let j = i; j < i + 8; j++) features[j] *= scale;
  }
  return features;
}
function classify(weights, pixels) {
  let input = visualFeatures(pixels);
  for (const { bias, matrix } of weights) {
    const output = bias.slice();
    for (let i = 0; i < input.length; i++) {
      const x = input[i];
      if (!x) continue;
      const base = i * output.length;
      for (let j = 0; j < output.length; j++) output[j] += x * matrix[base + j];
    }
    if (output.length !== 10)
      for (let j = 0; j < output.length; j++)
        output[j] = Math.max(0, output[j]);
    input = output;
  }
  const peak = Math.max(...input),
    probs = Array.from(input, (x) => Math.exp(x - peak));
  const sum = probs.reduce((a, b) => a + b);
  return probs.map((v) => v / sum);
}
export function predictGarment(weights, pixels) {
  const p = classify(weights, pixels);
  if (Math.max(...p) > 0.75) return p;
  // Recheck ambiguous bright garments with less glare and a mirrored view.
  let bright = 0,
    occupied = 0;
  for (const v of pixels) {
    if (v > 0.9) bright++;
    if (v > 0) occupied++;
  }
  if (bright * 2 <= occupied) return p;
  const flipped = new Float32Array(400);
  for (let i = 0; i < 400; i++) {
    const v = pixels[i + 19 - 2 * (i % 20)];
    flipped[i] = v ? 0.58 + (v - 0.58) * 0.55 : 0;
  }
  const q = classify(weights, flipped);
  return p.map((v, j) => (v + q[j]) / 2);
}
function recognize(weights, out, left, top, dw, dh) {
  // Keep photo entry usable if the classifier file failed to load.
  if (!weights)
    return {
      type: dh > dw * 1.7 ? "Bottom" : dw > dh * 1.65 ? "Shoes" : "Top",
      confidence: 0,
    };
  const pixels = surface(20, 20),
    k = 20 / Math.max(dw, dh),
    w = Math.max(1, Math.round(k * dw)),
    h = Math.max(1, Math.round(k * dh));
  pixels.imageSmoothingQuality = "high";
  pixels.drawImage(
    out.canvas,
    left,
    top,
    dw,
    dh,
    (20 - w) >> 1,
    (20 - h) >> 1,
    w,
    h,
  );
  const rgba = pixels.getImageData(0, 0, 20, 20).data;
  const x = Float32Array.from({ length: 400 }, (_, i) => {
    const j = i * 4,
      alpha = rgba[j + 3] / 255;
    const luma =
      (rgba[j] * 0.3 + rgba[j + 1] * 0.59 + rgba[j + 2] * 0.11) * alpha;
    return alpha < 0.22 ? 0 : 0.58 + 0.42 * Math.min(1, luma / 190);
  });
  const p = predictGarment(weights, x);
  if (!p.every(Number.isFinite)) return null;
  const labels = [
    ["Top", "tee"],
    ["Bottom", "trousers"],
    ["Top", "sweater"],
    ["Dress", "dress"],
    ["Coat", "coat"],
    ["Shoes", "sandals"],
    ["Top", "shirt"],
    ["Shoes", "sneakers"],
    ["Accessory", "bag"],
    ["Shoes", "boots"],
  ];
  const types = {};
  labels.forEach(([type], j) => (types[type] = (types[type] || 0) + p[j]));
  const [type, confidence] = Object.entries(types).sort(
    (a, b) => b[1] - a[1],
  )[0];
  const j = labels.reduce(
    (best, [category], idx) =>
      category === type && (best < 0 || p[idx] > p[best]) ? idx : best,
    -1,
  );
  return { type, confidence, name: labels[j][1] };
}
// Editable defaults, not measured fabric composition or weatherproofing.
const presets = {
  tee: [76, "Cotton", 1],
  trousers: [49, "Twill", 2],
  sweater: [23, "Knit", 1],
  dress: [65, "Woven fabric", 2],
  coat: [12, "Wool blend", 2],
  sandals: [90, "", 1],
  shirt: [58, "Cotton", 2],
  sneakers: [null, "Mesh", 1],
  bag: [null, "", 1],
  boots: [24, "Leather", 2],
  Top: [55, "", 1],
  Bottom: [null, "", 1],
  Dress: [65, "", 2],
  Midlayer: [35, "Knit", 1],
  Coat: [20, "", 2],
  Shoes: [null, "", 1],
  Hat: [null, "", 1],
  Scarf: [20, "Knit", 1],
  Gloves: [15, "", 1],
  Belt: [null, "", 2],
  Accessory: [null, "", 1],
};
export function photoDefaults(guess, color, category = guess.type) {
  const label =
    category === guess.type && guess.confidence >= 0.5 && guess.name
      ? guess.name
      : category;
  const [season, material, level] = presets[label] || presets.Accessory;
  return {
    name: [color.trim(), label.toLowerCase()].filter(Boolean).join(" "),
    type: category,
    color,
    material,
    formOverride: String(level),
    weatherMode: season == null ? "any" : "specific",
    season: season ?? 50,
  };
}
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
// Recover connected fabric where the model fades at cuffs, hems and folds.
// A color shared with the background never vetoes a confident prediction.
export function garmentMask(prob, rgb, width, lo = 0, hi = 1) {
  const scores = new Float32Array(prob.length);
  const queue = new Uint32Array(prob.length);
  const border = new Uint32Array(4096), fabric = new Uint32Array(4096);
  const bin = k => (rgb[k] >> 4) * 256 + (rgb[k + 1] >> 4) * 16 + (rgb[k + 2] >> 4);
  let end = 0;
  for (let j = 0; j < scores.length; j++) {
    const p = scores[j] = (prob[j] - lo) / (hi - lo);
    const x = j % width;
    if (p >= 0.65) {
      fabric[bin(4 * j)]++;
      queue[end++] = j;
    } else if (p < 0.1 && (x < 12 || x >= width - 12 ||
      j < 12 * width || j >= scores.length - 12 * width)) {
      border[bin(4 * j)]++;
    }
  }
  const seen = new Uint8Array(scores.length);
  function extend(from, to) {
    if (seen[to] || scores[to] >= 0.65) return;
    const k = to * 4, b = bin(k);
    if (fabric[b] < 12 || fabric[b] < 4 * border[b]) return;
    for (let c = 0; c < 3; c++)
      if (Math.abs(rgb[k + c] - rgb[4 * from + c]) > 22) return;
    seen[to] = 1;
    scores[to] = Math.max(scores[to], 0.43);
    queue[end++] = to;
  }
  // Bound growth to 12 pixels on the 320px inference grid.
  let head = 0;
  for (let step = 0; step < 12 && head < end; step++) {
    const stop = end;
    while (head < stop) {
      const j = queue[head++];
      if (j % width) extend(j, j - 1);
      if (j % width !== width - 1) extend(j, j + 1);
      if (j >= width) extend(j, j - width);
      if (j + width < scores.length) extend(j, j + width);
    }
  }
  return scores;
}

// Only remove tiny disconnected flecks. Never shrink the main silhouette,
// fill deliberate gaps, or discard a second shoe.
export function cleanFlecks(alpha, width) {
  const n = alpha.length / 4, limit = Math.floor(n * 0.00045);
  const visited = new Uint8Array(n), queue = new Uint32Array(n);
  let count = 0;
  function visit(j) {
    if (visited[j] || alpha[j * 4 + 3] < 12) return;
    visited[j] = 1;
    queue[count++] = j;
  }
  for (let start = 0; start < n; start++) {
    if (visited[start] || alpha[start * 4 + 3] < 12) continue;
    count = 0;
    visit(start);
    for (let i = 0; i < count; i++) {
      const j = queue[i], x = j % width;
      for (let row = j - width; row <= j + width; row += width) {
        if (row < 0 || row >= n) continue;
        if (x) visit(row - 1);
        visit(row);
        if (x < width - 1) visit(row + 1);
      }
    }
    if (count <= limit)
      for (let i = 0; i < count; i++) alpha[queue[i] * 4 + 3] = 0;
  }
}

// On a white studio backdrop, neutral shadows can cling to colored cloth.
// Only fade those shadows near the outer edge and skip neutral fabrics.
export function clearBackdropShadow(pixels, mask, width) {
  const n = pixels.length / 4;
  let total = 0, white = 0, solid = 0, colored = 0;
  const chroma = k => Math.max(pixels[k], pixels[k+1], pixels[k+2]) -
    Math.min(pixels[k], pixels[k+1], pixels[k+2]);
  for (let j = 0; j < n; j += 3) {
    const k = j * 4;
    if (mask[k+3] > 240) {
      solid++;
      if (chroma(k) >= 12) colored++;
    } else if (mask[k+3] === 0) {
      total++;
      if (pixels[k] > 240 && chroma(k) < 8) white++;
    }
  }
  if (!total || !solid || white < total * 0.85 || colored < solid * 0.9) return;
  const radius = Math.max(2, Math.round(Math.sqrt(n) / 32));
  const edge = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    const k = j * 4;
    if (!mask[k+3] || pixels[k] < 145 || chroma(k) >= 11) continue;
    const x = j % width;
    if ((j >= width*radius && !mask[k-4*width*radius+3]) ||
        (j + width*radius < n && !mask[k+4*width*radius+3]) ||
        (x >= radius && !mask[k-4*radius+3]) ||
        (x + radius < width && !mask[k+4*radius+3]))
      edge[j] = Math.max(0, 11 - chroma(k));
  }
  for (let j = 0; j < n; j++)
    if (edge[j]) mask[j*4+3] *= Math.max(0, 1 - edge[j] / 6);
}

// Separable box blur, repeated to approximate a Gaussian.
function blur(values, width, radius, passes = 3) {
  const height = values.length / width, size = 2 * radius + 1;
  let from = values.slice(), to = new Float32Array(values.length);
  function sweep(lines, length, step, stride) {
    for (let line = 0; line < lines; line++) {
      const start = line * stride;
      const at = (i) =>
        from[start + Math.max(0, Math.min(length - 1, i)) * step];
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += at(i);
      for (let i = 0; i < length; i++) {
        to[start + i * step] = sum / size;
        sum += at(i + radius + 1) - at(i - radius);
      }
    }
    [from, to] = [to, from];
  }
  for (let pass = 0; pass < passes; pass++) {
    sweep(height, width, 1, width);
    sweep(width, height, width, 1);
  }
  return from;
}

// Largest value within a square window.
function spreadMax(values, width, radius) {
  const height = values.length / width;
  const rows = new Float32Array(values.length), out = new Float32Array(values.length);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let max = 0;
      for (let i = Math.max(0, x - radius); i <= Math.min(width - 1, x + radius); i++)
        max = Math.max(max, values[y * width + i]);
      rows[y * width + x] = max;
    }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let max = 0;
      for (let i = Math.max(0, y - radius); i <= Math.min(height - 1, y + radius); i++)
        max = Math.max(max, rows[i * width + x]);
      out[y * width + x] = max;
    }
  return out;
}

// Trim slivers of backdrop and shadow that cling to the outline: working in
// from outside, drop edge pixels that look more like the surroundings than
// like the fabric just inside. The reach is about 1% of the photo.
export function peelBackdrop(matte, pixels, width) {
  const n = matte.length / 4, height = n / width;
  const reach = Math.max(2, Math.round(Math.max(width, height) / 100));
  const solid = new Float32Array(n);
  for (let j = 0; j < n; j++) solid[j] = matte[j * 4 + 3] >= 128 ? 1 : 0;
  const share = blur(solid, width, reach, 1);
  function average(keep) {
    const weight = new Float32Array(n);
    for (let j = 0; j < n; j++) weight[j] = keep(share[j]) ? 1 : 0;
    const total = blur(weight, width, reach * 2, 2);
    const colors = [0, 1, 2].map((c) => {
      const channel = new Float32Array(n);
      for (let j = 0; j < n; j++) channel[j] = weight[j] * pixels[j * 4 + c];
      return blur(channel, width, reach * 2, 2);
    });
    return { total, colors };
  }
  const fabric = average((v) => v > 0.999), backdrop = average((v) => v < 0.001);
  const distance = (j, { total, colors }) =>
    Math.hypot(...colors.map((c, i) => pixels[j * 4 + i] - c[j] / total[j]));
  const depth = new Uint8Array(n), queue = new Uint32Array(n);
  let count = 0;
  for (let j = 0; j < n; j++) if (!solid[j]) queue[count++] = j;
  function visit(j, step) {
    if (!solid[j] || depth[j] || step > reach) return;
    // Without both colors nearby (a thin strap, say) leave the pixel alone.
    if (fabric.total[j] < 0.02 || backdrop.total[j] < 0.02) return;
    if (distance(j, backdrop) >= 0.6 * distance(j, fabric)) return;
    depth[j] = step;
    matte[j * 4 + 3] = 0;
    queue[count++] = j;
  }
  for (let head = 0; head < count; head++) {
    const j = queue[head], step = depth[j] + 1;
    if (j % width) visit(j - 1, step);
    if (j % width !== width - 1) visit(j + 1, step);
    if (j >= width) visit(j - width, step);
    if (j + width < n) visit(j + width, step);
  }
}

// Redraw a ragged outline as a smooth, crisp one, pulled in very slightly to
// drop the backdrop halo. Thin straps and laces keep a lower cut-off so they
// are not smoothed away. Edge colors are taken from the fabric just inside.
export function smoothEdge(matte, pixels, width) {
  const n = matte.length / 4, height = n / width;
  const radius = Math.max(1, Math.round(Math.max(width, height) / 300));
  const alpha = new Float32Array(n);
  for (let j = 0; j < n; j++) alpha[j] = matte[j * 4 + 3] / 255;
  const soft = blur(alpha, width, radius);
  const peak = spreadMax(soft, width, radius * 2);
  const ramp = 0.6 / (2 * radius + 1);
  const weight = new Float32Array(n);
  for (let j = 0; j < n; j++) weight[j] = alpha[j] > 0.95 ? 1 : 0;
  const near = blur(weight, width, radius * 2, 2);
  const inside = [0, 1, 2].map((c) => {
    const channel = new Float32Array(n);
    for (let j = 0; j < n; j++) channel[j] = weight[j] * pixels[j * 4 + c];
    return blur(channel, width, radius * 2, 2);
  });
  for (let j = 0; j < n; j++) {
    const cut = Math.max(0.15, Math.min(0.56, peak[j] * 0.62));
    const t = Math.max(0, Math.min(1, (soft[j] - cut) / ramp + 0.5));
    const value = t * t * (3 - 2 * t);
    matte[j * 4 + 3] = Math.round(value * 255);
    // Only the outline and filled notches can carry backdrop color.
    if (value > 0 && alpha[j] < 0.95 && near[j] > 0.02)
      for (let c = 0; c < 3; c++)
        pixels[j * 4 + c] = inside[c][j] / near[j];
  }
}

// Work in luminance to preserve fabric hue. Limit the correction on whites,
// blacks and high-contrast prints, and never sharpen across the cutout edge.
export function polishPixels(pixels, mask, width) {
  const n = pixels.length / 4, light = new Uint8ClampedArray(n);
  let sum = 0, squares = 0, count = 0;
  for (let j = 0; j < n; j++) {
    const k = j * 4;
    light[j] = (54 * pixels[k] + 183 * pixels[k + 1] + 19 * pixels[k + 2]) / 256;
    if (mask[k + 3] < 200) continue;
    sum += light[j];
    squares += light[j] ** 2;
    count++;
  }
  if (!count) return;
  const mean = sum / count;
  const spread = Math.sqrt(Math.max(0, squares / count - mean ** 2));
  const contrast = Math.max(0.035, 0.14 - spread / 550);
  const lift = Math.max(-3, Math.min(10, (142 - mean) * 0.13));
  for (let j = 0; j < n; j++) {
    const k = j * 4, y = light[j];
    let detail = 0;
    if (j >= width && j < n - width && j % width && j % width !== width - 1 &&
        mask[k + 3] > 240 && mask[k - 1] > 240 && mask[k + 7] > 240 &&
        mask[k - width * 4 + 3] > 240 && mask[k + width * 4 + 3] > 240) {
      const blur = (light[j-1] + light[j+1] + light[j-width] + light[j+width]) / 4;
      detail = Math.max(-5, Math.min(5, (y - blur) * 0.32));
    }
    const mid = 4 * y * (255 - y) / 65025;
    const delta = Math.max(-10, Math.min(14, (lift + contrast * (y - mean)) * mid + detail));
    for (let c = 0; c < 3; c++) pixels[k + c] += delta;
  }
}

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
    const [prob, weights] = await Promise.all([
      predict(rgb.slice()),
      classifier(),
    ]);
    let lo = 1,
      hi = 0;
    for (let v of prob) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    if (!(hi - lo > 0.25 && hi > 0.4)) throw Error(retry);
    const confidence = garmentMask(prob, rgb, 320, lo, hi);
    let mask = surface(w, h),
      out = surface(w, h),
      original = src.getImageData(0, 0, w, h).data;
    function adjust(threshold) {
      let data = small.createImageData(320, 320);
      // Keep the slider midpoint forgiving. Its upper end still trims tightly.
      const cutoff = threshold <= 50 ? 0.1 + (threshold - 12) * 0.005
        : 0.29 + (threshold - 50) * 0.015;
      for (let j = 0; j < confidence.length; j++)
        data.data[j * 4 + 3] = 255 * (0.5 + (confidence[j] - cutoff) * 6);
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
      // Include the translucent fringe beyond the solid bounding box.
      const pad = Math.ceil(Math.max(w, h) / 160);
      left = Math.max(0, left - pad);
      top = Math.max(0, top - pad);
      right = Math.min(w - 1, right + pad);
      bottom = Math.min(h - 1, bottom + pad);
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
      // Use the central tones of the fabric to suppress highlights and deep folds.
      const entries = [...bins.values()].sort(
        (a, b) => (a[0] + a[1] + a[2]) / a[3] - (b[0] + b[1] + b[2]) / b[3],
      );
      let red = 0,
        green = 0,
        blue = 0,
        n = 0,
        seen = 0;
      const samples = Math.floor(count / 16);
      for (const [r, g, b, size] of entries) {
        const used = Math.max(
          0,
          Math.min(seen + size, samples * 0.85) -
            Math.max(seen, samples * 0.25),
        );
        red += (used * r) / size;
        green += (used * g) / size;
        blue += (used * b) / size;
        n += used;
        seen += size;
      }
      return {
        guess: recognize(weights, out, left, top, dw, dh),
        src: canvas.canvas.toDataURL("image/jpeg", 0.91),
        color: closest(red / n, green / n, blue / n),
      };
    }
    function refine(canvas, mode) {
      canvas.width = w;
      canvas.height = h;
      let g = canvas.getContext("2d");
      function draw() {
        compose();
        g.clearRect(0, 0, w, h);
        // Show the missing fabric as a faint guide only while restoring.
        if (mode.value === "Restore") {
          g.globalAlpha = 0.25;
          g.drawImage(src.canvas, 0, 0);
          g.globalAlpha = 1;
        }
        g.drawImage(out.canvas, 0, 0);
      }
      draw();
      function paint({x, y}, prev, diameter) {
        mask.save();
        mask.globalCompositeOperation =
          mode.value === "Erase" ? "destination-out" : "source-over";
        mask.lineWidth = diameter;
        mask.lineCap = "round";
        mask.beginPath();
        mask.moveTo(prev?.x ?? x + 0.01, prev?.y ?? y);
        mask.lineTo(x, y);
        mask.stroke();
        mask.restore();
        draw();
      }
      return { draw, paint };
    }
    adjust(50);
    function checkpoint() {
      // Only alpha affects destination-in. Keep each undo step under 1 MiB.
      const alpha = new Uint8Array(w * h);
      const data = mask.getImageData(0, 0, w, h).data;
      for (let j = 0; j < alpha.length; j++) alpha[j] = data[j * 4 + 3];
      return () => {
        const image = mask.createImageData(w, h);
        for (let j = 0; j < alpha.length; j++) image.data[j * 4 + 3] = alpha[j];
        mask.putImageData(image, 0, 0);
      };
    }
    function touchUp() {
      const matte = mask.getImageData(0, 0, w, h);
      const photo = src.getImageData(0, 0, w, h);
      const restore = checkpoint();
      clearBackdropShadow(photo.data, matte.data, w);
      cleanFlecks(matte.data, w);
      peelBackdrop(matte.data, photo.data, w);
      smoothEdge(matte.data, photo.data, w);
      polishPixels(photo.data, matte.data, w);
      mask.putImageData(matte, 0, 0);
      src.putImageData(photo, 0, 0);
      return () => {
        restore();
        src.putImageData(new ImageData(original, w, h), 0, 0);
      };
    }
    return { adjust, render, refine, checkpoint, touchUp };
  } finally {
    URL.revokeObjectURL(url);
  }
}
function closest(r, g, b) {
  if (r > 155 && r - b > 15 && r - g < 20 && g > b) return "Ivory";
  if (r > 175 && Math.max(r, g, b) - Math.min(r, g, b) < 13) return "White";
  if (r < 115 && r - b > 13 && g - b > 12 && Math.abs(r - g) < 10)
    return "Olive";
  if (r < 115 && r - b > 12 && r - g > 7) return "Brown";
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
