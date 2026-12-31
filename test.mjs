import assert from "node:assert/strict";
import { rank, learn, weather, fresh, day, migrate, key } from "./engine.mjs";
import test from "node:test";
const g = (id, type, heat, more = {}) => ({
  id,
  name: id,
  type,
  heat,
  status: "Ready",
  form: 1,
  ...more,
});
let s = {
  ...fresh(),
  items: [
    g("tee", "Top", 1),
    g("knit", "Top", 2),
    g("tank", "Top", 0.3),
    g("pants", "Bottom", 1),
    g("shell", "Coat", 2, { water: "Yes", wind: "Yes" }),
    g("parka", "Coat", 5),
    g("sneakers", "Shoes", 0.3),
    g("boots", "Shoes", 0.6, { water: "Yes" }),
  ],
};
const c = { exposure: "Outside", activity: "Office", room: 21 },
  wx = (t) => ({ cold: t, hot: t }),
  best = (t, state = s) => rank(state, c, wx(t))[0];
test("cold start and seasons", () => {
  assert(best(28).ids.includes("tank"));
  assert(best(-4).ids.includes("parka"));
  assert.equal(rank(s, c, wx(15)).length, 3);
});
test("limited, conflicting, laundry and unavailable", () => {
  assert(!rank(fresh(), c, null).length);
  assert(!rank(s, { ...c, code: 3 }, null).length);
  assert(!rank(s, c, null, ["tee"], ["tee"]).length);
  for (let status of ["Seasonal", "Archived", "Laundry", "Unavailable"])
    assert(
      !rank(
        {
          ...s,
          items: s.items.map((i) => (i.id === "pants" ? { ...i, status } : i)),
        },
        c,
        null,
      ).length,
    );
  assert(rank(s, c, null)[0].warnings.length);
});
test("hourly range excludes nighttime and includes daily extremes", () => {
  let h = {
    time: ["00", "09", "14"].map((x) => day() + "T" + x + ":00"),
    temperature_2m: [1, 12, 18],
    apparent_temperature: [-1, 10, 16],
    snowfall: [0, 0, 0],
    relative_humidity_2m: [40, 50, 60],
    wind_speed_10m: [0, 3, 6],
    precipitation_probability: [0, 50, 80],
  };
  let w = weather(h, day(), { start: 8, end: 18 });
  assert.equal(w.low, 1);
  assert.equal(w.cold, 10);
  assert.equal(w.rain, 80);
});
test("rain and snow", () => {
  for (let conditions of [{ rain: 90 }, { snow: 1 }]) {
    let r = rank(s, c, { ...wx(7), ...conditions })[0];
    assert(r.ids.includes("shell"));
    assert(r.ids.includes("boots"));
  }
});
test("transit with removable layers", () => {
  let r = rank(s, { ...c, exposure: "Mixed" }, wx(0))[0];
  assert(r.total > r.base);
  assert.equal(
    rank(s, { ...c, carry: "No" }, wx(0))[0].base,
    rank(s, { ...c, carry: "No" }, wx(0))[0].total,
  );
});
test("targeted feedback, bounded, reversible", () => {
  let e = { ids: ["parka"], item: "parka", reason: "Cold", worn: true };
  assert(
    learn([e])["heat parka"] < learn([{ ...e, worn: false }])["heat parka"],
  );
  assert.equal(learn(Array(100).fill(e))["heat parka"], -2);
  assert(!learn([e]).sensitivity);
  assert(!learn([])["heat parka"]);
});
test("rotation respects actual wear", () => {
  let a = best(17);
  assert.equal(
    best(17, { ...s, logs: [{ ids: a.ids, date: day(), kind: "Planned" }] }).k,
    a.k,
  );
  assert.notEqual(
    best(17, { ...s, logs: [{ ids: a.ids, date: day(), kind: "Worn" }] }).k,
    a.k,
  );
});
test("migration and roundtrip", () => {
  assert.equal(migrate({ version: 1, items: [] }).version, 2);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))), s);
  assert.throws(() => migrate({ ...s, version: 9 }));
  assert.throws(() => migrate({ ...s, items: [...s.items, s.items[0]] }));
});
test("simulated warm and cold users vs fixed baseline", () => {
  for (let bias of [-1.5, 1.5]) {
    let state = structuredClone(s),
      base = 0,
      personal = 0;
    for (let j = 0; j < 60; j++) {
      let t = 4 + ((j * 7) % 15),
        goal = (25 - t) / 3.3 + bias,
        r = best(t, state),
        err = goal - r.total;
      base += Math.abs(goal - best(t).total);
      personal += Math.abs(err);
      if (Math.abs(err) > 0.6)
        state.feedback.push({
          ids: r.ids,
          reason: err > 0 ? "Cold" : "Hot",
          activity: "Office",
          zone: "Outside",
          worn: true,
        });
    }
    console.log({ bias, base: base / 60, personal: personal / 60 });
    assert(personal < base);
  }
});
import { describe, offset, similarItems, garmentTraits } from "./engine.mjs";
test("fabric preference generalizes to unworn items and unlearning restores baseline", () => {
  let a = {
    ...fresh(),
    items: [
      g("first", "Top", 1, { material: "Mesh" }),
      g("second", "Top", 1, { material: "Wool" }),
      g("pants", "Bottom", 1),
    ],
  };
  let liked = {
    reason: "Like",
    ids: ["old"],
    worn: true,
    features: describe([{ material: "Wool" }]),
    activity: "Office",
  };
  assert(best(18, a).ids.includes("first"));
  a.feedback = Array(5).fill(liked);
  assert(best(18, a).ids.includes("second"));
  a.feedback.push(...Array(10).fill({ ...liked, reason: "Style" }));
  assert(best(18, a).ids.includes("first"));
  a.feedback = [];
  assert(best(18, a).ids.includes("first"));
});
test("indoor and outdoor signals can move in opposite directions", () => {
  let m = learn([
    {
      ids: [],
      reason: "Cold",
      zone: "Outside",
      activity: "Office",
      temp: 7,
      worn: true,
    },
    {
      ids: [],
      reason: "Hot",
      zone: "Indoors",
      activity: "Office",
      temp: 22,
      worn: true,
    },
  ]);
  assert(
    offset(m, "Outside", "Office", 7) > offset(m, "Outside", "Office", 27),
  );
  assert(offset(m, "Indoors", "Office", 22) < 0);
  assert(offset(m, "Outside", "Office", 7) > 0);
});
test("style and thermal learning stay separate", () => {
  let e = {
    reason: "Cold",
    zone: "Outside",
    activity: "Office",
    temp: 7,
    ids: [],
    worn: true,
  };
  let liked = {
    reason: "Like",
    ids: [],
    features: { Color: ["Blue"] },
    worn: true,
  };
  assert.equal(learn([e, liked]).sensitivity, learn([e]).sensitivity);
  assert(!learn([{ ...liked, reason: "Comfortable" }])["Color blue"]);
  assert(
    !learn([], [{ kind: "Planned", features: liked.features }])["Color blue"],
  );
  assert(
    learn([], [{ kind: "Worn", date: day(), features: liked.features }])[
      "Color blue"
    ] > 0,
  );
});
import { fitModel, direction, nearestCity } from "./engine.mjs";
test("gesture directions include upward browsing and exclude taps and diagonals", () => {
  assert.deepEqual(
    [
      [-88, 10],
      [83, 2],
      [4, 78],
      [0, -120],
      [25, 5],
      [60, 61],
    ].map(([x, y]) => direction(x, y)),
    ["Cold", "Hot", "Style", "Similar", null, null],
  );
});
test("each temperature response changes the next recommendation in the requested direction", () => {
  let w = wx(17),
    first = rank(s, c, w)[0];
  for (let reason of ["Cold", "Hot"]) {
    const a = structuredClone(s);
    a.feedback.push({
      swipe: true,
      reason,
      ids: first.ids,
      zone: "Outside",
      activity: c.activity,
      temp: 17,
    });
    a.model = fitModel(a);
    const after = rank(
      a,
      {
        ...c,
        change: { reason, ids: first.ids },
        tune: reason === "Cold" ? "Warmer" : "Cooler",
      },
      w,
      [],
      [],
      [first.k],
    )[0];
    assert(after.k !== first.k);
    assert(
      reason === "Cold" ? after.total > first.total : after.total < first.total,
    );
    assert.equal(
      Math.sign(a.model.weights.sensitivity),
      reason === "Cold" ? 1 : -1,
    );
  }
});
test("style swipe changes the learned ranking after serialization and undo reverses it", () => {
  let a = {
    ...fresh(),
    items: [
      g("a", "Top", 1, { color: "Blue" }),
      g("b", "Top", 1, { color: "Red" }),
      g("c", "Bottom", 1),
    ],
  };
  let first = best(17, a);
  a.feedback.push({
    id: "swipe1",
    swipe: true,
    ids: first.ids,
    coreIds: first.ids,
    reason: "Style",
    activity: "Office",
    features: describe([a.items[0]]),
  });
  a.model = fitModel(a);
  let restored = migrate(JSON.parse(JSON.stringify(a)));
  assert(restored.model.weights["Color blue"] < 0);
  assert.notEqual(best(17, restored).k, first.k);
  restored.feedback.pop();
  restored.model = fitModel(restored);
  assert.equal(best(17, restored).k, first.k);
});
test("city lookup uses local coordinates with a distance limit", () => {
  const towns = [
    [38881, -77104, "Arlington", 200000],
    [38900, -77030, "Washington", 650000],
  ];
  assert.equal(nearestCity(towns, 38.88, -77.1), "Arlington");
  assert.equal(nearestCity(towns, 0, 0), null);
});
test("no repeats in a one-outfit wardrobe", () => {
  let a = { ...fresh(), items: [g("dress", "Dress", 2)] },
    r = best(18, a);
  assert.equal(
    rank(
      a,
      { ...c, change: { ids: r.ids, reason: "Style" } },
      wx(18),
      [],
      [],
      [r.k],
    ).length,
    0,
  );
});
test("saved looks with accessories outrank close alternatives but honor exclusions and weather", () => {
  const belt = g("belt", "Belt", 0);
  const ids = [...best(28).ids, "belt"];
  const profile = {
    ...s,
    items: [...s.items, belt],
    logs: [{ kind: "Saved", ids }],
  };
  assert.equal(best(28, profile).k, key(ids));
  assert(!best(-4, profile).ids.includes("belt"));
  assert(!rank(profile, c, wx(28), [], ["belt"])[0].ids.includes("belt"));
  assert(
    !rank(profile, c, wx(28), [], [], [key(ids)]).some((r) => r.k === key(ids)),
  );
});

