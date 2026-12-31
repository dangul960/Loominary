export const types = [
  "Top",
  "Bottom",
  "Dress",
  "Midlayer",
  "Coat",
  "Shoes",
  "Hat",
  "Scarf",
  "Gloves",
  "Belt",
  "Accessory",
];
export const key = (ids) => [...ids].sort().join("|");
export const clamp = (x, n = 4) => Math.max(-n, Math.min(n, x));
export const day = (n = 0) => {
  let d = new Date();
  d.setDate(d.getDate() + n);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
export function fresh() {
  return {
    version: 2,
    items: [],
    logs: [],
    feedback: [],
    views: [],
    prefs: { unit: "F", rotation: 5, bias: 0 },
    contexts: {},
  };
}
export function migrate(o) {
  if (!o || typeof o !== "object" || !Array.isArray(o.items))
    throw Error("Invalid backup");
  if (o.version === 1)
    o = {
      ...fresh(),
      ...o,
      items: o.items.map((i) => ({ form: 1, status: "Ready", heat: 1, ...i })),
      prefs: { ...fresh().prefs, ...o.prefs },
      version: 2,
    };
  const itemIds = new Set(o.items.map((i) => i?.id));
  const valid = (x) => typeof x === "string" && /^[\w-]+$/.test(x);
  if (
    !o ||
    typeof o !== "object" ||
    o.version !== 2 ||
    !o.prefs ||
    !o.contexts ||
    !["items", "logs", "feedback", "views"].every((k) => Array.isArray(o[k])) ||
    itemIds.size !== o.items.length ||
    o.items.some(
      (i) =>
        !valid(i.id) ||
        !types.includes(i.type) ||
        typeof i.name !== "string" ||
        !Number.isFinite(+i.heat) ||
        (i.weatherMode === "specific" &&
          (!Number.isFinite(+i.season) || i.season < 0 || i.season > 100)) ||
        ["color", "material", "pattern", "fit"].some(
          (k) => i[k] != null && typeof i[k] !== "string",
        ) ||
        (i.photo && !/^data:image\/(jpeg|webp|png);base64,/.test(i.photo)),
    ) ||
    [...o.logs, ...o.feedback, ...o.views].some(
      (l) => !Array.isArray(l.ids) || !l.ids.every((id) => itemIds.has(id)),
    )
  )
    throw Error("Invalid or unsupported backup");
  if (
    !["F", "C"].includes(o.prefs.unit) ||
    typeof o.contexts !== "object" ||
    Array.isArray(o.contexts) ||
    typeof o.prefs !== "object" ||
    Array.isArray(o.prefs) ||
    ["bias", "rotation"].some(
      (k) => o.prefs[k] != null && !Number.isFinite(+o.prefs[k]),
    ) ||
    (o.prefs.loc &&
      (!Number.isFinite(o.prefs.loc.latitude) ||
        !Number.isFinite(o.prefs.loc.longitude))) ||
    new Set(o.logs.map((l) => l.id)).size !== o.logs.length ||
    new Set(o.feedback.map((e) => e.id)).size !== o.feedback.length ||
    Object.values(o.contexts).some(
      (c) =>
        !c ||
        typeof c !== "object" ||
        ["start", "end", "walk", "room", "form", "code"].some(
          (k) => c[k] != null && !Number.isFinite(+c[k]),
        ) ||
        (c.ban && typeof c.ban !== "string"),
    ) ||
    o.logs.some(
      (l) =>
        Object.values(l.features || {}).some((a) => !Array.isArray(a)) ||
        !valid(l.id) ||
        !["Saved", "Worn", "Planned"].includes(l.kind) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(l.date),
    ) ||
    o.feedback.some(
      (e) =>
        !valid(e.id) ||
        (e.kept != null &&
          (!Array.isArray(e.kept) ||
            e.kept.length > types.length ||
            new Set(e.kept).size !== e.kept.length ||
            e.kept.some((id) => !itemIds.has(id) || e.ids.includes(id)))) ||
        (e.coreIds && !Array.isArray(e.coreIds)) ||
        (e.reason === "Swap" &&
          (!e.ids.includes(e.from) ||
            !e.ids.includes(e.to) ||
            e.from === e.to ||
            !itemIds.has(e.from) ||
            !itemIds.has(e.to) ||
            Object.values(e.before || {}).some((a) => !Array.isArray(a)))) ||
        Object.values(e.features || {}).some((a) => !Array.isArray(a)),
    ) ||
    o.items.some(
      (i) =>
        !["Ready", "Seasonal", "Archived", "Unavailable", "Laundry"].includes(
          i.status,
        ) || !Number.isFinite(+i.form),
    )
  )
    throw Error("Invalid profile fields");
  // Worn looks, including earlier reports, should teach the same core pieces as a swipe.
  const core = new Set(o.items
    .filter(i => ["Top", "Bottom", "Dress", "Midlayer", "Coat"].includes(i.type))
    .map(i => i.id));
  for (const e of o.feedback)
    if (e.worn && e.reason === "Style" && !e.item && !e.coreIds)
      e.coreIds = e.ids.filter(id => core.has(id));
  // Retired fabric choices are now plain cotton, including in saved history.
  const cotton = (v) =>
    typeof v === "string" && /^\s*(cotton jersey|woven cotton)\s*$/i.test(v)
      ? "Cotton"
      : v;
  for (const i of o.items)
    if (i.material != null) i.material = cotton(i.material);
  for (const entry of [...o.logs, ...o.feedback])
    for (const set of [entry.features, entry.before])
      if (set?.Material) set.Material = set.Material.map(cotton);
  return o;
}
export const thermal = (e) => ["Hot", "Cold", "Comfortable"].includes(e.reason);
const band = (t) =>
  t == null
    ? "unknown"
    : t < 5
      ? "cold"
      : t < 16
        ? "cool"
        : t < 24
          ? "mild"
          : "warm";
const trait = (field, value) =>
  field + " " + String(value).trim().toLowerCase();
const traits = ["Color", "Pattern", "Formality", "Fit", "Material"];
const plain = (v) =>
  String(v || "")
    .trim()
    .toLowerCase()
    .replace(/grey/g, "gray")
    .replace(/^navy blue$/, "navy");
// "Not sure" tells us nothing, so it never counts as a match or a difference.
const known = (v) => (plain(v) === "not sure" ? "" : plain(v));
// Pieces a new item may duplicate: the same photo or name, or the same
// category and color with no conflicting fabric or pattern.
export function similarItems(item, items) {
  const name = plain(item.name),
    color = plain(item.color);
  return items.filter(
    (a) =>
      a.id !== item.id &&
      ((item.photo && a.photo === item.photo) ||
        (name && plain(a.name) === name) ||
        (color &&
          a.type === item.type &&
          plain(a.color) === color &&
          ["material", "pattern"].every((k) => {
            const mine = known(item[k]),
              theirs = known(a[k]);
            return !mine || !theirs || mine === theirs;
          }))),
  );
}
// Supply usable formality defaults without requiring a garment questionnaire.
export function garmentTraits(i) {
  const name = i.name || "";
  const sport =
    i.formOverride === "gym" ||
    /\b(gym|running|training|workout|athletic|yoga|track|sport|joggers?|leggings?)\b/i.test(
      name,
    );
  const formal =
    /\b(tuxedo|tux|gown|formal|suit|dress shoes|dress pants)\b/i.test(name);
  const smart =
    /\b(chinos?|oxford|loafers?|dress shirt|button[- ]down|blazer|slacks|trousers|polo)\b/i.test(
      name,
    );
  const form =
    // "any" becomes 0: no formality of its own. Gym clothes are casual.
    (i.formOverride === "any" ? "0" : i.formOverride === "gym" ? "1" : i.formOverride) ||
    (+i.form > 1
      ? +i.form
      : formal
        ? 3
        : smart
          ? 2
          : 1);
  return { ...i, form: +form, sport };
}
export function describe(items) {
  items = items.map(garmentTraits);
  return Object.fromEntries(
    traits.map((k) => [
      k,
      items
        .map((i) => i[k === "Formality" ? "form" : k.toLowerCase()])
        .filter((v) => v && v !== "Any" && v !== "Not sure"),
    ]),
  );
}
// Specific occasions take priority over the time and calendar defaults.
export function styleContext({ activity = "Everyday", date, hour, start }) {
  if (activity === "Office") return "Work";
  if (activity === "Dinner") return "Evening";
  if (activity !== "Everyday") return activity;
  if (Math.max(hour ?? 0, +start || 0) >= 18) return "Evening";
  return [0, 6].includes(new Date(date + "T12:00").getDay())
    ? "Weekend"
    : "Weekday";
}
function combinations(ids, visit) {
  for (let i = 0; i < ids.length; i++)
    for (let j = 0; j < i; j++) visit(ids[i], ids[j]);
}
const matchKey = (a, b) => "match " + (a < b ? a + "|" + b : b + "|" + a);
export function learn(events, logs = []) {
  const m = Object.create(null);
  let scope, localScale;
  const wearAge = new Map(),
    feedbackAge = new Map();
  function selectContext(e, ages, decay, overall) {
    scope = styleContext(e);
    // Local memories age only as the user makes new choices in that context.
    // Undo replays the same evidence and restores both sets of weights.
    const age = ages.get(scope) || 0;
    ages.set(scope, age + 1);
    localScale = decay ** age / overall;
  }
  function preference(k, value, limit) {
    const local = scope + " · " + k;
    m[k] = clamp((m[k] || 0) + value, limit);
    m[local] = clamp((m[local] || 0) + value * localScale, limit);
  }
  function associate(e, amount) {
    combinations(e.ids, (a, b) => preference(matchKey(a, b), amount, 1.25));
  }
  function features(e, w, field) {
    for (let [k, list] of Object.entries(e.features || {})) {
      if (!traits.includes(k) || (field && k !== field)) continue;
      for (let v of new Set(
        list.filter((a) => a && a !== "Any").map((v) => trait(k, v)),
      )) {
        preference(v, w, 1.5);
      }
    }
  }
  // A confirmed choice is weak evidence. Unselected looks provide no evidence.
  const rejected = new Set(
    events
      .filter((e) => e.log && ["Style", "Dislike"].includes(e.reason))
      .map((e) => e.log),
  );
  let worn = logs
    .filter((l) => l.kind === "Worn" && l.features && !rejected.has(l.id))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 60);
  worn.forEach((l, j) => {
    const w = 0.94 ** j;
    selectContext(l, wearAge, 0.94, w);
    features(l, 0.033 * w);
    if (!l.ids?.length) return;
    for (const id of l.ids) preference("wore " + id, 0.14 * w, 0.8);
    associate(l, 0.23 * w);
    preference("repeat " + key(l.ids), 0.19 * w, 0.65);
  });
  let ages = [0, 0];
  let weights = events.map(() => 0);
  const localWeights = [];
  for (let j = events.length - 1; j >= 0; j--) {
    let e = events[j];
    const decay = 0.965 ** Math.min(1000, ages[Number(thermal(e))]++);
    weights[j] = (e.worn ? 1 : 0.38) * decay;
    if (!thermal(e)) {
      selectContext(e, feedbackAge, 0.965, decay);
      localWeights[j] = { scope, localScale };
    }
  }
  for (let [j, e] of events.entries()) {
    let w = weights[j],
      add = (k, v, n = 4) => (m[k] = clamp((m[k] || 0) + v * w, n));
    if (localWeights[j]) ({ scope, localScale } = localWeights[j]);
    if (e.reason === "Swap") {
      // A deliberate choice between two pieces is more informative than browsing.
      preference("item " + e.from, -0.6 * w, 1.5);
      preference("item " + e.to, 0.6 * w, 1.5);
      for (const id of e.kept || []) {
        preference(matchKey(id, e.from), -1.1 * w, 1.25);
        preference(matchKey(id, e.to), 1.1 * w, 1.25);
      }
      features({ ...e, features: e.before }, -0.22 * w);
      features(e, 0.22 * w);
      continue;
    }
    if (thermal(e)) {
      let t = e.reason === "Cold" ? 1 : e.reason === "Hot" ? -1 : 0;
      if (t && e.item) {
        add("heat " + e.item, -t * 0.42, 2);
        continue;
      }
      if (!t) {
        // Reinforce a successful warmth level only in comparable conditions.
        if (e.zone && Number.isFinite(e.residual))
          add(
            "ideal " + e.zone + " " + e.activity + " " + band(e.temp),
            clamp(e.residual, 1) * 0.18,
            1,
          );
        continue;
      }
      add("sensitivity", t * 0.09, 1.4);
      add("zone " + e.zone, t * 0.18, 1.6);
      add("comfort " + e.zone + " " + e.activity, t * 0.28, 2);
      if (Number.isFinite(e.temp))
        add(
          "ideal " + e.zone + " " + e.activity + " " + band(e.temp),
          t * 0.16,
          1,
        );
      continue;
    }
    if ((e.swipe || e.worn) && !e.item && e.reason === "Style") {
      preference("pair " + key(e.ids), -3 * w, 4);
      associate(e, -0.55 * w);
      // A whole look is stronger evidence than any individual attribute.
      for (let id of e.coreIds || []) preference("item " + id, -0.52 * w, 1.5);
      features(e, -0.48 * w);
      continue;
    }
    if (e.item) {
      preference("item " + e.item, (e.reason === "Like" ? 1 : -1) * w, 2);
      if (traits.includes(e.reason)) features(e, -0.5 * w, e.reason);
      continue;
    }
    if (e.reason === "Layers") add("layers", e.layers ? -1 : 1);
    else if (e.reason === "Variety") add("rotation", 1);
    else if (e.reason === "Occasion") add(e.activity + key(e.ids), -2);
    else {
      let positive = e.reason === "Like";
      preference("pair " + key(e.ids), (positive ? 1 : -1.5) * w, 4);
      if (
        positive ||
        ["Dislike", "Style", "Color", "Fit", "Pattern"].includes(e.reason)
      )
        associate(e, (positive ? 0.85 : -0.55) * w);
      if (positive) features(e, 0.18 * w);
      else if (traits.includes(e.reason)) features(e, -0.55 * w, e.reason);
    }
  }
  return m;
}
export function offset(m, z, activity, t) {
  return clamp(
    (m.sensitivity || 0) +
      (m["zone " + z] || 0) +
      (m["comfort " + z + " " + activity] || 0) +
      (m["ideal " + z + " " + activity + " " + band(t)] || 0),
    3,
  );
}
export function weather(h, date, c) {
  if (!Array.isArray(h?.time)) return null;
  let rows = h.time
    .map((t, i) => (t.startsWith(date) ? i : -1))
    .filter((i) => i >= 0);
  if (!rows?.length) return null;
  const start = Math.max(+c.start, c.hour ?? 0);
  const end = c.hour >= +c.end ? Math.min(23, c.hour + 3) : +c.end;
  let use = rows.filter(
    (i) => +h.time[i].slice(11, 13) >= start && +h.time[i].slice(11, 13) <= end,
  );
  if (!use.length) return null;
  const vals = (k, a = use) => a.map((i) => h[k]?.[i]).filter(Number.isFinite);
  let f = vals("apparent_temperature"),
    temps = vals("temperature_2m", rows);
  if (!temps.length || !f.length) return null;
  const humidity = vals("relative_humidity_2m");
  return {
    hours: use
      .filter((i) => Number.isFinite(h.apparent_temperature[i]))
      .map((i) => ({
        hour: +h.time[i].slice(11, 13),
        temp: h.apparent_temperature[i],
        wet: h.precipitation_probability?.[i] >= 45 || h.snowfall?.[i] > 0,
        wind: h.wind_speed_10m?.[i] > 30,
      })),
    low: Math.min(...temps),
    high: Math.max(...temps),
    cold: Math.min(...f),
    hot: Math.max(...f),
    rain: Math.max(0, ...vals("precipitation_probability")),
    snow: Math.max(0, ...vals("snowfall")),
    wind: Math.max(0, ...vals("wind_speed_10m")),
    humidity: humidity.length
      ? Math.round(humidity.reduce((a, b) => a + b, 0) / humidity.length)
      : null,
  };
}
export function fitModel(profile) {
  return {
    weights: learn(profile.feedback, profile.logs),
    ratings: profile.feedback.length,
    wears: profile.logs.filter((l) => l.kind === "Worn").length,
  };
}
export function nearestCity(rows, lat, lon) {
  let city = null,
    best = Infinity,
    scale = Math.cos((lat * Math.PI) / 180);
  for (let [a, b, name, pop] of rows) {
    let dx = Math.abs(b / 1000 - lon);
    let distance =
      111 * Math.hypot(a / 1000 - lat, Math.min(dx, 360 - dx) * scale);
    if (distance > 40) continue;
    let score = distance / (1 + Math.log10(1 + pop / 5000) * 0.24);
    if (score < best) {
      city = name;
      best = score;
    }
  }
  return city;
}
export function direction(x, y, threshold = 52) {
  if (Math.abs(y) > threshold && Math.abs(y) > Math.abs(x) * 1.1)
    return y < 0 ? "Similar" : "Style";
  if (Math.abs(x) > threshold && Math.abs(x) > Math.abs(y) * 1.1)
    return x < 0 ? "Cold" : "Hot";
  return null;
}
// Normalize free-text color names. Unknown colors carry no penalty.
const hues = [
  [
    /black|white|ivory|charcoal|gr[ae]y|silver|cream|beige|tan\b|taupe|brown|camel|khaki|navy|denim|sand|oatmeal|chocolate/,
    -1,
  ],
  [/burgundy|maroon|wine|crimson|red|scarlet/, 0],
  [/orange|rust|terracotta|coral|peach/, 25],
  [/yellow|gold|mustard/, 52],
  [/olive|lime/, 85],
  [/green|sage|mint|forest|emerald/, 135],
  [/teal|turquoise|aqua/, 178],
  [/blue|cobalt|indigo/, 220],
  [/violet|purple|lavender|lilac/, 275],
  [/pink|rose|fuchsia|magenta/, 330],
];
function hue(color) {
  const text = String(color || "")
    .trim()
    .toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(text)) {
    const [r, g, b] = text
        .slice(1)
        .match(/../g)
        .map((v) => parseInt(v, 16)),
      max = Math.max(r, g, b),
      d = max - Math.min(r, g, b);
    if (d < 30 || max < 50) return -1;
    return (
      (360 +
        60 *
          (max === r
            ? (g - b) / d
            : max === g
              ? 2 + (b - r) / d
              : 4 + (r - g) / d)) %
      360
    );
  }
  return hues.find(([re]) => re.test(text))?.[1];
}
export function harmony(colors) {
  const tones = [...new Set(colors)].filter(Number.isFinite);
  const accents = tones.filter((x) => x >= 0);
  if (!accents.length) return 0;
  let value = tones.includes(-1) ? 0.18 : 0;
  for (let j = 0; j < accents.length; j++)
    for (let k = 0; k < j; k++) {
      const diff = Math.abs(accents[j] - accents[k]),
        angle = Math.min(diff, 360 - diff);
      value += angle < 55 ? 0.22 : angle >= 150 ? 0.13 : -0.53;
    }
  return clamp(value - Math.max(0, accents.length - 2) * 0.85, 1.8);
}
export const paletteScore = (colors) => harmony(colors.map(hue));
export function rank(s, c, w, locks = [], skip = [], seen = [], date = day()) {
  let m =
      s.model?.weights ||
      learn(
        s.feedback,
        s.logs.filter((l) => l.date <= date),
      ),
    p = s.prefs,
    get = (k) => m[k] || 0,
    profile = styleContext({ ...c, date }),
    preference = (k) => 0.3 * get(k) + 0.95 * get(profile + " · " + k),
    wear = s.logs.filter((l) => l.kind === "Worn" && l.date <= date),
    fav = new Set(
      s.logs.filter((l) => l.kind === "Saved").map((l) => key(l.ids)),
    );
  const wardrobe = s.items.map(garmentTraits);
  let active = wardrobe.filter(
    (i) =>
      i.status === "Ready" &&
      !skip.includes(i.id) &&
      (!c.ban ||
        !c.ban
          .toLowerCase()
          .split(",")
          .some(
            (b) =>
              b.trim() &&
              [
                i.type,
                i.name,
                i.sub,
                i.material,
                i.color,
                i.second,
                i.pattern,
                i.fit,
              ]
                .join(" ")
                .toLowerCase()
                .includes(b.trim()),
          )) &&
      (!+c.code ||
        !["Top", "Bottom", "Dress", "Shoes"].includes(i.type) ||
        !i.form ||
        +i.form >= +c.code),
  );
  if (locks.some((id) => !active.some((i) => i.id === id))) return [];
  let intensity = +c.walk || 0,
    inside =
      c.exposure === "Indoors" ? 0.8 : c.exposure === "Outside" ? 0.05 : 0.42;
  const target = (t, z) =>
    Math.max(
      1,
      (25 - t) / 3.3 +
        (+p.bias || 0) +
        offset(m, z, c.activity, t) +
        (c.tune === "Warmer" ? 1.6 : c.tune === "Cooler" ? -1.6 : 0) -
        (z === "Outside" ? intensity : 0),
    );
  let cold = target(w?.cold ?? 18, "Outside"),
    hot = target(w?.hot ?? 18, "Outside"),
    room = target(+c.room || 21, "Indoors"),
    wet = w?.rain >= 45 || w?.snow > 0;
  const palette = new Map(
    active.map((i) => [i, [hue(i.color), hue(i.second)]]),
  );
  let score = new Map(),
    heat = (i) => Math.max(0, +i.heat + get("heat " + i.id)),
    recent = new Map(),
    previouslyWorn = new Set(wear.flatMap((l) => l.ids));
  const rotation = Math.max(0, +p.rotation + get("rotation"));
  for (let l of wear) {
    if (!rotation) break;
    let age = (Date.parse(date) - Date.parse(l.date)) / 86400000;
    let penalty = Math.max(0, 1 - age / Math.max(1, rotation));
    for (let k of [...l.ids, key(l.ids)])
      recent.set(k, (recent.get(k) || 0) + penalty);
  }
  const occasionForm =
    { Office: 2, Dinner: 2, Event: 2, Exercise: 1, Travel: 1 }[c.activity] || 1;
  const preferredForm = +c.form || occasionForm;
  for (let i of active) {
    let basic = !["Top", "Bottom", "Dress"].includes(i.type);
    // Legacy pieces retain their limits until the owner chooses a mode.
    const outsideTemp = w ? (w.cold + w.hot) / 2 : null;
    const range =
      i.weatherMode === "any"
        ? 0
        : i.weatherMode === "specific" && w
          ? Math.max(0, Math.abs(outsideTemp - i.season * 0.32) - 4) *
            (1 - inside)
          : w
            ? Math.max(0, +i.min - w.hot || 0, w.cold - (+i.max || 60))
            : 0;
    score.set(
      i,
      preference("item " + i.id) +
        preference("wore " + i.id) +
        clamp(
          Object.entries(describe([i])).reduce((sum, [field, values]) => {
            let k = trait(field, values[0]);
            return sum + (values.length ? preference(k) : 0);
          }, 0),
          1.6,
        ) +
        (c.activity === "Exercise" && i.sport ? 1.6 : 0) -
        (i.form ? Math.abs(i.form - preferredForm) * (basic ? 0.2 : 0.8) : 0) -
        (recent.get(i.id) || 0) * (basic ? 0.28 : 1.4) -
        Math.min(2, range * 0.09) +
        (!rotation || previouslyWorn.has(i.id) ? 0 : 0.14),
    );
  }
  const group = (t) => active.filter((i) => i.type === t),
    required = (t) => group(t).filter((i) => locks.includes(i.id));
  const options = (t) =>
    required(t).length ? required(t) : [null, ...group(t)];
  const lockedItems = active.filter((i) => locks.includes(i.id));
  if (new Set(lockedItems.map((i) => i.type)).size !== lockedItems.length)
    return [];

  const removable = (i) =>
    ["Midlayer", "Coat", "Scarf", "Gloves", "Hat"].includes(i.type) &&
    c.carry !== "No";
  // Keep base pieces on. Remove outerwear before a midlayer and retain
  // protection during wet or windy hours. Use actual garment warmth steps.
  const hours = (w?.hours || []).map((h) => ({
    ...h,
    target: target(h.temp, "Outside"),
  }));
  function layerFit(a, base, details = false) {
    const layers = a
      .filter(removable)
      .sort(
        (a, b) => Number(a.type === "Midlayer") - Number(b.type === "Midlayer"),
      );
    let error = 0,
      plan = [];
    const total = base + layers.reduce((sum, i) => sum + heat(i), 0);
    for (const h of hours) {
      let warmth = total,
        removed = details ? [] : null;
      let best = Math.abs(warmth - h.target),
        take = 0;
      for (let j = 0; j < layers.length; j++) {
        const i = layers[j];
        if (
          ((h.wet && i.water === "Yes") || (h.wind && i.wind === "Yes")) &&
          ["Coat", "Midlayer"].includes(i.type)
        )
          continue;
        warmth -= heat(i);
        if (details) removed.push(i.id);
        const diff = Math.abs(warmth - h.target);
        if (diff < best) {
          best = diff;
          if (details) take = removed.length;
        }
      }
      error += best;
      if (details) plan.push({ hour: h.hour, off: removed.slice(0, take) });
    }
    return { error: error / hours.length, plan };
  }
  function evaluate(a) {
    let total = 0,
      base = 0,
      v = 0,
      colors = new Set(),
      forms = [],
      patterns = 0,
      protect = false,
      boots = false,
      wind = false,
      layers = 0;
    for (let i of a) {
      total += heat(i);
      if (!removable(i)) base += heat(i);
      v += score.get(i);
      if (i.form) forms.push(+i.form);
      patterns += !!i.pattern && i.pattern !== "Solid";
      for (const tone of palette.get(i)) colors.add(tone);
      if (i.type === "Shoes") boots = i.water === "Yes";
      else if (["Coat", "Midlayer", "Top", "Dress"].includes(i.type)) {
        protect ||= i.water === "Yes";
        wind ||= i.wind === "Yes";
      }
      if (["Coat", "Midlayer", "Hat", "Gloves", "Scarf"].includes(i.type))
        layers++;
    }
    let affinity = 0;
    combinations(a, (i, j) => {
      affinity += preference(matchKey(i.id, j.id));
    });
    v += clamp(affinity / Math.max(1, a.length - 1), 1.5);
    const endpoints =
      0.64 * Math.abs(total - cold) +
      0.36 * Math.abs(Math.max(base, Math.min(total, hot)) - hot);
    // Reward comfort over the full outing without losing protection for a brief cold spell.
    const outdoor =
      hours.length > 1
        ? 0.37 * endpoints +
          0.63 * layerFit(a, base).error +
          0.55 * Math.max(0, cold - total - 1)
        : endpoints;
    const err =
      (1 - inside) * outdoor +
      inside * Math.abs(Math.max(base, Math.min(total, room)) - room);
    let warnings = [];
    if (wet && !a.some((i) => i.type === "Shoes"))
      warnings.push("No available footwear");
    if (w?.snow && cold - total > 1) warnings.push("Check insulation for snow");
    if (wet && !protect) warnings.push("No rain shell");
    if (wet && !boots && a.some((i) => i.type === "Shoes"))
      warnings.push("Shoes may get wet");
    if (w?.wind > 30 && !wind) warnings.push("Limited wind protection");
    if (w && cold - total > 1.8) warnings.push("May feel cold outside");
    if (w && base - hot > 1.7) warnings.push("May feel warm outside");
    if (inside > 0.2 && base - room > 1.7)
      warnings.push("May feel warm indoors");
    let ids = a.map((i) => i.id),
      k = key(ids);
    if (a.filter((i) => i.fit === "Oversized").length > 1) v -= 0.5;
    v -=
      err * (c.tune === "Comfort" ? 5 : 3) +
      (a.some((i) => i.sport) &&
      a.some((i) => i.form >= 3)
        ? 1.15
        : 0) +
      Math.max(0, patterns - 1) * 1.2 +
      (forms.length ? Math.max(...forms) - Math.min(...forms) : 0) * 0.65;
    v +=
      harmony(colors) +
      preference("repeat " + k) +
      preference("pair " + k) +
      get(c.activity + k) -
      3 * (recent.get(k) || 0) +
      layers * (get("layers") * 0.4 - (c.tune === "Minimal" ? 2 : 0.55));
    // Avoid preference bonuses outweighing a major comfort miss.
    v -= Math.max(0, err - 1.25) * 4;
    v -= wet ? !protect * 9 + !boots * (w.snow ? 8 : 4) : 0;
    if (w?.wind > 30 && !wind) v -= 2;
    if (!w) warnings.push("Weather unavailable");
    return {
      ids,
      k,
      v,
      warnings,
      total,
      base,
      core: key(
        a
          .filter((i) => ["Top", "Dress", "Bottom"].includes(i.type))
          .map((i) => i.id),
      ),
    };
  }
  function withPlan(r) {
    if (hours.length > 1 && r.total > r.base)
      r.plan = layerFit(
        r.ids.map((id) => active.find((i) => i.id === id)),
        r.base,
        true,
      ).plan;
    return r;
  }
  // Explicit replacements keep every other slot, including optional layers.
  if (c.exact) {
    const fixed = c.exact.map((id) => active.find((i) => i.id === id));
    if (!fixed.length || fixed.some((i) => !i)) return [];
    if (!c.swap) return [withPlan(evaluate(fixed))];
    const old = fixed.find((i) => i.id === c.swap);
    if (!old) return [];
    return group(old.type)
      .filter((i) => !fixed.includes(i))
      .map((i) => ({
        ...evaluate(fixed.map((x) => (x === old ? i : x))),
        replacement: i.id,
      }))
      .sort((a, b) => b.v - a.v);
  }
  let cores = group("Dress").map((i) => [i]);
  for (let a of group("Top")) for (let b of group("Bottom")) cores.push([a, b]);
  // Keep a beam across garment slots to avoid an exponential wardrobe search.
  let beam = cores.filter((a) =>
    lockedItems.every(
      (i) => !["Top", "Dress", "Bottom"].includes(i.type) || a.includes(i),
    ),
  );
  if (!beam.length) return [];
  if (beam.length > 180)
    beam = beam
      .map((a) => ({ a, v: evaluate(a).v }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 180)
      .map((b) => b.a);
  let slots = [
    "Midlayer",
    "Coat",
    "Shoes",
    "Hat",
    "Scarf",
    "Gloves",
    "Belt",
    "Accessory",
  ];
  for (let t of slots) {
    let choices = options(t);
    if (!required(t).length && ["Belt", "Accessory"].includes(t)) continue;
    if (
      !required(t).length &&
      ["Hat", "Scarf", "Gloves"].includes(t) &&
      cold < 4
    )
      continue;
    if (t === "Shoes" && choices.length > 1) choices = choices.filter(Boolean);
    let next = [];
    for (let a of beam)
      for (let i of choices) {
        if (
          i &&
          ["Midlayer", "Coat"].includes(t) &&
          a.some(
            (x) =>
              ["Top", "Dress", "Midlayer"].includes(x.type) &&
              (x.layer === "Solo" ||
                i.layer === "Solo" ||
                (x.fit === "Oversized" && i.fit === "Slim")),
          )
        )
          continue;
        let b = i ? [...a, i] : a;
        next.push({ a: b, ...evaluate(b) });
      }
    next.sort((a, b) => b.v - a.v);
    beam = next.slice(0, 160).map((r) => r.a);
  }
  // Score complete favorites even when optional accessories or beam pruning
  // would otherwise prevent the exact combination from being generated.
  const available = new Map(active.map((i) => [i.id, i]));
  const generated = new Set(beam.map((a) => key(a.map((i) => i.id))));
  for (const record of s.logs) {
    if (record.kind !== "Saved" || generated.has(key(record.ids))) continue;
    const pieces = record.ids.map((id) => available.get(id));
    if (pieces.some((i) => !i)) continue;
    const slotsUsed = new Set(pieces.map((i) => i.type));
    if (slotsUsed.size !== pieces.length) continue;
    const has = (t) => slotsUsed.has(t);
    if (
      has("Dress") ? has("Top") || has("Bottom") : !has("Top") || !has("Bottom")
    )
      continue;
    if (!has("Shoes") && group("Shoes").length) continue;
    if (
      (has("Coat") || has("Midlayer")) &&
      pieces.some(
        (i) =>
          ["Top", "Dress", "Midlayer", "Coat"].includes(i.type) &&
          i.layer === "Solo",
      )
    )
      continue;
    if (
      pieces.some(
        (i) => ["Midlayer", "Coat"].includes(i.type) && i.fit === "Slim",
      ) &&
      pieces.some(
        (i) =>
          ["Top", "Dress", "Midlayer"].includes(i.type) &&
          i.fit === "Oversized",
      )
    )
      continue;
    generated.add(key(record.ids));
    beam.push(pieces);
  }
  let list = beam
    .map(evaluate)
    .filter((r) => locks.every((id) => r.ids.includes(id)))
    .sort((a, b) => b.v - a.v);
  if (!list.length) return [];
  const change = c.change;
  if (change) {
    const prior = change.ids
      .map((id) => active.find((i) => i.id === id))
      .filter(Boolean);
    const priorHeat = prior.reduce((sum, i) => sum + heat(i), 0);
    const previous = evaluate(prior);
    const gaps = (r) =>
      r.warnings.filter((x) => /rain|wet|footwear/.test(x)).length;
    const allowed = list.filter(
      (r) => !seen.includes(r.k) && (!wet || gaps(r) <= gaps(previous)),
    );
    if (change.reason === "Similar") {
      // Compare against the first look in this browsing session to limit drift.
      // Keep normal weather, occasion, rotation and learned scores in play.
      const byId = new Map(active.map(i => [i.id, i]));
      const anchor = (change.anchor || change.ids).map(id => byId.get(id)).filter(Boolean);
      const slots = new Map(anchor.map(i => [i.type, i]));
      list = allowed.filter(r => r.k !== previous.k && r.v >= list[0].v - 7);
      for (const r of list) {
        let distance = Math.abs(r.total - previous.total) * 1.25;
        for (const id of r.ids) {
          const piece = byId.get(id), ref = slots.get(piece.type);
          if (!ref) {
            distance += 1.4;
            continue;
          }
          if (piece.form && ref.form)
            distance += Math.abs(piece.form - ref.form) * 1.5;
          if (piece.sport !== ref.sport) distance += 1.5;
          const fabric = known(piece.material), other = known(ref.material);
          if (fabric && other && fabric !== other) distance += 0.65;
          if (piece.color && ref.color && piece.color !== ref.color)
            distance += hue(piece.color) === hue(ref.color) ? 0.25 : 0.85;
        }
        distance += anchor.filter(i => !r.ids.some(id => byId.get(id).type === i.type)).length * 1.4;
        r.v -= distance;
      }
    } else if (change.reason === "Style") {
      const freshCore = allowed.filter(
        (r) => r.core !== previous.core && r.v >= list[0].v - 7,
      );
      list = freshCore.length ? freshCore : allowed;
      for (let r of list)
        r.v -= r.ids.filter((id) => change.ids.includes(id)).length * 1.3;
    } else {
      const sign = change.reason === "Cold" ? 1 : -1;
      const better = allowed.filter(
        (r) => sign * (r.total - priorHeat) > 0.09 && r.v >= list[0].v - 10,
      );
      const similar = allowed.filter(
        (r) => sign * (r.total - priorHeat) >= -0.001,
      );
      list = better.length ? better : similar;
      for (let r of list) {
        let delta = sign * (r.total - priorHeat);
        r.notice =
          delta > 0.09
            ? sign === 1
              ? "Warmer"
              : "Cooler"
            : "No " + (sign === 1 ? "warmer" : "cooler") + " match";
        r.v -= Math.abs(delta - 0.95) * 1.7;
      }
    }
    list.sort((a, b) => b.v - a.v);
    if (!list.length) return [];
  }
  let floor = list[0].v - 7;
  list = list.filter((r) => r.v >= floor && !seen.includes(r.k));
  if (list.length) {
    let first = list[0];
    list = list.filter(
      (r) =>
        r.v >= first.v - 4.8 &&
        (!wet ||
          r.warnings.filter((x) => /rain|wet|footwear/.test(x)).length <=
            first.warnings.filter((x) => /rain|wet|footwear/.test(x)).length),
    );
  }
  // Prioritize favorites only within the weather and swipe-compatible shortlist.
  if (list.length && fav.size) {
    const best = list[0];
    for (const r of list) {
      if (
        fav.has(r.k) &&
        get(profile + " · pair " + r.k) >= -0.1 &&
        r.warnings.every((w) => best.warnings.includes(w))
      )
        r.v += 3;
    }
    list.sort((a, b) => b.v - a.v);
  }
  let out = [];
  while (list.length && out.length < 3) {
    let x = list.shift();
    out.push(withPlan(x));
    list = list.filter(
      (r) =>
        r.core !== x.core ||
        r.ids.filter((id) => !x.ids.includes(id)).length >= 2,
    );
    for (let r of list)
      r.v -= r.ids.filter((id) => x.ids.includes(id)).length * 1.35;
    list.sort((a, b) => b.v - a.v);
  }
  return out;
}
const heats = [1, 1, 2, 2, 3, 0.4, 0.5, 0.5, 0.3, 0, 0];
export function garmentHeat(type, season) {
  const base = heats[types.indexOf(type)];
  const warmth = season == null ? 0 : (50 - Number(season)) / 50;
  return Math.max(0, base + warmth * Math.max(0.35, base * 0.95));
}
