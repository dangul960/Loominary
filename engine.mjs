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
    prefs: { unit: "F", rotation: 5, bias: 0, style: "Any" },
    contexts: {},
  };
}
export function migrate(o) {
  if (o.version === 1)
    o = {
      ...fresh(),
      ...o,
      items: o.items.map((i) => ({ form: 1, status: "Ready", heat: 1, ...i })),
      prefs: { ...fresh().prefs, ...o.prefs },
      version: 2,
    };
  const valid = (x) => typeof x === "string" && /^[\w-]+$/.test(x);
  if (
    !o ||
    typeof o !== "object" ||
    o.version !== 2 ||
    !o.prefs ||
    !o.contexts ||
    !["items", "logs", "feedback", "views"].every((k) => Array.isArray(o[k])) ||
    new Set(o.items.map((i) => i.id)).size !== o.items.length ||
    o.items.some(
      (i) =>
        !valid(i.id) ||
        !types.includes(i.type) ||
        typeof i.name !== "string" ||
        !Number.isFinite(+i.heat) ||
        (i.photo && !/^data:image\/(jpeg|webp|png);base64,/.test(i.photo)),
    ) ||
    [...o.logs, ...o.feedback, ...o.views].some(
      (l) =>
        !Array.isArray(l.ids) ||
        !l.ids.every((id) => o.items.some((i) => i.id === id)),
    )
  )
    throw Error("Invalid or unsupported backup");
  if (
    !["F", "C"].includes(o.prefs.unit) ||
    typeof o.contexts !== "object" ||
    Object.values(o.contexts).some(
      (c) =>
        !c || typeof c !== "object" || (c.ban && typeof c.ban !== "string"),
    ) ||
    o.logs.some(
      (l) =>
        !valid(l.id) ||
        !["Saved", "Worn", "Planned"].includes(l.kind) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(l.date),
    ) ||
    o.feedback.some(
      (e) =>
        !valid(e.id) ||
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
  return o;
}
export function learn(events) {
  let m = Object.create(null);
  for (const [j, e] of events.entries()) {
    let w = (e.worn ? 1 : 0.38) * 0.97 ** (events.length - j - 1),
      add = (k, v) => (m[k] = clamp((m[k] || 0) + v * w));
    let t = e.reason === "Cold" ? 1 : e.reason === "Hot" ? -1 : 0;
    if (t) {
      if (e.item) add("heat " + e.item, -t * 0.42);
      else {
        add("sensitivity", t * 0.18);
        add("comfort " + e.zone + " " + e.activity, t * 0.43);
      }
    } else if (e.item) add("item " + e.item, e.reason === "Like" ? 1 : -1);
    else if (e.reason === "Layers") add("layers", e.layers ? -1 : 1);
    else if (e.reason === "Variety") add("rotation", 1);
    else if (e.reason === "Occasion") add(e.activity + key(e.ids), -2);
    else {
      let positive = ["Like", "Comfortable"].includes(e.reason);
      add("pair " + key(e.ids), positive ? 1 : -1.5);
      for (let [field, values] of Object.entries(e.features || {}))
        if (positive || e.reason === field)
          for (let v of new Set(values.filter(Boolean)))
            add(field + " " + v, positive ? 0.17 : -0.7);
    }
  }
  return m;
}
export function weather(h, date, c) {
  let rows = h?.time
    .map((t, i) => (t.startsWith(date) ? i : -1))
    .filter((i) => i >= 0);
  if (!rows?.length) return null;
  let use = rows.filter(
    (i) =>
      +h.time[i].slice(11, 13) >= +c.start &&
      +h.time[i].slice(11, 13) <= +c.end,
  );
  if (!use.length) return null;
  const vals = (k, a = use) => a.map((i) => h[k][i]).filter(Number.isFinite);
  let f = vals("apparent_temperature"),
    temps = vals("temperature_2m", rows);
  if (!temps.length || !f.length) return null;
  return {
    low: Math.min(...temps),
    high: Math.max(...temps),
    cold: Math.min(...f),
    hot: Math.max(...f),
    rain: Math.max(0, ...vals("precipitation_probability")),
    snow: Math.max(0, ...vals("snowfall")),
    wind: Math.max(0, ...vals("wind_speed_10m")),
    humidity: Math.round(
      vals("relative_humidity_2m").reduce((a, b) => a + b, 0) / use.length,
    ),
  };
}
export function rank(s, c, w, locks = [], skip = [], seen = [], date = day()) {
  let m = learn(s.feedback),
    p = s.prefs,
    get = (k) => m[k] || 0,
    wear = s.logs.filter((l) => l.kind === "Worn" && l.date <= date),
    fav = new Set(
      s.logs.filter((l) => l.kind === "Saved").map((l) => key(l.ids)),
    );
  let active = s.items.filter(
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
                i.style,
                i.pattern,
                i.fit,
              ]
                .join(" ")
                .toLowerCase()
                .includes(b.trim()),
          )) &&
      (!+c.code || +i.form >= +c.code),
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
        get("sensitivity") +
        get("comfort " + z + " " + c.activity) +
        (c.tune === "Warmer" ? 1.6 : c.tune === "Cooler" ? -1.6 : 0) -
        (z === "Outside" ? intensity : 0),
    );
  let cold = target(w?.cold ?? 18, "Outside"),
    hot = target(w?.hot ?? 18, "Outside"),
    room = target(+c.room || 21, "Indoors"),
    wet = w?.rain >= 45 || w?.snow > 0;
  let score = new Map(),
    heat = (i) => Math.max(0, +i.heat + get("heat " + i.id)),
    recent = new Map();
  for (let l of wear) {
    let age = (Date.parse(date) - Date.parse(l.date)) / 86400000;
    let penalty = Math.max(
      0,
      1 - age / Math.max(1, +p.rotation + get("rotation")),
    );
    for (let k of [...l.ids, key(l.ids)])
      recent.set(k, (recent.get(k) || 0) + penalty);
  }
  for (let i of active) {
    let basic = !["Top", "Bottom", "Dress"].includes(i.type);
    let range = w
      ? Math.max(0, +i.min - w.hot || 0, w.cold - (+i.max || 60))
      : 0;
    score.set(
      i,
      get("item " + i.id) +
        get("Color " + i.color) +
        get("Style " + i.style) +
        get("Pattern " + i.pattern) +
        get("Formality " + i.form) +
        (p.style === i.style ? 0.55 : 0) -
        Math.abs(+i.form - (+c.form || 1)) * 0.8 -
        (recent.get(i.id) || 0) * (basic ? 0.28 : 1.4) -
        Math.min(2, range * 0.09) +
        (wear.some((l) => l.ids.includes(i.id)) ? 0 : 0.14),
    );
  }
  const group = (t) => active.filter((i) => i.type === t),
    required = (t) => group(t).filter((i) => locks.includes(i.id));
  const options = (t) =>
    required(t).length ? required(t) : [null, ...group(t)];
  const lockedItems = active.filter((i) => locks.includes(i.id));
  if (new Set(lockedItems.map((i) => i.type)).size !== lockedItems.length)
    return [];
  let cores = group("Dress").map((i) => [i]);
  for (let a of group("Top")) for (let b of group("Bottom")) cores.push([a, b]);
  const removable = (i) =>
    ["Midlayer", "Coat", "Scarf", "Gloves", "Hat"].includes(i.type) &&
    c.carry !== "No";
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
      forms.push(+i.form);
      patterns += !!i.pattern && i.pattern !== "Solid";
      for (let col of [i.color, i.second])
        if (
          col &&
          !/black|white|gray|grey|beige|navy|cream|tan|brown|ivory/i.test(col)
        )
          colors.add(col);
      if (i.type === "Shoes") boots = i.water === "Yes";
      else if (["Coat", "Top", "Dress"].includes(i.type)) {
        protect ||= i.water === "Yes";
        wind ||= i.wind === "Yes";
      }
      if (["Coat", "Midlayer", "Hat", "Gloves", "Scarf"].includes(i.type))
        layers++;
    }
    let err =
      (1 - inside) *
        (0.64 * Math.abs(total - cold) +
          0.36 * Math.abs(Math.max(base, Math.min(total, hot)) - hot)) +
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
      Math.max(0, colors.size - 1) * 0.9 +
      Math.max(0, patterns - 1) * 1.2 +
      (Math.max(...forms) - Math.min(...forms)) * 0.65;
    v +=
      get("pair " + k) +
      get(c.activity + k) +
      (fav.has(k) ? 0.8 : 0) -
      3 * (recent.get(k) || 0) +
      layers * (get("layers") * 0.4 - (c.tune === "Minimal" ? 2 : 0.55));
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
  let list = beam
    .map(evaluate)
    .filter((r) => locks.every((id) => r.ids.includes(id)))
    .sort((a, b) => b.v - a.v);
  if (!list.length) return [];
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
  let out = [];
  while (list.length && out.length < 3) {
    let x = list.shift();
    out.push(x);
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