test("occasion differentiates equally warm clothes with inferred traits", () => {
  const state = {
    ...fresh(),
    items: [
      g("plain", "Top", 1),
      g("oxford", "Top", 1),
      g("gym", "Top", 1),
      g("pants", "Bottom", 1),
    ],
  };
  assert(best(20, state).ids.includes("oxford"));
  assert(
    rank(state, { ...c, activity: "Exercise" }, wx(20))[0].ids.includes("gym"),
  );
});
test("style impressions fade and worn feedback is stronger", () => {
  const e = {
    ids: ["a"],
    reason: "Style",
    swipe: true,
    coreIds: ["a"],
    features: { Color: [" Navy "] },
    activity: "Office",
  };
  const strength = (events) => Math.abs(learn(events)["Color navy"]);
  assert(strength([{ ...e, worn: true }]) > strength([e]));
  assert(
    strength([e, ...Array(100).fill({ ids: ["b"], reason: "Like" })]) < 0.01,
  );
});
test("a recent rejection outweighs the favorite bonus and cancels implicit praise", () => {
  const state = {
    ...fresh(),
    items: [
      g("blue", "Dress", 2, { color: "Blue" }),
      g("red", "Dress", 2, { color: "Red" }),
    ],
    logs: [{ id: "fav", kind: "Saved", ids: ["red"], date: day() }],
  };
  assert.deepEqual(best(20, state).ids, ["red"]);
  const features = { Color: ["Red"] };
  state.logs.push({
    id: "wear",
    kind: "Worn",
    date: day(),
    ids: ["red"],
    features,
  });
  state.feedback.push({
    ids: ["red"],
    reason: "Style",
    worn: true,
    features,
    log: "wear",
  });
  assert.deepEqual(best(20, state).ids, ["blue"]);
  assert.equal(learn(state.feedback, state.logs)["Color red"], -0.48);
});
test("disabled rotation does not penalize today's outfit", () => {
  const state = { ...fresh(), items: [g("a", "Dress", 2), g("b", "Dress", 2)] };
  state.prefs.rotation = 0;
  const ids = best(20, state).ids;
  state.logs.push({ id: "l", kind: "Worn", date: day(), ids });
  assert.deepEqual(best(20, state).ids, ids);
});
test("invalid settings and duplicate history cannot replace a profile", () => {
  const state = fresh();
  state.prefs.rotation = "invalid";
  assert.throws(() => migrate(state));
  state.prefs.rotation = 5;
  state.items = [g("a", "Dress", 2)];
  state.logs = Array(2).fill({
    id: "l",
    kind: "Worn",
    date: day(),
    ids: ["a"],
  });
  assert.throws(() => migrate(state));
});
test("partial forecasts skip missing humidity and require usable temperatures", () => {
  const h = {
    time: [day() + "T09:00", day() + "T10:00"],
    temperature_2m: [14, 16],
    relative_humidity_2m: [null, 80],
  };
  const context = { start: 8, end: 18 };
  assert.equal(weather(h, day(), context), null);
  h.apparent_temperature = [12, 15];
  assert.equal(weather(h, day(), context).humidity, 80);
});

