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
import { describe, offset } from "./engine.mjs";
test("style generalizes to unworn items and unlearning restores baseline", () => {
  let a = {
    ...fresh(),
    items: [
      g("first", "Top", 1, { style: "Sport" }),
      g("second", "Top", 1, { style: "Classic" }),
      g("pants", "Bottom", 1),
    ],
  };
  let liked = {
    reason: "Like",
    ids: ["old"],
    worn: true,
    features: describe([{ style: "Classic" }]),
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