import { paletteScore } from "./engine.mjs";
import { decodeModel, predictGarment } from "./cutout.mjs";
import { readFileSync } from "node:fs";
test("garment model is bundled and predicts a normalized distribution", () => {
  const data = readFileSync(new URL("./garments.bin", import.meta.url));
  assert.equal(data.length, 47100);
  const p = predictGarment(
    decodeModel(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
    ),
    new Float32Array(400).fill(0.7),
  );
  assert.equal(p.length, 10);
  assert(Math.abs(p.reduce((a, b) => a + b) - 1) < 1e-6);
});
test("swaps replace one optional slot, keep the rest, and honor exclusions", () => {
  const exact = ["tee", "pants", "shell", "boots"];
  const choices = rank(s, { ...c, exact, swap: "shell" }, wx(10));
  assert.equal(choices.length, 1);
  assert.deepEqual(choices[0].ids, ["tee", "pants", "parka", "boots"]);
  assert.deepEqual(
    rank(s, { ...c, exact, swap: "shell" }, wx(10), [], ["parka"]),
    [],
  );
  assert.deepEqual(rank(s, { ...c, exact, swap: "pants" }, wx(10)), []);
});
test("swaps transfer attribute preference and undo reconstructs neutral weights", () => {
  const e = {
    reason: "Swap",
    ids: ["tee", "knit"],
    from: "tee",
    to: "knit",
    before: { Color: ["Red"] },
    features: { Color: ["Blue"] },
    activity: "Office",
  };
  let m = learn([e]);
  assert(m["item tee"] < 0 && m["item knit"] > 0);
  assert(m["Color blue"] > 0 && m["Color red"] < 0);
  assert(!m.sensitivity);
  assert(!learn([])["item tee"]);
  const state = {
    ...fresh(),
    items: [g("tee", "Top", 1), g("knit", "Top", 1), g("pants", "Bottom", 1)],
    feedback: [e],
  };
  assert(best(20, state).ids.includes("knit"));
});
test("repeated wear reinforces choices gradually, within bounds and only when accepted", () => {
  const wear = {
    id: "w",
    kind: "Worn",
    date: day(-7),
    ids: ["a"],
    features: { Color: ["Blue"] },
    activity: "Office",
  };
  const once = learn([], [wear]);
  const many = learn([], Array(100).fill(wear));
  assert(many["wore a"] > once["wore a"] && many["wore a"] <= 0.8);
  assert(
    !learn([{ log: "w", reason: "Style", worn: true, ids: ["a"] }], [wear])[
      "wore a"
    ],
  );
  assert(!learn([], [{ ...wear, kind: "Saved" }])["wore a"]);
});
test("color families, accents and complementary shades affect actual rankings", () => {
  assert(paletteScore(["red", "orange"]) > paletteScore(["red", "green"]));
  assert(
    paletteScore(["navy", "red"]) > paletteScore(["red", "yellow", "blue"]),
  );
  assert(paletteScore(["#ff0000", "#00ffff"]) > 0);
  assert.equal(paletteScore(["unknown", "black"]), 0);
  const state = {
    ...fresh(),
    items: [
      g("clash", "Top", 1, { color: "Green" }),
      g("match", "Top", 1, { color: "Orange" }),
      g("pants", "Bottom", 1, { color: "Red" }),
    ],
  };
  assert(best(20, state).ids.includes("match"));
});

test("reject truncated, old and corrupt models", () => {
  assert.throws(() => decodeModel(new ArrayBuffer(12)));
  assert.throws(() => decodeModel(new ArrayBuffer(47100)));
  const data = readFileSync(new URL("./garments.bin", import.meta.url));
  data.writeFloatLE(NaN, 4);
  assert.throws(() =>
    decodeModel(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
    ),
  );
});
test("trouser silhouette survives quantization and repeated inference", () => {
  const data = readFileSync(new URL("./garments.bin", import.meta.url));
  const model = decodeModel(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
  );
  const pixels = Float32Array.from({ length: 400 }, (_, i) => {
    const x = i % 20,
      y = Math.floor(i / 20);
    return x >= 5 && x < 15 && (y < 6 || x < 9 || x > 10) ? 0.8 : 0;
  });
  const p = predictGarment(model, pixels);
  assert(p[1] > 0.9);
  assert.deepEqual(predictGarment(model, pixels), p);
});
import { styleContext } from "./engine.mjs";
test("office overrides weekend, dinner and evening use the evening profile", () => {
  const date = "2026-12-26";
  assert.equal(styleContext({ date, activity: "Office", hour: 19 }), "Work");
  assert.equal(styleContext({ date, hour: 12 }), "Weekend");
  assert.equal(styleContext({ date, hour: 18 }), "Evening");
  assert.equal(styleContext({ date, activity: "Dinner", hour: 16 }), "Evening");
  assert.equal(styleContext({ date: "2026-12-28", hour: 11 }), "Weekday");
});
test("identical wardrobe learns different picks for office, weekend and evening", () => {
  const state = fresh();
  const date = "2026-12-26";
  state.items = ["a", "b", "c"].map((id) => g(id, "Dress", 2));
  const scenes = [
    { activity: "Office", hour: 10 },
    { activity: "Everyday", hour: 10 },
    { activity: "Everyday", hour: 19 },
  ];
  state.feedback = scenes.map((scene, i) => ({
    ...scene,
    date,
    reason: "Like",
    ids: [state.items[i].id],
  }));
  state.model = fitModel(state);
  for (let [i, scene] of scenes.entries())
    assert.deepEqual(
      rank(state, { ...c, ...scene }, wx(18), [], [], [], date)[0].ids,
      [state.items[i].id],
    );
});
test("a favorite pairing transfers to a new outfit when the shoes change", () => {
  const state = fresh();
  state.items = [
    g("a", "Top", 1),
    g("b", "Top", 1),
    g("p", "Bottom", 1),
    g("shoes", "Shoes", 0.3),
  ];
  state.logs = [
    {
      kind: "Worn",
      date: day(-8),
      activity: "Office",
      ids: ["b", "p"],
      features: {},
    },
    {
      kind: "Worn",
      date: day(-8),
      activity: "Office",
      ids: ["a"],
      features: {},
    },
  ];
  const m = fitModel(state).weights;
  assert(m["match b|p"] > 0);
  assert.deepEqual(best(18, state).ids, ["b", "p", "shoes"]);
  assert(!learn([], [])["match b|p"]);
});
test("swaps learn both combinations and do not associate the two alternatives", () => {
  const e = {
    ids: ["x", "y"],
    kept: ["z"],
    reason: "Swap",
    activity: "Office",
    from: "x",
    to: "y",
  };
  const m = learn([e]);
  assert(m["match x|z"] < 0 && m["match y|z"] > 0 && !m["match x|y"]);
  assert(!learn([{ ...e, kept: undefined }])["match x|z"]);
  assert(!learn([{ ...e, reason: "Cold" }])["match x|z"]);
  assert.equal(
    learn([
      e,
      ...Array(100).fill({ activity: "Dinner", ids: ["x"], reason: "Like" }),
    ])["Work · match y|z"],
    m["Work · match y|z"],
  );
});
test("hourly scoring distinguishes days with identical extremes", () => {
  const state = fresh();
  state.items = [
    g("dress", "Dress", 2),
    g("mid", "Midlayer", 1.4),
    g("coat", "Coat", 3),
  ];
  const look = (t) =>
    rank(state, c, {
      cold: 8,
      hot: 19,
      hours: [8, t, t, t, t, t, t, 19].map((temp, hour) => ({ temp, hour })),
    })[0];
  assert(!look(8).ids.includes("mid"));
  assert(look(14).ids.includes("mid"));
  assert.deepEqual(look(14).plan[2].off, ["coat"]);
});
test("layer changes preserve protection, respect carrying and allow cooling evenings", () => {
  const exact = ["tee", "pants", "shell"],
    w = {
      cold: 10,
      hot: 23,
      hours: [10, 23, 23, 10].map((temp, hour) => ({
        hour,
        temp,
        wet: hour === 2,
      })),
    };
  const r = rank(s, { ...c, exact }, w)[0];
  assert.deepEqual(
    r.plan.map((x) => x.off),
    [[], ["shell"], [], []],
  );
  assert(!rank(s, { ...c, exact, carry: "No" }, w)[0].plan);
});
test("past and missing forecast hours do not drive afternoon layers", () => {
  const h = {
    time: [8, 13, 14, 15, 19, 20].map(
      (n) => day() + "T" + String(n).padStart(2, "0") + ":00",
    ),
    apparent_temperature: [1, 15, null, 21, 8, 6],
    temperature_2m: [2, 16, 15, 22, 9, 7],
  };
  const window = { start: 8, end: 18, hour: 13 };
  const w = weather(h, day(), window);
  assert.equal(w.cold, 15);
  assert.deepEqual(
    w.hours.map((x) => x.hour),
    [13, 15],
  );
  assert.equal(weather(h, day(), { ...window, hour: 19 }).cold, 6);
});

import { sampleProfile, sampleBack } from "./demo.mjs";
import { garmentHeat } from "./engine.mjs";
test("the demo uses complete editable pieces and the same warmth calculation", () => {
  const profile = migrate(sampleProfile());
  assert.equal(profile.items.length, 25);
  assert.equal(new Set(profile.items.map((i) => i.tile)).size, 25);
  for (const i of profile.items) {
    assert(i.name && i.material && i.color && i.formOverride);
    assert(["Yes", "No"].includes(i.water) && ["Yes", "No"].includes(i.wind));
    assert(
      i.weatherMode === "any"
        ? i.season === null
        : i.weatherMode === "specific" && Number.isFinite(i.season),
    );
    assert.equal(i.heat, garmentHeat(i.type, i.season));
  }
  assert.equal(profile.feedback.length + profile.logs.length, 0);
});
test("upgrading legacy sample data keeps edits, deletions, ratings and saved looks", () => {
  const state = fresh();
  state.items = [
    {
      ...g("g0", "Top", 1.8),
      material: "",
      style: "",
      formOverride: "",
      tile: 0,
      color: "Navy",
      water: "No",
      wind: "No",
    },
    {
      ...g("g1", "Top", 1),
      tile: 1,
      name: "My knit",
      weatherMode: "any",
      season: null,
      material: "Cashmere",
      style: "Minimal",
      formOverride: "2",
    },
  ];
  state.logs.push({ id: "fav", date: day(), kind: "Saved", ids: ["g0", "g1"] });
  state.feedback.push({
    id: "cold",
    date: day(),
    ids: ["g0"],
    reason: "Cold",
    zone: "Outside",
    activity: "Everyday",
    temp: 12,
  });
  const old = fitModel(state);
  const updated = migrate(sampleProfile(state));
  assert.equal(updated.items.length, 18);
  assert.equal(updated.items[0].material, "Merino wool");
  assert.equal(updated.items[1].material, "Cashmere");
  assert.equal(updated.items[1].name, "My knit");
  assert.equal(updated.items[1].season, null);
  assert.equal(updated.logs[0].id, "fav");
  assert.deepEqual(fitModel(updated), old);
  updated.items.pop();
  assert.equal(sampleProfile(updated).items.length, 17);
});
test("demo ratings change future picks through the normal model after reloading", () => {
  const state = sampleProfile(),
    context = { activity: "Everyday", hour: 8, exposure: "Mixed", room: 21 };
  const climate = {
    cold: 13,
    hot: 18,
    hours: [13, 14, 15, 17, 18].map((temp, hour) => ({ temp, hour })),
  };
  const pick = (profile) => rank(profile, context, climate)[0];
  const initial = pick(state);
  for (const reason of ["Cold", "Hot", "Style"]) {
    const profile = sampleProfile();
    profile.feedback = Array.from({ length: 4 }, (_, j) => ({
      ...context,
      id: "vote" + j,
      ids: initial.ids,
      coreIds: initial.ids,
      reason,
      swipe: true,
      zone: "Outside",
      temp: 15,
      date: day(),
    }));
    const reloaded = sampleProfile(
      migrate(JSON.parse(JSON.stringify(profile))),
    );
    reloaded.model = fitModel(reloaded);
    const next = pick(reloaded);
    if (reason === "Style") assert.notEqual(next.k, initial.k);
    else
      assert(
        reason === "Cold"
          ? next.total > initial.total
          : next.total < initial.total,
      );
  }
  assert.deepEqual(state.feedback, []);
});

import { photoDefaults } from "./cutout.mjs";
test("uncertain photos still prefill a category without claiming a specific garment", () => {
  const result = photoDefaults(
    { name: "sweater", type: "Top", confidence: 0.4 },
    "Blue",
  );
  assert.equal(result.name, "Blue top");
  assert.equal(result.type, "Top");
  assert.equal(result.weatherMode, "specific");
  assert.equal(result.material, "");
  assert(!("water" in result || "wind" in result));
});
test("a photo has editable defaults including dress code and weather", () => {
  const guess = { type: "Top", name: "sweater", confidence: 0.9 };
  const result = photoDefaults(guess, "Navy");
  assert.equal(result.name, "Navy sweater");
  assert.equal(result.formOverride, "1");
  assert.equal(result.material, "Knit");
  assert.equal(result.season, 23);
  const changed = photoDefaults(guess, "Navy", "Belt");
  assert.equal(changed.name, "Navy belt");
  assert.equal(changed.weatherMode, "any");
  assert.notEqual(changed.material, result.material);
});

test("sample outfits mix back views and front-only pieces without overriding edits", () => {
  const state = migrate(JSON.parse(JSON.stringify(sampleProfile())));
  assert.equal(state.items.filter(sampleBack).length, 20);
  assert.equal(sampleBack(state.items[9]), false);
  assert.equal(sampleBack(state.items[8]), true);
  const piece = state.items[8];
  assert.equal(sampleBack({ ...piece, photo: "replacement" }), false);
  assert.equal(sampleBack({ ...piece, backPhoto: null }), false);
  assert.equal(sampleBack({ ...piece, backPhoto: "custom" }), false);
  assert.equal(sampleBack({ ...piece, id: "personal" }), false);
});

test("legacy Style labels are inert while rejection learns fabric, color and pairings", () => {
  const outfit = [
    g("a", "Top", 1, { material: "Linen", color: "Blue", style: "Classic" }),
    g("b", "Bottom", 1, { color: "Tan" }),
  ];
  assert.equal(describe(outfit).Style, undefined);
  const weights = learn([{
    reason: "Style", swipe: true, ids: ["a", "b"], coreIds: ["a", "b"],
    features: { ...describe(outfit), Style: ["Classic"] },
  }]);
  assert.equal(weights["Style classic"], undefined);
  for (const key of ["Material linen", "Color blue", "match a|b", "item a"])
    assert(weights[key] < 0, key);
  const profile = { ...fresh(), items: outfit };
  const baseline = best(18, profile).v;
  profile.prefs.style = "Classic";
  assert.equal(best(18, profile).v, baseline);
  assert.equal("style" in photoDefaults({ type: "Top" }, "Blue"), false);
});

import { garmentMask } from "./cutout.mjs";

test("confident light fabric survives even when it matches the frame", () => {
  const prob = new Float32Array(64 * 64);
  const rgb = new Uint8ClampedArray(prob.length * 4).fill(240);
  prob.fill(0.95, 30 * 64, 34 * 64);
  const result = garmentMask(prob, rgb, 64);
  assert(result[32 * 64 + 30] > 0.9);
  assert.equal(result[29 * 64 + 30], 0);
});

test("recover a faded cuff without crossing a gap or growing indefinitely", () => {
  const prob = new Float32Array(64 * 64);
  const rgb = new Uint8ClampedArray(prob.length * 4).fill(250);
  for (let y = 25; y < 35; y++)
    for (let x = 15; x < 50; x++) {
      const j = y * 64 + x;
      if (x === 28) continue;
      rgb.fill(34, j * 4, j * 4 + 3);
      if (x >= 30 && x < 35) prob[j] = 0.9;
    }
  const result = garmentMask(prob, rgb, 64);
  assert(result[30 * 64 + 43] > 0.38);
  assert.equal(result[30 * 64 + 47], 0);
  assert.equal(result[30 * 64 + 27], 0);
  assert.equal(result[24 * 64 + 32], 0);
});

test("similar browsing keeps the outfit context, locks and preference history", () => {
  const state = fresh();
  const top = { material: "Linen", color: "Blue" };
  state.items = [
    g("first", "Top", 1, top),
    g("contrast", "Top", 1, { material: "Mesh", color: "Red" }),
    g("near", "Top", 1, top),
    g("pants", "Bottom", 1),
  ];
  const ids = ["first", "pants"];
  const browse = { ...c, change: { reason: "Similar", ids } };
  const before = JSON.stringify(state);
  const next = rank(state, browse, wx(18), ["pants"])[0];
  assert(next.ids.includes("near") && next.ids.includes("pants"));
  assert(!rank(state, browse, wx(18), ids).length);
  assert(!rank(state, browse, wx(18), ["pants"], ["contrast"], [next.k]).length);
  assert.equal(JSON.stringify(state), before);
});

import { cleanFlecks, polishPixels } from "./cutout.mjs";
test("touch-up clears isolated flecks while keeping both shoes and thin seams", () => {
  const mask = new Uint8ClampedArray(100 * 100 * 4);
  for (let x = 10; x < 90; x++) {
    mask[4 * (3000 + x) + 3] = 255;
    mask[4 * (6000 + x) + 3] = 255;
  }
  mask[3] = 255;
  cleanFlecks(mask, 100);
  assert.equal(mask[3], 0);
  assert.equal(mask.filter(v => v === 255).length, 160);
});
test("touch-up gives dark fabric a bounded lift and keeps neutral highlights", () => {
  const pixels = new Uint8ClampedArray([30,45,60,255, 30,45,60,255, 255,255,255,255]);
  const mask = new Uint8ClampedArray([0,0,0,255, 0,0,0,255, 0,0,0,0]);
  polishPixels(pixels, mask, 3);
  assert(pixels[0] > 30 && pixels[0] <= 44);
  assert.equal(pixels[2] - pixels[0], 30);
  assert.deepEqual([...pixels.slice(8)], [255,255,255,255]);
});
import { clearBackdropShadow } from "./cutout.mjs";
test("neutral fabric and interior prints survive white backdrop cleanup", () => {
  const pixels = new Uint8ClampedArray(40 * 40 * 4).fill(255);
  const mask = new Uint8ClampedArray(pixels.length);
  for (let y = 8; y < 32; y++) for (let x = 8; x < 32; x++) {
    const k = 4 * (y * 40 + x);
    pixels.fill(205, k, k+3);
    mask[k+3] = 255;
  }
  const before = mask.slice();
  clearBackdropShadow(pixels, mask, 40);
  assert.deepEqual(mask, before);
  const center = 4 * (20 * 40 + 20);
  for (let k = 0; k < pixels.length; k += 4)
    if (mask[k+3] && k !== center && k !== 4 * (8*40+10)) pixels[k+2] = 160;
  clearBackdropShadow(pixels, mask, 40);
  assert.equal(mask[center+3], 255);
  assert.equal(mask[4*(8*40+10)+3], 0);
});

test("similar pieces are flagged by category, color and compatible fabric", () => {
  const owned = [
    g("a", "Top", 1, { name: "Work tee", color: "Navy", material: "Cotton" }),
    g("b", "Top", 1, { name: "Old top", color: "Gray", material: "Not sure" }),
    g("c", "Bottom", 1, { name: "Jeans", color: "Blue", photo: "data:x" }),
  ];
  const ids = (item) => similarItems(item, owned).map((i) => i.id);
  assert.deepEqual(ids({ type: "Top", color: "navy blue" }), ["a"]);
  assert.deepEqual(ids({ type: "Top", color: "Grey", material: "Wool" }), ["b"]);
  assert.deepEqual(ids({ type: "Top", color: "Navy", material: "Wool" }), []);
  assert.deepEqual(ids({ type: "Bottom", color: "Navy" }), []);
  assert.deepEqual(ids({ type: "Top", color: "" }), []);
  assert.deepEqual(ids({ type: "Hat", name: "work tee" }), ["a"]);
  assert.deepEqual(ids({ type: "Hat", photo: "data:x" }), ["c"]);
  assert.deepEqual(ids({ ...owned[0] }), []);
});
test("Any and Gym dress codes and unsure fabric", () => {
  const any = g("any", "Top", 1, { formOverride: "any" });
  const gym = g("gym", "Top", 1, { formOverride: "gym" });
  assert.deepEqual(describe([any]).Formality, []);
  assert.deepEqual(describe([gym]).Formality, [1]);
  assert.equal(garmentTraits(gym).sport, true);
  assert.deepEqual(describe([{ ...any, material: "Not sure" }]).Material, []);
  const state = { ...fresh(), items: [any, g("pants", "Bottom", 1, { form: 3 })] };
  const context = { activity: "Office", form: 3, code: 3 };
  const [look] = rank(state, context, null);
  assert(look.ids.includes("any") && Number.isFinite(look.v));
  const alone = rank({ ...fresh(), items: [any] }, context, null);
  assert(alone.every((r) => Number.isFinite(r.v)));
  const exercise = rank(
    { ...fresh(), items: [g("plain", "Top", 1), gym, g("pants", "Bottom", 1)] },
    { activity: "Exercise" },
    null,
  );
  assert(exercise[0].ids.includes("gym"));
});
test("retired cotton fabrics become plain cotton", () => {
  const data = migrate({
    ...fresh(),
    items: [
      g("a", "Top", 1, { material: "Cotton jersey" }),
      g("b", "Top", 1, { material: "Woven cotton" }),
      g("c", "Top", 1, { material: "Wool" }),
    ],
    logs: [
      {
        id: "l",
        date: day(),
        kind: "Worn",
        ids: ["a"],
        features: { Material: ["Cotton jersey"] },
      },
    ],
  });
  assert.deepEqual(data.items.map((i) => i.material), ["Cotton", "Cotton", "Wool"]);
  assert.deepEqual(data.logs[0].features.Material, ["Cotton"]);
});
import { smoothEdge } from "./cutout.mjs";
test("touch-up straightens ragged edges, keeps thin straps and drops the halo", () => {
  const w = 600, mask = new Uint8ClampedArray(w * w * 4);
  const pixels = new Uint8ClampedArray(w * w * 4).fill(255);
  const set = (x, y) => {
    mask[4 * (y * w + x) + 3] = 255;
    pixels.fill(40, 4 * (y * w + x), 4 * (y * w + x) + 3);
  };
  // A block with a saw-toothed left side, and a narrow strap above it.
  for (let y = 250; y < 500; y++)
    for (let x = 200 + (y % 6 < 3 ? 0 : 5); x < 450; x++) set(x, y);
  for (let y = 100; y < 250; y++) for (let x = 320; x < 326; x++) set(x, y);
  smoothEdge(mask, pixels, w);
  const a = (x, y) => mask[4 * (y * w + x) + 3];
  const edge = [];
  for (let y = 300; y < 450; y++) {
    let x = 180;
    while (a(x, y) < 128) x++;
    edge.push(x);
  }
  assert(Math.max(...edge) - Math.min(...edge) <= 1);
  assert(a(322, 170) > 200 || a(323, 170) > 200);
  assert.equal(a(300, 400), 255);
  assert.equal(a(150, 400), 0);
  for (let x = edge[0]; x < edge[0] + 8; x++)
    assert(pixels[4 * (300 * w + x)] < 60);
});
import { peelBackdrop } from "./cutout.mjs";
test("touch-up trims backdrop slivers without eating fabric", () => {
  const w = 300, mask = new Uint8ClampedArray(w * w * 4);
  const pixels = new Uint8ClampedArray(w * w * 4);
  for (let y = 0; y < w; y++)
    for (let x = 0; x < w; x++) {
      const k = 4 * (y * w + x), inside = x >= 100 && x < 200 && y >= 100 && y < 200;
      pixels.set(inside ? [20, 30, 80] : [170, 140, 110], k);
      // The mask overshoots the garment by two pixels on the left.
      if (x >= 98 && x < 200 && y >= 100 && y < 200) mask[k + 3] = 255;
    }
  peelBackdrop(mask, pixels, w);
  const a = (x, y) => mask[4 * (y * w + x) + 3];
  assert.equal(a(98, 150), 0);
  assert.equal(a(99, 150), 0);
  assert.equal(a(100, 150), 255);
  assert.equal(a(199, 150), 255);
});

test("temperature corrections never reverse direction when choices run out", () => {
  const state = { ...fresh(), items: [
    g("thin", "Top", 1), g("thick", "Top", 2), g("pants", "Bottom", 1),
  ] };
  for (const [reason, top] of [["Cold", "thick"], ["Hot", "thin"]]) {
    const ids = [top, "pants"];
    const next = rank(state, { ...c, change: { reason, ids } }, wx(17), [], [], [key(ids)]);
    assert.deepEqual(next, []);
  }
});

test("worn style feedback learns core pieces on reload and reverses on undo", () => {
  const ids = ["tee", "pants", "boots"];
  const state = { ...fresh(), items: s.items, logs: [
    { id: "wear", kind: "Worn", date: day(), ids, features: {} },
  ] };
  const before = fitModel(state);
  state.feedback.push({ id: "rating", ids, reason: "Style", worn: true, log: "wear" });
  const restored = migrate(JSON.parse(JSON.stringify(state)));
  const m = fitModel(restored).weights;
  assert(m["pair " + key(ids)] < m["item tee"]);
  assert(m["item tee"] < 0 && m["item pants"] < 0);
  assert.equal(m["item boots"], undefined);
  restored.feedback.pop();
  assert.deepEqual(fitModel(restored), before);
});
