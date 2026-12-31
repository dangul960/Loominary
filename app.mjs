import { sampleProfile, sampleBack } from "./demo.mjs";
import { isolate, photoDefaults } from "./cutout.mjs";
import {
  types,
  key,
  day,
  fresh,
  migrate,
  rank,
  learn,
  fitModel,
  garmentHeat, garmentTraits,
  styleContext,
  direction,
  nearestCity,
  describe,
  offset,
  similarItems,
  thermal,
  weather,
} from "./engine.mjs";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("#sheet"),
  prefs = $("#preferences"),
  uid = () => crypto.randomUUID();
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (x) => "&#" + x.charCodeAt(0) + ";");
const paths = {
  prev:"M15 5l-7 7 7 7", next:"M9 5l7 7-7 7",
  water:"M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13ZM8 15q0 3 3 3",
  wind:"M3 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-2-5M4 16h10a3 3 0 1 1-3 3",
  cold: "M12 2v20M3 7l18 10M3 17L21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4m12 14-1-4 4-2M6 19l1-4-4-2M18 5l-1 4 4 2",
  dislike:
    "M4 4l16 16M12 21l-9-9C-1 6 5 2 9 5M13 6C18 1 25 7 20 13l-2 2M15 18l-3 3",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.1",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  message: "M3 4h18v13H9l-6 4zM7 9h10M7 13h6",
  Today:
    "M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2M19 2v5m-2.5-2.5h5",
  Wardrobe: "M9 7a3 3 0 1 1 4 3q-1 0-1 2L2 18v1h20v-1l-10-6",
  Outfits: "M12 3l10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5",
  Insights: "M4 20V10m8 10V4m8 16v-7",
  Gear: "M19.39 8.94L19.73 9.93L22.05 10.23L22.05 13.77L19.73 14.07L19.39 15.06L18.93 16.00L20.36 17.85L17.85 20.36L16.00 18.93L15.06 19.39L14.07 19.73L13.77 22.05L10.23 22.05L9.93 19.73L8.94 19.39L8.00 18.93L6.15 20.36L3.64 17.85L5.07 16.00L4.61 15.06L4.27 14.07L1.95 13.77L1.95 10.23L4.27 9.93L4.61 8.94L5.07 8.00L3.64 6.15L6.15 3.64L8.00 5.07L8.94 4.61L9.93 4.27L10.23 1.95L13.77 1.95L14.07 4.27L15.06 4.61L16.00 5.07L17.85 3.64L20.36 6.15L18.93 8.00ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon: "M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z",
  system: "M8 3h8q2 0 2 2v14q0 2-2 2H8q-2 0-2-2V5q0-2 2-2ZM11 18h2",
  expand: "M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5",
  edit: "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  sparkle: "M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3ZM19 2v6m-3-3h6",
  undo: "M9 5l-6 6 6 6M3 11h11q7 0 7 8",
  camera: "M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  photos: "M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 9h.1",
  pin: "M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  more: "M5 12h.1M12 12h.1M19 12h.1",
  Settings:
    "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  flip: "M3 10a7 7 0 0 1 7-5h10m-3.5-3.5L20 5l-3.5 3.5M21 14a7 7 0 0 1-7 5H4m3.5-3.5L4 19l3.5 3.5",
  heart: "M12 21L3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z",
  plus: "M12 4v16M4 12h16",
  check: "M4 12l5 5L20 6",
  reload: "M20 10a8 8 0 1 0-1 7M20 4v6h-6",
  close: "M5 5l14 14M19 5L5 19",
  calendar: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16",
};
const icon = (n) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[n] +
  '"/></svg>';
let actions = [],
  shown = null,
  brief = "";
function btn(label, fn, cls = "", title = "") {
  let id = actions.push(fn) - 1;
  return (
    '<button type="button" class="' +
    cls +
    '" data-i="' +
    id +
    '" ' +
    (title ? 'aria-label="' + esc(title) + '"' : "") +
    ">" +
    label +
    "</button>"
  );
}
document.onclick = async (e) => {
  let b = e.target.closest("button[data-i]");
  if (b && !b.disabled) {
    b.disabled = true;
    try {
      await actions[b.dataset.i]();
    } catch (err) {
      alert(err.message);
    } finally {
      b.disabled = false;
      if (e.detail && document.activeElement === b) b.blur();
    }
  }
};
let timer;
function toast(t) {
  clearTimeout(timer);
  const host = modal.open ? modal : prefs.open ? prefs : document.body;
  if ($("#toast").parentNode !== host) host.append($("#toast"));
  $("#toast").textContent = t;
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
const input = (label, k, v = "", type = "text", attr = "") =>
  "<label>" +
  label +
  '<input name="' +
  k +
  '" type="' +
  type +
  '" value="' +
  esc(v) +
  '" ' +
  attr +
  "></label>";
const sel = (label, k, v, arr) =>
  "<label>" +
  label +
  '<select name="' +
  k +
  '">' +
  ((v == null || v === "") &&
  !arr.some((x) => (Array.isArray(x) ? x[0] : x) === "")
    ? [["", "—"], ...arr]
    : arr
  )
    .map((x) => {
      let [a, b] = Array.isArray(x) ? x : [x, x];
      return (
        '<option value="' +
        esc(a) +
        '" ' +
        (String(a) === String(v) ? "selected" : "") +
        ">" +
        esc(b) +
        "</option>"
      );
    })
    .join("") +
  "</select></label>";
const fields = (...a) => '<div class="fields">' + a.join("") + "</div>";
function sheet(title, body, save, caption = "Save") {
  if (modal.contains($("#toast"))) document.body.append($("#toast"));
  modal.innerHTML =
    '<div class="row"><h2 tabindex="-1" autofocus id="sheetHeading">' +
    esc(title) +
    "</h2>" +
    btn(icon("close"), () => dismiss(modal), "plain", "Close") +
    "</div><form>" +
    body +
    (save && caption
      ? '<button class="wide primary">' + icon("check") + caption + "</button>"
      : "") +
    "</form>";
  modal.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    let b = e.submitter;
    if (b) b.disabled = true;
    try {
      await save?.(Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      alert(err.message);
    } finally {
      if (b) b.disabled = false;
    }
  };
  modal.showModal();
  $("#sheetHeading").focus({ preventScroll: true });
  modal.scrollTop = 0;
}
let db,
  s,
  demo = false,
  tab = "Today",
  date = day(),
  locks = [],
  skip = [],
  seen = [],
  regen = 0,
  tune = "",
  busy = false,
  search = "",
  filter = "All",
  selecting = false,
  selected = [],
  section = "Saved",
  request = 0;
const item = (id) => s.items.find((i) => i.id === id),
  names = (ids) => ids.map((id) => esc(item(id)?.name)).join(" · ");
const weekend = (d) =>
  [0, 6].includes(new Date(d + "T12:00").getDay()) ? "Weekend" : "Weekday";
const context = (d = date) => ({
  activity: "Everyday",
  exposure: "Mixed",
  room: 21,
  start: 8,
  end: 18,
  walk: 0,
  form: 0,
  carry: "Yes",
  code: 0,
  ...s.contexts[weekend(d)],
  ...s.contexts[d],
  ...quickContext(s.contexts[d]?.quickDress),
  date: d,
  hour: d === day() ? new Date().getHours() : undefined,
  ...(["Casual", "Formal"].includes(tune)
    ? { form: tune === "Casual" ? 1 : 3 }
    : {}),
  tune,
});
const f = (x) =>
  s.prefs.unit === "F" ? Math.round(x * 1.8 + 32) : Math.round(x);
const cel = (x) =>
  x === ""
    ? ""
    : s.prefs.unit === "F"
      ? Math.round(((x - 32) / 1.8) * 10) / 10
      : +x;
const temp = (x) => f(x) + "°" + s.prefs.unit;
const ready = () => s.items.filter((i) => i.status === "Ready");
function reset() {
  clearSession();
  brief = "";
  locks = [];
  skip = [];
  tune = "";
}
let tabAnimation;
function go(t) {
  const tabs = ["Today", "Wardrobe", "Outfits", "Insights"];
  const direction = Math.sign(tabs.indexOf(t) - tabs.indexOf(tab));
  dismiss(prefs);
  tab = t;
  toast("");
  selecting = false;
  selected = [];
  dismiss(modal);
  render();
  main.scrollTop = 0;
  scrollTo(0, 0);
  tabAnimation?.cancel();
  if (direction && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("#deck")
      ?.getAnimations()
      .filter((a) => a.animationName === "enter")
      .forEach((a) => a.cancel());
    tabAnimation = main.animate(
      [
        { opacity: 0.35, transform: "translateX(" + direction * 12 + "px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 285, easing: "cubic-bezier(.22,.68,.23,1)" },
    );
  }
}
let switching = false;
function read(mode = demo) {
  return new Promise((ok, no) => {
    let r = db
      .transaction("store")
      .objectStore("store")
      .get(mode ? "demo" : "real");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
// Serialize short background writes with user actions instead of dropping either.
let writing = Promise.resolve();
function save(fn, msg, redraw = true) {
  const profile = demo;
  const result = writing.then(() => {
    if (switching || demo !== profile)
      throw Error("Profile changed. Please try again.");
    return commit(fn, msg, redraw);
  });
  writing = result.catch(() => {});
  return result;
}
async function commit(fn, msg, redraw) {
  if (busy) throw Error("Another change is saving. Try again in a moment.");
  busy = true;
  try {
    let next = structuredClone(s);
    fn(next);
    next.rev = (s.rev || 0) + 1;
    migrate(next);
    next.model = fitModel(next);
    await new Promise((ok, no) => {
      let tx = db.transaction("store", "readwrite"),
        st = tx.objectStore("store"),
        k = demo ? "demo" : "real",
        r = st.get(k);
      r.onsuccess = () => {
        if ((r.result?.rev || 0) !== (s.rev || 0)) tx.abort();
        else st.put(next, k);
      };
      tx.oncomplete = ok;
      tx.onabort = () =>
        no(
          Error(
            tx.error?.name === "QuotaExceededError"
              ? "Storage full. Export a backup and free space."
              : "Save failed. Another tab may have changed your data. Reload before continuing.",
          ),
        );
    });
    s = next;
    if (redraw) {
      dismiss(modal);
      queueMicrotask(render);
    }
    if (msg) toast(msg);
  } finally {
    busy = false;
  }
}
function convertOldPlans(profile) {
  for (const record of profile.logs) {
    if (record.kind === "Planned") {
      record.kind = "Saved";
      record.date = day();
    }
  }
}
async function load(mode) {
  if (busy || switching || inFlight) return;
  switching = true;
  let profile;
  try {
    const stored = await read(mode);
    profile = stored ? migrate(stored) : undefined;
    if (mode) profile = sampleProfile(profile);
    else profile ??= fresh();
  } finally {
    switching = false;
  }
  demo = mode;
  loading = false;
  locationIssue = "";
  lastFix = 0;
  request++;
  s = profile;
  convertOldPlans(s);
  s.items.forEach((i) => (i.status = "Ready"));
  s.model = fitModel(s);
  reset();
  date = day();
  search = "";
  filter = "All";
  section = "Saved";
  garmentFilter = selectedDay = "";
  calendarOpen = false;
  month = day().slice(0,7);
  go("Today");
  refresh();
}
async function json(url) {
  let r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw Error("Weather service unavailable");
  return r.json();
}
let loading = false,
  weatherPending = false;
modal.addEventListener("close", () => {
  if (!modal.open && weatherPending && !inFlight) {
    weatherPending = false;
    if (tab === "Today" || prefs.open) render();
  }
});
const forecast = (loc) =>
  json(
    "https://api.open-meteo.com/v1/forecast?latitude=" +
      loc.latitude +
      "&longitude=" +
      loc.longitude +
      "&timezone=auto&forecast_days=2&hourly=temperature_2m,apparent_temperature,precipitation_probability,wind_speed_10m,relative_humidity_2m,snowfall",
  );
let locationIssue = "",
  lastFix = 0;
let cities;
async function labelCity(loc) {
  try {
    cities ??= await json("./cities.json");
    return (
      nearestCity(cities, loc.latitude, loc.longitude) || "Current location"
    );
  } catch {
    return "Current location";
  }
}
let asked = false;
async function locate() {
  if (!navigator.geolocation) throw Error("Device location is unavailable.");
  const position = await new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      resolve,
      (err) =>
        reject(
          Error(
            err.code === 1
              ? "Location permission denied."
              : "Could not get your location.",
          ),
        ),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    ),
  );
  return {
    name: "Current location",
    latitude: +position.coords.latitude.toFixed(2),
    longitude: +position.coords.longitude.toFixed(2),
    auto: true,
  };
}
async function refresh(force = false, enable = false) {
  if (demo || inFlight || (loading && !force)) return;
  let loc = s.prefs.loc,
    id = ++request;
  if (!loc && !enable) {
    if (s.prefs.manual || asked) return;
    asked = true;
    enable = true;
  }
  const fresh = Date.now() - s.cache?.at < 3600000;
  if (
    !force &&
    !enable &&
    fresh &&
    (!loc?.auto || Date.now() - lastFix < 300000)
  )
    return;
  loading = true;
  if (!modal.open && tab === "Today") render();
  try {
    if (enable || loc?.auto) {
      let next;
      try {
        next = await locate();
      } catch (err) {
        if (id !== request) return;
        locationIssue = err.message;
        if (force && enable && !modal.open) locationSheet(err.message);
        if (!loc || fresh || !navigator.onLine) return;
        // A temporary GPS failure should not prevent refreshing the last city.
        next = loc;
      }
      if (id !== request) return;
      if (next !== loc) {
        locationIssue = "";
        lastFix = Date.now();
      }
      const moved =
        next !== loc &&
        (!loc?.auto ||
          loc.name === "Current location" ||
          next.latitude !== loc.latitude ||
          next.longitude !== loc.longitude);
      if (!moved && !force && fresh) return;
      if (moved) {
        loc = next;
        loc.name = await labelCity(next);
        if (id !== request) return;
        await save(
          (x) => {
            x.prefs.loc = loc;
            delete x.prefs.manual;
            delete x.cache;
          },
          "",
          false,
        );
        if (id !== request) return;
      }
    }
    if (!navigator.onLine) return;
    const data = await forecast(loc);
    if (id !== request) return;
    if (!weather(data.hourly, day(), context(day()))) throw Error();
    await save(
      (x) => {
        if (id === request) x.cache = { h: data.hourly, at: Date.now() };
      },
      "",
      false,
    );
  } catch {
    if (id === request) toast("Forecast unavailable. Check your connection.");
  } finally {
    if (id === request) {
      loading = false;
      if (modal.open) weatherPending = true;
      else if (!inFlight && (tab === "Today" || prefs.open)) render();
    }
  }
}
function useLocation() {
  dismiss(modal);
  return refresh(true, true);
}
async function forgetLocation() {
  request++;
  loading = false;
  locationIssue = "";
  await save((x) => {
    delete x.prefs.loc;
    delete x.cache;
    x.prefs.manual = true;
  });
}
function locationSheet(issue = "") {
  sheet(
    "Find a city",
    (issue
      ? '<p class="warn">' +
        esc(issue) +
        " Choose a city or enable location in browser settings.</p>"
      : "") +
      (!demo
        ? btn(icon("pin") + "Use my location", useLocation, "wide") +
          (s.prefs.loc ? btn("Clear location", forgetLocation, "wide") : "")
        : "") +
      input("City or postal code", "q", "", "text", "required"),
    async (o) => {
      const originalForm = modal.querySelector("form");
      let data = await json(
        "https://geocoding-api.open-meteo.com/v1/search?count=7&name=" +
          encodeURIComponent(o.q),
      );
      if (!modal.open || !originalForm.isConnected) return;
      if (!data.results?.length) throw Error("No match. Try a nearby city.");
      sheet(
        "Choose location",
        data.results
          .map((l) =>
            btn(
              esc([l.name, l.admin1, l.country].filter(Boolean).join(", ")),
              async () => {
                let loc = {
                  name: l.name,
                  latitude: l.latitude,
                  longitude: l.longitude,
                };

                request++;
                loading = false;
                locationIssue = "";
                await save((x) => {
                  x.prefs.loc = loc;
                  delete x.cache;
                });
                refresh(true);
              },
              "wide",
            ),
          )
          .join(""),
      );
    },
    "Search",
  );
}
const forms = [
    [1, "Casual"],
    [2, "Smart"],
    [3, "Formal"],
  ],
  yes = ["No", "Yes"];
function quickContext(choice) {
  if (choice === "gym") return {activity:"Exercise",form:1,code:0};
  return ["1","2","3"].includes(choice) ? {form:+choice,code:+choice} : {};
}
function adjust(which) {
  let c = which
    ? {
        activity: "Everyday",
        exposure: "Mixed",
        room: 21,
        start: 8,
        end: 18,
        walk: 0,
        form: 0,
        carry: "Yes",
        code: 0,
        ...s.contexts[which],
      }
    : context();
  const basics =
    sel("Occasion", "activity", c.activity, [
      "Everyday",
      "Office",
      "Exercise",
      "Dinner",
      "Travel",
      "Event",
    ]) + sel("Mostly", "exposure", c.exposure, ["Mixed", "Indoors", "Outside"]);
  if (!which)
    return sheet(
      "Day details",
      basics,
      (o) => {
        date = day();
        reset();
        return save((x) => {
          x.contexts[date] = { ...x.contexts[date], ...o, quickDress:"" };
        });
      },
      "Apply",
    );
  sheet(
    which,
    fields(
      basics,
      sel("Formality", "form", c.form, [[0, "By occasion"], ...forms]),
      sel("Minimum dress code", "code", c.code, [[0, "None"], ...forms]),
    ) +
      "<details><summary>Timing & restrictions</summary>" +
      fields(
        sel(
          "Leave at",
          "start",
          c.start,
          Array.from({ length: 24 }, (_, i) => [i, i + ":00"]),
        ),
        sel(
          "Return by",
          "end",
          c.end,
          Array.from({ length: 24 }, (_, i) => [i, i + ":00"]),
        ),
        sel("Walking", "walk", c.walk, [
          [0, "Light"],
          [1, "Moderate"],
          [2, "Active"],
        ]),
        sel("Can remove layers", "carry", c.carry, yes),
        input(
          "Indoor °" + s.prefs.unit,
          "room",
          f(c.room),
          "number",
          "required",
        ),
      ) +
      input(
        "Avoid names, colors or materials (comma separated)",
        "ban",
        c.ban,
      ) +
      "</details>",
    async (o) => {
      if (+o.start > +o.end) throw Error("Return must follow departure.");
      o.room = cel(o.room);
      reset();
      await save((x) => {
        x.contexts[which] = o;
      });
    },
    "Apply",
  );
}
function sampleCell(tile, rear) {
  const extra = tile >= 9,
    size = extra ? 4 : 3,
    index = extra ? tile - 9 : tile;

  const image = (extra ? "collection" : "closet") + (rear ? "-back.webp" : ".webp");
  return { image, size, index };
}
async function sampleBlob(tile, rear, asUrl = false) {
  const { image, size, index } = sampleCell(tile, rear);
  const img = new Image();
  img.src = image;
  await img.decode();
  const canvas = document.createElement("canvas");
  const width = img.width / size;
  canvas.width = canvas.height = Math.round(width);
  canvas.getContext("2d").drawImage(img, index % size * width,
    Math.floor(index / size) * width, width, width, 0, 0, canvas.width, canvas.height);
  if (asUrl) return canvas.toDataURL("image/jpeg", 0.91);
  return new Promise(resolve => canvas.toBlob(resolve));
}
function samplePicture(tile, rear = false) {
  const { image, size, index } = sampleCell(tile, rear);
  const pos = (n) => (100 * n) / (size - 1) + "%";
  return (
    '<div class="demo" style="background-image:url(' +
    image +
    ");background-size:" +
    size * 100 +
    "% " +
    size * 100 +
    "%;background-position:" +
    pos(index % size) +
    " " +
    pos(Math.floor(index / size)) +
    '"></div>'
  );
}
function pic(i) {
  return (
    '<div class="pic">' +
    (i.photo && i.cutout
      ? '<img alt="" src="' + esc(i.photo) + '">'
      : Number.isInteger(i.tile)
        ? samplePicture(i.tile)
        : icon("Wardrobe")) +
    "</div>"
  );
}
const art =
  '<svg class="art" viewBox="0 0 460 170" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><circle cx="375" cy="65" r="43" fill="#fff4cc"/><path fill="#e6b4ae" d="M70 170Q150 150 230 102T370 100T480 70V170"/><path fill="#ae94b8" d="M70 170Q130 95 255 124T470 74V170"/><path fill="#806793" d="M100 170Q230 135 320 146T470 104V170"/><path fill="#533e68" d="M210 170Q360 151 460 130V170"/><path fill="none" stroke="#6d5075" stroke-width="2" d="M280 49q7-2 11 5q3-8 11-9M305 65q5-2 8 4q3-6 8-7"/></svg>';
const sampleTemperature = (hour) =>
  15 + 4 * Math.cos(((hour - 15) * Math.PI) / 12);
const sampleRain = (hour) => (hour < 9 ? 10 : hour < 14 ? 5 : 0);
function getWeather(d = date) {
  if (!demo && Date.now() - s.cache?.at > 21600000) return null;
  if (!demo) return weather(s.cache?.h, d, context(d));
  const hours = Array.from({ length: 24 }, (_, hour) => hour);
  const temps = hours.map(sampleTemperature);
  return weather(
    {
      time: hours.map(
        (hour) => d + "T" + String(hour).padStart(2, "0") + ":00",
      ),
      temperature_2m: temps,
      apparent_temperature: temps.map((t) => t - 1),
      precipitation_probability: hours.map(sampleRain),
      wind_speed_10m: hours.map(() => 12),
      relative_humidity_2m: hours.map(() => 58),
    },
    d,
    context(d),
  );
}
function sky(w) {
  const stale = Date.now() - s.cache?.at > 3600000;
  const city = demo
    ? "Sample forecast"
    : s.prefs.loc?.name || (loading ? "Locating…" : "Choose city");
  let subtitle = w
    ? f(w.low) +
      "° – " +
      temp(w.high) +
      "  ·  " +
      (w.snow ? "Snow" : w.rain + "% precip.")
    : "";
  if (!w)
    subtitle = loading
      ? "Checking the forecast…"
      : locationIssue ||
        (s.prefs.loc
          ? "Forecast unavailable"
          : "Enable location for local weather");
  else if (locationIssue) subtitle += " · Last location";
  else if (!demo && stale) subtitle += " · Cached";
  return btn(
    art +
      '<span class="forecast"><b>' +
      esc(city) +
      "</b><span>" +
      esc(subtitle) +
      "</span></span>",
    () => weatherSheet(w),
    "sky",
    "Weather and location",
  );
}
function hourlyChart() {
  const h = s.cache?.h;
  const rows = demo
    ? Array.from({ length: 24 }, (_, hour) => ({
        hour,
        t: sampleTemperature(hour),
        p: sampleRain(hour),
      }))
    : (h?.time || []).flatMap((stamp, i) =>
        stamp.slice(0, 10) === date
          ? [
              {
                hour: +stamp.slice(11, 13),
                t: h.temperature_2m?.[i],
                p: h.precipitation_probability?.[i],
              },
            ]
          : [],
      );
  const temps = rows
    .map((r) => r.t)
    .filter(Number.isFinite)
    .map(f);
  if (!temps.length) return "";
  const low = Math.min(...temps) - 1,
    high = Math.max(...temps) + 1;
  const x = (i) => 34 + (238 * i) / Math.max(1, rows.length - 1);
  const y = (t) => 138 - (108 * (f(t) - low)) / (high - low);
  const time = (n) => (n % 12 || 12) + (n < 12 ? "am" : "pm");
  const label = (r) =>
    time(r.hour) +
    " · " +
    (Number.isFinite(r.t) ? temp(r.t) : "—") +
    " · " +
    (Number.isFinite(r.p) ? r.p + "% precip." : "—");
  let path = "",
    bars = "",
    ticks = "";
  rows.forEach(({ hour, t, p }, i) => {
    if (Number.isFinite(t))
      path +=
        (i && Number.isFinite(rows[i - 1].t) ? "L" : "M") + x(i) + " " + y(t);
    if (Number.isFinite(p))
      bars +=
        '<rect x="' +
        (x(i) - 3.5) +
        '" y="' +
        (138 - 1.08 * p) +
        '" width="7" height="' +
        1.08 * p +
        '" fill="var(--rain)" rx="2"/>';
    if (hour % 6 === 0 || i === rows.length - 1)
      ticks +=
        '<text x="' +
        x(i) +
        '" y="156" text-anchor="middle">' +
        time(hour) +
        "</text>";
  });
  return (
    '<section class="hourly"><div class="row"><b>Temperature</b><b>Precipitation chance</b></div><svg viewBox="0 0 316 164" aria-hidden="true">' +
    [0, 0.5, 1]
      .map(
        (a) =>
          '<g transform="translate(0 ' +
          (138 - a * 108) +
          ')"><path d="M28 0H278" stroke="var(--stroke)"/><text x="24" y="4" text-anchor="end">' +
          Math.round(low + (high - low) * a) +
          '°</text><text x="282" y="4">' +
          100 * a +
          "%</text></g>",
      )
      .join("") +
    bars +
    '<path d="' +
    path +
    '" fill="none" stroke="var(--active)" stroke-width="3" stroke-linejoin="round"/>' +
    ticks +
    '<path id="cursor" d="M0 18V138" stroke="currentColor" stroke-dasharray="3 3"/></svg><input aria-label="Hour of day" type="range" min="0" max="' +
    (rows.length - 1) +
    '" value="' +
    Math.max(
      0,
      rows.findIndex((r) => r.hour === new Date().getHours()),
    ) +
    '" data-labels="' +
    esc(JSON.stringify(rows.map(label))) +
    '"><output></output></section>'
  );
}
function bindHourly() {
  const slider = modal.querySelector(".hourly input");
  if (!slider) return;
  const labels = JSON.parse(slider.dataset.labels);
  const update = () => {
    const i = +slider.value;
    slider.nextElementSibling.textContent = labels[i];
    slider.setAttribute("aria-valuetext", labels[i]);
    $("#cursor").setAttribute(
      "transform",
      "translate(" + (34 + (238 * i) / Math.max(1, labels.length - 1)) + " 0)",
    );
  };
  slider.oninput = update;
  update();
}
function weatherSheet(w) {
  const loc = s.prefs.loc;
  sheet(
    demo ? "Sample forecast" : loc?.name || "Local weather",
    (w
      ? "<h3>Feels like " +
        f(w.cold) +
        "° – " +
        temp(w.hot) +
        "</h3><p>" +
        w.rain +
        "% precipitation · " +
        (w.humidity == null ? "" : w.humidity + "% humidity · ") +
        Math.round(w.wind * (s.prefs.unit === "F" ? 0.621 : 1)) +
        (s.prefs.unit === "F" ? " mph" : " km/h") +
        " wind</p>"
      : "") +
      (w ? hourlyChart() : "") +
      (demo
        ? "<p>Exit the demo for local weather.</p>"
        : (locationIssue
            ? '<p class="warn">' + esc(locationIssue) + "</p>"
            : "") +
          (s.cache
            ? "<p>Updated " + new Date(s.cache.at).toLocaleString() + "</p>"
            : "") +
          (loc?.auto
            ? btn(
                icon("reload") + "Refresh location",
                useLocation,
                "wide primary",
              )
            : btn(
                icon("pin") + "Use my location",
                useLocation,
                "wide primary",
              )) +
          (loc && !loc.auto
            ? btn(
                "Refresh forecast",
                () => {
                  dismiss(modal);
                  return refresh(true);
                },
                "wide",
              )
            : "") +
          btn(icon("pin") + "Choose city", () => locationSheet(), "wide")),
  );
  bindHourly();
}
let exact = null,
  change = null,
  historyStack = [],
  showAnother = false,
  inFlight = false;
function clearSession() {
  exact = null;
  change = null;
  historyStack = [];
  seen = [];
  regen = 0;
  showAnother = false;
}
function today() {
  const w = getWeather(),
    c = context(),
    d = new Date(date + "T12:00");
  let head =
    '<div class="row dayline"><h1>' +
    (date === day()
      ? "Today"
      : d.toLocaleDateString(undefined, { weekday: "long" })) +
    "</h1>" + (s.items.length ? dressControl(c) : "") +
    btn(
      d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
        " " +
        icon("Settings"),
      () => adjust(),
      "plain",
      "Adjust day",
    ) +
    "</div>" +
    sky(w);
  shown = null;
  if (!s.items.length)
    return (
      head +
      '<section class="panel empty"><div class="examples">' +
      [1, 4, 7].map((tile) => pic({ tile })).join("") +
      "</div><h2>Start with one outfit</h2><p>Add a top and bottom or a dress to get your first suggestion.</p>" +
      btn(icon("plus") + "Add clothes", () => edit(), "wide addPiece") +
      "</section>"
    );
  const chosen = s.logs.find((l) => l.date === date && l.kind === "Worn");
  if (chosen && !showAnother) {
    return (
      head +
      '<article class="look"><div class="row"><h2>' +
      "Wearing today" +
      "</h2>" + flipControl(chosen.ids) +
      btn(
        icon("undo") + "Undo",
        async () => {
          if (
            s.feedback.some((e) => e.log === chosen.id) &&
            !confirm("Undo this wear and its feedback?")
          )
            return;
          await save(
            (x) => {
              x.logs = x.logs.filter((l) => l.id !== chosen.id);
              x.feedback = x.feedback.filter((e) => e.log !== chosen.id);
            },
            "Wear undone",
            false,
          );
          reset();
          seen = [];
          render();
        },
        "plain",
      ) +
      "</div>" +
      flatlay(chosen.ids) +
      '<p class="caption">' +
      names(chosen.ids) +
      "</p></article>" +
      wearButtons(chosen)
    );
  }
  let looks = exact ? rank(s, { ...c, exact }, w, locks, skip, [], date) : [];
  if (!looks.length) {
    exact = null;
    looks = rank(s, { ...c, change }, w, locks, skip, seen, date);
  }
  shown = looks[0];
  let undo = historyStack.length
    ? btn(icon("undo"), undoSwipe, "plain undo", "Undo")
    : "";
  if (!shown)
    return (
      head +
      '<section class="panel empty"><h2>' +
      (change?.reason === "Cold" ? "No warmer match" :
        change?.reason === "Hot" ? "No cooler match" :
        seen.length ? "You’ve seen every match" : "No matching outfit") +
      "</h2><p>" +
      (seen.length
        ? "Your feedback is saved. Revisit earlier looks or add another piece."
        : "Check your dress code, available pieces and locks.") +
      "</p>" +
      undo +
      (!seen.length && !locks.length && !skip.length && !tune
        ? btn(icon("plus") + "Add clothes", () => edit(), "wide addPiece")
        : btn(
            "Review looks",
            () => {
              reset();
              render();
            },
            "wide",
          )) +
      btn(icon("Wardrobe") + "Open wardrobe", () => go("Wardrobe"), "wide") +
      "</section>"
    );
  return head + card(shown, c, w, undo);
}
function rearPicture(piece) {
  if (piece.backPhoto) return pic({photo: piece.backPhoto, cutout: true});
  return demo && sampleBack(piece)
    ? '<div class="pic">' + samplePicture(piece.tile, true) + '</div>'
    : "";
}
function flipControl(ids) {
  if (!ids.some((id) => item(id).backPhoto || (demo && sampleBack(item(id)))))
    return "";
  return btn(
    icon("flip"),
    () => {
      const control =
        document.querySelector("dialog[open] .flipView") ||
        document.querySelector(".look .flipView");
      setFace(control, !control.classList.contains("showingBack"), true);
    },
    "plain flipView",
    "Show outfit back",
  );
}
function setFace(control, back, animate = false) {
  if (!control) return;
  control.classList.toggle("showingBack", back);
  control.setAttribute(
    "aria-label",
    back ? "Show outfit front" : "Show outfit back",
  );
  const grid = control.closest(".look").querySelector(".flat");
  grid.querySelectorAll("button").forEach((button) => {
    const piece = item(button.dataset.piece);
    const rear = back && rearPicture(piece);
    button.innerHTML =
      rear || pic(piece) + (back ? '<span class="frontTag">Front</span>' : "");
    button.setAttribute(
      "aria-label",
      piece.name + (back ? (rear ? ", back" : ", front only") : ""),
    );
    if (
      animate &&
      motionOK() &&
      (piece.backPhoto || (demo && sampleBack(piece)))
    )
      button
        .querySelector(".pic")
        .animate(
          [
            { transform: "perspective(500px) rotateY(80deg)" },
            { transform: "none" },
          ],
          { duration: 220, easing: "ease-out" },
        );
  });
}
const shortDate = (d) =>
  new Date(d + "T12:00").toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(d.slice(0, 4) !== day().slice(0, 4) && { year: "numeric" }),
  });
const motionOK = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;
function pulse() {
  if (motionOK() && typeof navigator.vibrate === "function")
    navigator.vibrate(10);
}
function dressControl(c) {
  return (
    '<div class="dressChip">' +
    icon("Wardrobe") +
    sel("Dress code", "quickDress", c.quickDress || "", [
      ["", "Auto"],
      ...forms,
      ["gym", "Gym"],
    ]) +
    "</div>"
  );
}
function favorite(ids, stay = false) {
  const saved = s.logs.find(
    (l) => l.kind === "Saved" && key(l.ids) === key(ids),
  );
  return btn(
    icon("heart"),
    async () => {
      pulse();
      const rear = stay && !!$("#deck .showingBack");
      if (stay) exact = ids;
      if (saved) {
        await save(
          (x) => (x.logs = x.logs.filter((l) => l.id !== saved.id)),
          "Removed from favorites",
        );
      } else {
        await log(ids, "Saved");
        if (motionOK()) {
          const heart = [...document.querySelectorAll(".fav.loved")].find(
            (b) => b.dataset.look === key(ids),
          );
          heart?.animate(
            [
              { transform: "scale(.85)" },
              { transform: "scale(1.24)" },
              { transform: "none" },
            ],
            { duration: 320 },
          );
        }
      }
      if (stay && $("#deck")) {
        $("#deck").style.animation = "none";
        if (rear) setFace($("#deck .flipView"), true);
      }
    },
    "plain fav" + (saved ? " loved" : ""),
    saved ? "Unsave" : "Favorite",
  ).replace(
    "<button ",
    '<button data-look="' + esc(key(ids)) + '" aria-pressed="' + !!saved + '" ',
  );
}
// Keep each slot stable across swaps. Larger pieces take the diagonal.
function composition(ids, interactive = false) {
  const order = [
    "Top",
    "Dress",
    "Bottom",
    "Midlayer",
    "Coat",
    "Shoes",
    "Hat",
    "Scarf",
    "Gloves",
    "Belt",
    "Accessory",
  ];
  const sorted = [...ids].sort(
    (a, b) => order.indexOf(item(a).type) - order.indexOf(item(b).type),
  );
  const n = ids.length;
  const layout = [
    [],
    [[0, 0, 100, 100]],
    [
      [0, 0, 67, 65],
      [39, 39, 61, 61],
    ],
    [
      [0, 0, 62, 60],
      [46, 22, 54, 76],
      [2, 61, 43, 38],
    ],
    [
      [1, 0, 49, 48],
      [1, 47, 54, 52],
      [50, 4, 50, 57],
      [56, 60, 43, 38],
    ],
  ][n];
  const cols = Math.ceil(Math.sqrt(n)),
    rows = Math.ceil(n / cols);
  return (
    '<div class="arrangement ' +
    (interactive ? "flat" : "miniLook") +
    '">' +
    sorted
      .map((id, j) => {
        const i = item(id);
        const [x, y, w, h] = layout?.[j] || [
          ((j % cols) * 100) / cols,
          (Math.floor(j / cols) * 100) / rows,
          100 / cols,
          100 / rows,
        ];
        const pos =
          'style="left:' +
          x +
          "%;top:" +
          y +
          "%;width:" +
          w +
          "%;height:" +
          h +
          '%"';
        if (!interactive) {
          // Avoid serializing the same full photo into every wear in a long history.
          const image =
            i.photo && i.cutout
              ? '<div class="pic"><img loading="lazy" alt="" data-photo="' +
                esc(id) +
                '"></div>'
              : pic(i);
          return '<div class="slot" ' + pos + ">" + image + "</div>";
        }
        return btn(
          pic(i),
          () => piece(id, ids),
          locks.includes(id) ? "slot selected" : "slot",
          i.name,
        ).replace(
          "<button ",
          "<button " + pos + ' data-piece="' + esc(id) + '" ',
        );
      })
      .join("") +
    "</div>"
  );
}
function hydrateLooks(container) {
  const photos = new Map(s.items.map((i) => [i.id, i.photo]));
  container
    .querySelectorAll("img[data-photo]")
    .forEach((img) => (img.src = photos.get(img.dataset.photo)));
}
function flatlay(ids) {
  return composition(ids, true);
}

function itemView(i) {
  const back = rearPicture(i);
  const history = s.logs
    .filter((l) => l.kind === "Worn" && l.ids.includes(i.id))
    .sort((a, b) => b.date.localeCompare(a.date));
  const traits = garmentTraits(i);
  const tags = [
    i.type,
    i.color,
    i.material,
    traits.sport ? "Gym" : forms.find(([v]) => v === traits.form)?.[1],
    i.weatherMode === "any"
      ? "Any weather"
      : i.season != null
        ? ["Cold", "Cool", "Mild", "Warm", "Hot"][Math.round(i.season / 25)]
        : "",
    i.water === "Yes" && "Water resistant",
    i.wind === "Yes" && "Wind resistant",
  ].filter(Boolean);
  const combos = history
    .filter((l, j) => history.findIndex((a) => key(a.ids) === key(l.ids)) === j)
    .slice(0, 6);
  sheet(
    i.name,
    '<div class="portrait" tabindex="0" aria-label="Garment photos">' +
      pic(i) +
      back +
      "</div>" +
      (back
        ? '<div class="faces">' +
          ["Front", "Back"]
            .map((label, n) =>
              btn(
                label,
                () => {
                  const strip = $(".portrait");
                  strip.scrollTo({
                    left: n * strip.clientWidth,
                    behavior: motionOK() ? "smooth" : "auto",
                  });
                },
                "plain",
              ),
            )
            .join("") +
          "</div>"
        : "") +
      '<div class="attributes">' +
      tags.map((t) => "<span>" + esc(t) + "</span>").join("") +
      "</div>" +
      '<p class="lastWear">' +
      (history.length
        ? history.length +
          (history.length === 1 ? " wear" : " wears") +
          " · Last worn " +
          shortDate(history[0].date)
        : "Not worn yet") +
      "</p>" +
      btn(
        icon("Outfits") + "Build outfit",
        () => {
          reset();
          showAnother = true;
          locks = [i.id];
          go("Today");
        },
        "primary wide",
      ) +
      (combos.length
        ? '<h3>Worn together</h3><div class="rail">' +
          combos
            .map((l) =>
              btn(
                composition(l.ids) + shortDate(l.date),
                () => lookView(l),
                "combo",
                names(l.ids),
              ),
            )
            .join("") +
          "</div>"
        : ""),
  );
  hydrateLooks(modal);
  $("#sheetHeading").insertAdjacentHTML(
    "afterend",
    btn(icon("edit"), () => edit(i), "plain pencil", "Edit garment"),
  );
  if (back) {
    const strip = $(".portrait");
    strip.onscroll = () =>
      document
        .querySelectorAll(".faces button")
        .forEach((b, j) =>
          b.setAttribute(
            "aria-pressed",
            String(j === Math.round(strip.scrollLeft / strip.clientWidth)),
          ),
        );
    strip.onscroll();
  }
}
let garmentFilter = "",
  month = "",
  selectedDay = "",
  calendarOpen = false;
function lookView(l) {
  const worn = l.kind === "Worn";
  sheet(
    (worn ? "Worn " : "Saved ") + shortDate(l.date),
    '<div class="look previewLook"><div class="line">' +
      flipControl(l.ids) +
      favorite(l.ids) +
      "</div>" +
      flatlay(l.ids) +
      '</div><p class="lookNames">' +
      names(l.ids) +
      "</p>" +
      (worn ? wearButtons(l) : "") +
      btn(
        icon("Today") + "Recreate today",
        () => {
          if (!rank(s, { ...context(), exact: l.ids }, getWeather())[0]) {
            toast("Check today's dress code or edit the outfit.");
            return;
          }
          reset();
          exact = l.ids;
          showAnother = true;
          go("Today");
        },
        "primary wide",
      ) +
      btn(icon("copy") + "Build variation", () => builder(l.ids), "wide") +
      '<div class="recordActions">' +
      btn(icon("edit") + "Edit", () => builder(l.ids, l), "plain") +
      btn(
        icon("trash") + "Remove",
        () => {
          if (confirm("Remove this record and its feedback?"))
            return save((x) => {
              x.logs = x.logs.filter((a) => a.id !== l.id);
              x.feedback = x.feedback.filter((a) => a.log !== l.id);
            });
        },
        "plain danger",
      ) +
      "</div>",
  );
}
function wearCalendar(logs) {
  const [year, m] = month.split("-").map(Number);
  const first = new Date(year, m - 1, 1);
  const days = new Date(year, m, 0).getDate();
  function shift(step) {
    const next = new Date(year, m - 1 + step, 1);
    month =
      next.getFullYear() + "-" + String(next.getMonth() + 1).padStart(2, "0");
    selectedDay = "";
    render();
  }
  const dates = new Set(logs.map((l) => l.date));
  return (
    '<section class="month"><div class="row">' +
    btn(icon("prev"), () => shift(-1), "plain", "Previous month") +
    "<b>" +
    first.toLocaleDateString(undefined, { month: "long", year: "numeric" }) +
    "</b>" +
    (month < day().slice(0, 7)
      ? btn(icon("next"), () => shift(1), "plain", "Next month")
      : '<span style="width:42px"></span>') +
    '</div><div class="dates">' +
    [..."SMTWTFS"].map((d) => "<small>" + d + "</small>").join("") +
    "<span></span>".repeat(first.getDay()) +
    Array.from({ length: days }, (_, j) => {
      const d = month + "-" + String(j + 1).padStart(2, "0");
      return dates.has(d)
        ? btn(
            String(j + 1),
            () => {
              selectedDay = selectedDay === d ? "" : d;
              render();
            },
            selectedDay === d ? "on" : "marked",
            shortDate(d),
          )
        : "<span>" + (j + 1) + "</span>";
    }).join("") +
    "</div></section>"
  );
}
function outfits() {
  if (!item(garmentFilter)) garmentFilter = "";
  let logs = s.logs
    .filter(
      (l) =>
        l.kind === section && (!garmentFilter || l.ids.includes(garmentFilter)),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const worn = section === "Worn";
  const calendar = worn && calendarOpen;
  const bar =
    '<div class="row"><h1>Outfits</h1>' +
    btn(icon("plus"), () => builder(), "plain round", "Build") +
    '</div><div class="collectionBar"><div class="segments">' +
    ["Saved", "Worn"]
      .map((k) =>
        btn(
          k,
          () => {
            section = k;
            selectedDay = "";
            render();
          },
          k === section ? "on" : "",
        ).replace(
          "<button ",
          '<button aria-pressed="' + (k === section) + '" ',
        ),
      )
      .join("") +
    "</div>" +
    btn(
      icon("calendar"),
      () => {
        calendarOpen = !calendar;
        section = "Worn";
        selectedDay = "";
        month = day().slice(0, 7);
        render();
      },
      calendar ? "on" : "plain",
      "Wear calendar",
    ) +
    btn(
      icon("Settings"),
      () =>
        sheet(
          "Filter outfits",
          sel("Garment", "garment", garmentFilter, [
            ["", "All pieces"],
            ...s.items.map((i) => [i.id, i.name]),
          ]),
          (o) => {
            garmentFilter = o.garment;
            selectedDay = "";
            go("Outfits");
          },
          "Apply",
        ),
      garmentFilter ? "on" : "plain",
      "Filter outfits",
    ) +
    "</div>" +
    (garmentFilter
      ? btn(
          esc(item(garmentFilter).name) + icon("close"),
          () => {
            garmentFilter = "";
            render();
          },
          "tiny",
        )
      : "") +
    (calendar ? wearCalendar(logs) : "");
  if (calendar)
    logs = logs.filter((l) =>
      selectedDay ? l.date === selectedDay : l.date.startsWith(month),
    );
  return (
    bar +
    (logs.length
      ? '<div class="lookGrid">' +
        logs
          .map(
            (l) =>
              "<article>" +
              btn(
                composition(l.ids) + "<span>" + shortDate(l.date) + "</span>",
                () => lookView(l),
                "outfitTile",
                l.ids.map((id) => item(id).name).join(", ") +
                  ", " +
                  shortDate(l.date),
              ) +
              favorite(l.ids) +
              "</article>",
          )
          .join("") +
        "</div>"
      : '<div class="emptyCollection">' +
        icon(worn ? "calendar" : "heart") +
        "<p>" +
        (garmentFilter || calendar
          ? "No matching outfits."
          : worn
            ? "Mark an outfit worn to see it here."
            : "Heart an outfit to keep it here.") +
        "</p></div>")
  );
}
function card(r, c, w, undo) {
  const label =
    r.notice || (change?.reason === "Style" ? "New combination" : "");
  return (
    '<article class="look" id="deck" tabindex="0" aria-label="Recommended outfit. Left for too cold, right for too hot, up for a similar outfit, down for not my style.">' +
    '<div class="row"><h2>' +
    esc(label) +
    '</h2><div class="line">' +
    undo +
    flipControl(r.ids) +
    favorite(r.ids, true) +
    btn(icon("more"), () => options(r, c, w), "plain more", "Outfit options") +
    "</div></div>" +
    flatlay(r.ids) +
    '<span id="motion" aria-hidden="true"></span></article>' +
    '<div class="gestures">' +
    btn("← Too cold", () => swipe("Cold"), "plain") +
    btn("↑ Similar", () => swipe("Similar"), "plain") +
    btn("↓ Not my style", () => swipe("Style"), "plain") +
    btn("Too hot →", () => swipe("Hot"), "plain") +
    "</div>" +
    btn(
      icon("check") + "Wear this",
      async () => {
        pulse();
        await log(r.ids, "Worn", true, day());
        clearSession();
        render();
      },
      "primary wide wear",
    )
  );
}
function options(r, c, w) {
  sheet(
    "Outfit options",
    btn(icon("info") + "Why this outfit?", () => explain(r, c, w), "wide") +
      btn(
        "Show another",
        () => {
          exact = null;
          seen.push(r.k);
          regen++;
          change = null;
          go("Today");
        },
        "wide",
      ) +
      btn(icon("Today") + "Request a look", requestLook, "wide") +
      btn(icon("edit") + "Edit outfit", () => builder(r.ids), "wide") +
      btn(
        icon("message") + "Give detailed feedback",
        () => feedback(r.ids),
        "wide",
      ) +
      btn(
        icon("heart") + "Like this look",
        () => record(r.ids, "Like"),
        "wide",
      ) +
      (exact || locks.length || skip.length || seen.length || tune
        ? btn(
            "Clear adjustments",
            () => {
              reset();
              go("Today");
            },
            "wide",
          )
        : "") +
      "<p>Tap a piece to swap or lock it. Swipe left for a warmer look, right for a cooler one, or down for a different style. Swipe up for a similar outfit without changing your preferences.</p>",
  );
}
async function undoSwipe() {
  if (inFlight || !historyStack.length) return;
  const previous = historyStack.at(-1);
  if (previous.id) await save(
    (x) => {
      x.feedback = x.feedback.filter((e) => e.id !== previous.id);
    },
    "",
    false,
  );
  historyStack.pop();
  exact = previous.exact;
  locks = previous.locks;
  showAnother = previous.showAnother;
  seen = previous.seen;
  tune = previous.tune;
  change = previous.change;
  regen = previous.regen;
  render();
}
function motion(deck, reason, amount = 1) {
  const hint = deck.querySelector("#motion");
  const label =
    { Cold: "🥶 Too cold", Hot: "🥵 Too hot", Similar: "🔄 Similar outfit", Style: "🙅 Not my style" }[
      reason
    ] || "";
  if (hint.textContent !== label) hint.textContent = label;
  deck.dataset.swipe = reason || "";
  deck.style.setProperty("--power", String(Math.min(1, amount)));
}
async function swipe(reason) {
  if (!shown || inFlight || !$("#deck")) return;
  inFlight = true;
  const browsing = reason === "Similar";
  let r = shown,
    id = browsing ? null : uid(),
    deck = $("#deck"),
    old = {
      id,
      seen: [...seen],
      change,
      tune,
      regen,
      exact: r.ids,
      locks,
      showAnother,
    };
  let coreIds = r.ids.filter((id) =>
    ["Top", "Bottom", "Dress", "Midlayer", "Coat"].includes(item(id).type),
  );
  try {
    const next = { reason, ids: r.ids };
    let alternative;
    if (browsing) {
      next.anchor = change?.anchor || r.ids;
      alternative = rank(s, { ...context(), change: next }, getWeather(),
        locks, skip, [...seen, r.k], date)[0];
      if (!alternative) {
        deck.classList.remove("dragging");
        deck.style.transform = "";
        motion(deck, null);
        toast("No more similar outfits available");
        return;
      }
    }
    pulse();
    motion(deck, reason);
    let animation = deck.animate?.(
      [
        { transform: deck.style.transform || "none" },
        {
          transform:
            browsing ? "translateY(-65px)" : reason === "Style"
              ? "translateY(65px)"
              : "translateX(" + (reason === "Cold" ? "-" : "") + "90px)",
          opacity: 0,
        },
      ],
      {
        duration: matchMedia("(prefers-reduced-motion:reduce)").matches
          ? 0
          : 185,
        easing: "cubic-bezier(.32,0,.65,.5)",
        fill: "forwards",
      },
    );
    const persisted = browsing ? null : record(r.ids, reason, null, {
      id,
      swipe: true,
      coreIds,
      features: describe(coreIds.map(item)),
    });
    await Promise.all([persisted, animation?.finished.catch(() => {})]);
    historyStack.push(old);
    exact = alternative?.ids ?? null;
    seen.push(r.k);
    regen++;
    change = next;
    if (reason === "Cold" || reason === "Hot")
      tune = reason === "Cold" ? "Warmer" : "Cooler";
    if (tab === "Today") render();
  } catch (err) {
    deck.getAnimations().forEach((a) => a.cancel());
    deck.style.transform = "";
    motion(deck, null);
    toast(err.message);
  } finally {
    inFlight = false;
  }
}
function bindDeck(deck) {
  let start = null,
    moved = false;

  function delta(e) {
    const x = e.clientX - start.x,
      y = e.clientY - start.y;
    const turn = document.documentElement.dataset.turn;
    return turn === "left" ? [-y, x] : turn === "right" ? [y, -x] : [x, y];
  }
  function resetDrag() {
    start = null;
    deck.style.transform = "";
    deck.classList.remove("dragging");
    motion(deck, null);
  }
  deck.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || inFlight) return;
    moved = false;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  deck.onpointermove = (e) => {
    if (!start || e.pointerId !== start.id) return;
    let [x, y] = delta(e);
    if (!moved && Math.hypot(x, y) < 9) return;
    moved = true;
    deck.setPointerCapture(e.pointerId);
    deck.classList.add("dragging");
    let action = direction(x, y, 15);
    motion(deck, action, Math.hypot(x, y) / 65);
    deck.style.transform =
      "translate(" +
      x * 0.32 +
      "px," +
      y * 0.32 +
      "px) rotate(" +
      x * 0.022 +
      "deg)";
  };
  deck.onpointercancel = resetDrag;
  deck.onpointerup = (e) => {
    if (!start || start.id !== e.pointerId) return;
    let reason = direction(...delta(e), Math.min(60, deck.clientWidth * 0.16));
    if (reason) {
      moved = true;
      start = null;
      swipe(reason);
    } else resetDrag();
  };
  deck.addEventListener(
    "click",
    (e) => {
      if (moved && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    },
    true,
  );
  deck.onkeydown = (e) => {
    let reason = { ArrowLeft: "Cold", ArrowRight: "Hot", ArrowUp: "Similar", ArrowDown: "Style" }[
      e.key
    ];
    if (reason && !e.repeat) {
      e.preventDefault();
      swipe(reason);
    }
  };
}
function requestLook() {
  sheet(
    "Request a look",
    input(
      "Try “warmer with navy crewneck”",
      "text",
      brief,
      "text",
      "required",
    ) +
      "<small>Use a piece name, warmer, cooler, casual, formal, minimal or comfort. Start with “without” to exclude a piece.</small>",
    (o) => {
      let q = o.text.toLowerCase().trim(),
        i = ready()
          .filter((a) => q.includes(a.name.toLowerCase()))
          .sort((a, b) => b.name.length - a.name.length)[0],
        t = ["Warmer", "Cooler", "Casual", "Formal", "Minimal", "Comfort"].find(
          (a) => q.includes(a.toLowerCase()),
        );
      if ((!i && !t) || (/without|exclude/.test(q) && !i))
        throw Error(
          "Use an available piece name or one of the listed adjustments.",
        );
      reset();
      showAnother = true;
      brief = o.text;
      tune = t || "";
      if (i) (/without|exclude/.test(q) ? skip : locks).push(i.id);
      go("Today");
      toast(
        [tune, i ? (skip.length ? "Without " : "With ") + i.name : ""]
          .filter(Boolean)
          .join(" · "),
      );
    },
    "Find looks",
  );
}
function layerAdvice(plan, outer) {
  if (!plan?.length || !outer.length) return "";
  const changes = [];
  let off = [];
  for (const step of plan) {
    const remove = step.off.filter((id) => !off.includes(id));
    const putOn = off.filter((id) => !step.off.includes(id));
    const time = (step.hour % 12 || 12) + (step.hour < 12 ? "am" : "pm");
    if (remove.length)
      changes.push(
        time +
          " · " +
          (step === plan[0] ? "Pack " : "Take off ") +
          names(remove),
      );
    if (putOn.length) changes.push(time + " · Put on " + names(putOn));
    off = step.off;
  }
  return changes.length
    ? "<h3>Layers through the day</h3><p>" + changes.join("<br>") + "</p>"
    : "";
}
function explain(r, c, w) {
  let a = r.ids.map(item),
    m = learn(s.feedback, s.logs);
  let outer = a.filter((i) =>
    ["Midlayer", "Coat", "Scarf", "Gloves", "Hat"].includes(i.type),
  );
  sheet(
    "Why this look?",
    "<p>" +
      names(r.ids) +
      "</p><p>" +
      (w
        ? "Feels like " +
          temp(w.cold) +
          " to " +
          temp(w.hot) +
          " during your outing."
        : "Using mild conditions until a forecast is available.") +
      " " +
      esc(c.exposure) +
      " · " +
      esc(c.activity) +
      " · " +
      temp(c.room) +
      " inside.</p>" +
      layerAdvice(r.plan, outer) +
      "<p>" +
      esc(r.warnings.join(". ")) +
      "</p><p>" +
      esc(
        [
          ...new Set(a.flatMap((i) => [i.color, i.second]).filter(Boolean)),
        ].join(" · "),
      ) +
      "</p>" +
      personalSummary(m, c, w) +
      "<small>Warmth and layer timing are estimates.</small>",
  );
}
function piece(id, ids) {
  const i = item(id);
  const swaps = rank(
    s,
    { ...context(), exact: ids, swap: id },
    getWeather(),
    locks.filter((x) => x !== id),
    skip,
    [],
    date,
  );
  async function choose(r) {
    if (inFlight) return;
    inFlight = true;
    const event = uid(),
      old = {
        id: event,
        seen: [...seen],
        change,
        tune,
        regen,
        exact: ids,
        locks,
        showAnother,
      };
    try {
      await record([id, r.replacement], "Swap", null, {
        id: event,
        from: id,
        to: r.replacement,
        kept: ids.filter((x) => x !== id),
        before: describe([i]),
        features: describe([item(r.replacement)]),
      });
      historyStack.push(old);
      locks = locks.filter((x) => x !== id);
      exact = r.ids;
      showAnother = true;
      seen.push(key(ids));
      regen++;
      change = null;
      const rear = !!$(".look .showingBack");
      pulse();
      go("Today");
      const deck = $("#deck");
      if (deck) {
        deck.style.animation = "none";
        if (rear) setFace($("#deck .flipView"),true);
        const target = [...deck.querySelectorAll(".slot")].find(b=>b.dataset.piece===r.replacement);
        if (motionOK()) target?.querySelector(".pic").animate(
          [{opacity:0,transform:"translateY(10px) scale(.94)"},{opacity:1,transform:"none"}],
          {duration:260,easing:"ease-out"});
      }
    } finally {
      inFlight = false;
    }
  }
  sheet(
    i.name,
    (swaps.length
      ? '<h3>Swap piece</h3><div class="rail swaps">' +
        swaps
          .map((r, n) => {
            const next = item(r.replacement);
            return btn(
              pic(next) +
                esc(next.name) +
                (n === 0 ? "<br><small>Best match</small>" : ""),
              () => choose(r),
              "",
              "Swap for " + next.name,
            );
          })
          .join("") +
        "</div>"
      : '<div class="mini">' +
        pic(i) +
        "</div><p>No other matching " +
        esc(i.type.toLowerCase()) +
        " available.</p>") +
      btn(
        locks.includes(id) ? "Unlock" : "Lock piece",
        () => {
          locks = locks.includes(id)
            ? locks.filter((x) => x !== id)
            : [...locks, id];
          clearSession();
          showAnother = true;
          go("Today");
        },
        "wide",
      ) +
      btn(
        "Exclude for now",
        () => {
          locks = locks.filter((x) => x !== id);
          skip.push(id);
          clearSession();
          showAnother = true;
          go("Today");
        },
        "wide",
      ) +
      btn(icon("edit") + "Edit garment", () => edit(i), "wide"),
  );
}
async function deletePieces(ids) {
  const removing = new Set(ids);
  const count = removing.size;
  if (
    !confirm(
      "Delete " +
        count +
        (count === 1 ? " piece" : " pieces") +
        "? This removes them from outfits and history. Empty outfits and linked ratings will be removed.",
    )
  )
    return;
  await save(
    (x) => {
      x.items = x.items.filter((i) => !removing.has(i.id));
      x.feedback = x.feedback.filter(
        (e) => !e.ids.some((id) => removing.has(id)) && !removing.has(e.item),
      );
      for (const event of x.feedback)
        if (event.kept)
          event.kept = event.kept.filter((id) => !removing.has(id));
      for (const list of [x.logs, x.views]) {
        for (const entry of list) {
          if (!entry.ids.some((id) => removing.has(id))) continue;
          entry.ids = entry.ids.filter((id) => !removing.has(id));
          if (entry.features) entry.features = describe(entry.ids.map(item));
        }
      }
      x.logs = x.logs.filter((l) => l.ids.length);
      x.views = x.views.filter((v) => v.ids.length);
      reset();
      selected = [];
      selecting = false;
    },
    count === 1 ? "Piece deleted" : "Pieces deleted",
  );
}
const fabrics = [
  "Not sure",
  "Cashmere",
  "Cotton",
  "Denim",
  "Fleece",
  "Knit",
  "Leather",
  "Linen",
  "Mesh",
  "Nylon",
  "Polyester",
  "Rayon",
  "Silk",
  "Spandex",
  "Suede",
  "Twill",
  "Wool",
  "Wool blend",
  "Woven fabric",
];
const customChoice = "__custom__";
function garmentChoice(label, key, value, choices) {
  const custom = value && !choices.includes(value);
  return sel(label, key, custom ? customChoice : value || "", [
    ["", "—"],
    ...choices,
    [customChoice, "Custom…"],
  ]);
}
// Keep navigation separate from strokes. A second finger restores the
// provisional stroke without consuming an entry in the undo history.
function bindCutStage(editor, checkpoint, draw, paint, remember) {
  const stage = editor.querySelector(".cutStage");
  const canvas = stage.querySelector("canvas"), ring = stage.querySelector(".brushRing");
  const size = editor.querySelector("#size"), zoom = editor.querySelector("#zoom");
  const fingers = new Map();
  const comparison = stage.querySelector("img");
  let scale = 1, left = 0, top = 0, ratio = 1, stroke, gesture, fade;
  const center = () => ({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 });
  function point(e) {
    const r = stage.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    switch (document.documentElement.dataset.turn) {
      case "left": return { x: r.height - y, y: x };
      case "right": return { x: y, y: r.width - x };
      default: return { x, y };
    }
  }
  function place(value, from, to) {
    const target = comparison.hidden ? canvas : comparison;
    const fit = Math.min(stage.clientWidth / target.width, stage.clientHeight / target.height);
    scale = Math.min(5, Math.max(1, value));
    const next = fit * scale;
    function offset(origin, a, b, span, available) {
      return span <= available ? (available - span) / 2 :
        Math.min(0, Math.max(available - span, b - (a - origin) * next / ratio));
    }
    left = offset(left, from.x, to.x, target.width * next, stage.clientWidth);
    top = offset(top, from.y, to.y, target.height * next, stage.clientHeight);
    ratio = next;
    target.style.transform = `translate(${left}px, ${top}px) scale(${ratio})`;
    zoom.textContent = scale > 1 ? "1×" : "2×";
    ring.hidden = true;
  }
  const fit = () => place(1, center(), center());
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(stage);
  editor.addEventListener("close", () => {
    observer.disconnect();
    clearTimeout(fade);
  }, {once: true});
  zoom.onclick = () => place(scale > 1 ? 1 : 2, center(), center());
  function showRing(p, temporary = false) {
    clearTimeout(fade);
    ring.style.width = ring.style.height = size.value + "px";
    ring.style.left = p.x + "px";
    ring.style.top = p.y + "px";
    ring.hidden = false;
    if (temporary) fade = setTimeout(() => ring.hidden = true, 1000);
  }
  if (size) size.oninput = size.onpointerdown = () => showRing(center(), true);
  function pair() {
    const [a, b] = fingers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  }
  function brush(p) {
    const pos = { x: (p.x - left) / ratio, y: (p.y - top) / ratio };
    paint(pos, stroke.last, Number(size.value) / ratio);
    stroke.last = pos;
    showRing(p);
  }
  function cancelStroke() {
    if (stroke) {
      stroke.restore();
      stroke = null;
      draw();
    }
    ring.hidden = true;
  }
  stage.onpointerdown = e => {
    if (e.button !== 0) return;
    const p = point(e);
    stage.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, p);
    if (fingers.size >= 2) {
      cancelStroke();
      gesture = pair();
    } else if (e.target === canvas && e.isPrimary) {
      stroke = { restore: checkpoint() };
      brush(p);
    }
  };
  stage.onpointermove = e => {
    const p = point(e);
    if (!fingers.has(e.pointerId)) {
      if (!fingers.size && e.pointerType === "mouse" && e.target === canvas) showRing(p);
      else if (!fingers.size) ring.hidden = true;
      return;
    }
    fingers.set(e.pointerId, p);
    if (fingers.size >= 2) {
      const now = pair();
      place(scale * now.distance / gesture.distance, gesture, now);
      gesture = now;
    } else if (stroke) brush(p);
  };
  stage.onpointerleave = () => { if (!fingers.size) ring.hidden = true; };
  stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = e => {
    if (!fingers.delete(e.pointerId)) return;
    if (stroke && e.type === "pointerup") {
      remember(stroke.restore);
      stroke = null;
      editor.querySelector("small").textContent = "";
    } else cancelStroke();
    gesture = fingers.size >= 2 ? pair() : null;
    ring.hidden = true;
  };
  return fit;
}

function photoCard(back) {
  const side = back ? "Back" : "Front";
  const action = (id, symbol, label) =>
    `<button type="button" id="${id}" aria-label="${label}" title="${label}">${icon(symbol)}</button>`;
  return `<section class="photoCard" id="${back ? "rear" : "front"}">
    <span class="sideLabel">${side}</span>
    <button type="button" class="pieceImage" id="${back ? "rearPreview" : "preview"}" aria-label="View ${side.toLowerCase()} photo"></button>
    <div class="imageTools">
      ${action(back ? "editRear" : "refine","edit","Edit "+side.toLowerCase()+" photo")}
      ${action(back ? "expandRear" : "expandFront","expand","Expand "+side.toLowerCase()+" photo")}
    </div>
    <div class="photoSource">
      ${action(back ? "takeBack" : "takeFront","camera","Take "+side.toLowerCase()+" photo")}
      ${action(back ? "pickBack" : "pickFront","photos","Choose "+side.toLowerCase()+" photo")}
      ${back ? action("removeRear","trash","Remove back photo") : action("cancelCut","undo","Discard new photo")}
    </div>
    <input hidden type="file" accept="image/*" capture="environment" id="${back ? "rearCamera" : "camera"}">
    <input hidden type="file" accept="image/*" id="${back ? "rearFile" : "photos"}">
    <small role="status" ${back ? "" : 'id="cutStatus"'}></small>
  </section>`;
}

function edit(i = { type: "" }, queue = []) {
  let files = queue,
    backPhoto = i.backPhoto, backBusy = false,
    src = i.photo,
    version = 0,
    processing = false,
    failed = false;
  sheet(
    i.id ? "Edit piece" : "Add clothes",
    '<div class="piecePhotos">' + photoCard(false) + photoCard(true) + '</div>' +
      input("Name", "name", i.name, "text", 'maxlength="100"') +
      fields(sel("Category", "type", i.type, [["", "Choose"], ...types]),
        garmentChoice("Fabric", "material", i.material, fabrics)) +
      input(
        "Custom fabric",
        "customFabric",
        i.material || "",
        "text",
        'maxlength="60" placeholder="Enter fabric"',
      ) +
      fields(
        input(
          "Color",
          "color",
          i.color,
          "text",
          'placeholder="e.g. Navy blue"',
        ),
        sel("Dress code", "formOverride", i.formOverride || "", [
          ["", "Automatic"],
          ...forms,
          ["any", "Any"],
          ["gym", "Gym"],
        ]),
      ) +
      '<fieldset class="weatherChoice"><legend>Weather</legend><div>' +
      [
        ["any", "Any weather"],
        ["specific", "Temperature"],
      ]
        .map(
          ([value, title]) =>
            '<label><input type="radio" required name="weatherMode" value="' +
            value +
            '" ' +
            (i.weatherMode === value ? "checked" : "") +
            "><span>" +
            title +
            "</span></label>",
        )
        .join("") +
      '</div><div id="seasonScale" hidden><div class="row"><span>Cold</span><output></output><span>Hot</span></div><input aria-label="Preferred weather" type="range" name="season" min="0" max="100" step="1" value="' +
      (i.season ?? 50) +
      '"></div></fieldset>' +
      '<div class="resistance">' +
      [
        ["water", "Water resistant"],
        ["wind", "Wind resistant"],
      ]
        .map(
          ([k, label]) =>
            '<label>' + icon(k) + '<input type="checkbox" name="' +
            k +
            '" value="Yes" ' +
            (i[k] === "Yes" ? "checked" : "") +
            ">" +
            label +
            "</label>",
        )
        .join("") +
      "</div>" +
      (i.id ? "" : '<div id="similar" role="status" hidden></div>') +
      (i.id
        ? btn(
            icon("Outfits") + " Build outfit",
            () => {
              reset();
              showAnother = true;
              locks = [i.id];
              go("Today");
            },
            "buildPiece",
          ) +
          btn(
            icon("trash"),
            () => deletePieces([i.id]),
            "deletePiece danger", "Delete piece",
          )
        : ""),
    async (o) => {
      if (processing || failed || backBusy)
        throw Error("Wait for a valid cutout or discard this photo.");
      if (backPhoto && !src && !Number.isInteger(i.tile))
        throw Error("Add a front photo to pair with the back photo, or remove the back photo.");
      if (!o.type) throw Error("Choose a garment category.");
      o.color = o.color.trim();
      if (o.material === customChoice) o.material = o.customFabric;
      delete o.customFabric;
      o.material = o.material.trim();
      o.name = o.name.trim() || [o.color, o.type].filter(Boolean).join(" ");
      const specific = o.weatherMode === "specific";
      // Editing only warns about a repeated name or photo.
      const match = similarItems(
        { ...o, id: i.id, photo: src, ...(i.id && { color: "" }) },
        s.items,
      )[0];
      if (
        match &&
        !confirm(
          "Possible duplicate of “" + match.name + "”. Save anyway?",
        )
      )
        return;
      delete o.trim;
      delete o.mode;
      delete o.size;
      let next = {
        ...i,
        ...o,
        id: i.id || uid(),
        photo: src,
        beforeFront: prior[0],
        beforeBack: prior[1],
        backPhoto,
        cutout: src !== i.photo ? true : i.cutout,
        water: o.water || "No",
        wind: o.wind || "No",
        status: "Ready",
        form: i.form || "1",
        season: specific ? Number(o.season) : null,
        heat: garmentHeat(o.type, specific ? o.season : null),
        min: "",
        max: "",
      };
      reset();
      await save((x) => {
        if (i.id) x.items[x.items.findIndex((a) => a.id === i.id)] = next;
        else x.items.push(next);
      }, "Piece saved");
      navigator.storage?.persist?.().catch(() => {});
      if (files.length > 1) edit(undefined, files.slice(1));
    },
    "Save",
  );
  const form = modal.querySelector("form"),
    el = form.elements;
  form.classList.add("pieceForm");
  const footer = document.createElement("div");
  footer.className = "pieceFooter";
  footer.append(...form.querySelectorAll(".buildPiece, .deletePiece, button.primary"));
  form.append(footer);
  el.photos.multiple = !i.id;
  el.takeFront.onclick = () => el.camera.click();
  el.takeBack.onclick = () => el.rearCamera.click();
  el.pickFront.onclick = () => el.photos.click();
  el.pickBack.onclick = () => el.rearFile.click();
  const palette = {Black:"#232229",Charcoal:"#615f68",White:"#fff",Ivory:"#f2e6cf",Tan:"#c79e79",Brown:"#785042",Navy:"#263653",Blue:"#5985bd",Green:"#507260",Red:"#bb4143",Pink:"#eab5c6",Purple:"#9063ad"};
  el.color.closest(".fields").insertAdjacentHTML("afterend", '<div class="palette">' +
    Object.entries(palette).map(([name,color])=>'<button type="button" style="--sample:'+color+'" aria-label="'+name+'"></button>').join("")+'</div>');
  const samples = form.querySelectorAll(".palette button");
  function syncPalette() {
    samples.forEach(b=>b.setAttribute("aria-pressed",String(b.ariaLabel.toLowerCase()===el.color.value.trim().toLowerCase())));
  }
  samples.forEach(b=>b.onclick=()=>{
    el.color.value=b.ariaLabel;
    el.color.dispatchEvent(new Event("input",{bubbles:true}));
  });
  syncPalette();
  const scale = $("#seasonScale");
  function showScale() {
    scale.hidden = el.weatherMode.value !== "specific";
    const text = ["Cold", "Cool", "Mild", "Warm", "Hot"][
      Math.round(+el.season.value / 25)
    ];
    scale.querySelector("output").textContent = text;
    el.season.setAttribute("aria-valuetext", text);
  }
  form
    .querySelectorAll('[name="weatherMode"]')
    .forEach((r) => (r.onchange = showScale));
  el.season.oninput = showScale;
  showScale();
  const preview = form.querySelector("#preview"),
    status = form.querySelector("#cutStatus"),
    refine = form.querySelector("#refine"),
    submit = form.querySelector(".pieceFooter .primary"),
    cancel = form.querySelector("#cancelCut");
  preview.innerHTML = pic(i);
  cancel.hidden = true;
  let frontCut, rearCut;
  const rear = form.querySelector("#rear");
  const prior = [i.beforeFront, i.beforeBack];
  const restoreCut = [null, null];
  async function enlarge(back) {
    if (processing || backBusy) return;
    let cut = back ? rearCut : frontCut;
    const photo = back ? backPhoto : src;
    if (!cut && !photo && !(demo && Number.isInteger(i.tile))) return;
    const editor = document.createElement("dialog");
    editor.className = "cutEditor";
    editor.setAttribute("aria-label", back ? "Edit back photo" : "Edit front photo");
    editor.innerHTML = `
      <div class="row"><button class="plain" id="abort">Cancel</button>
      <strong>${back ? "Back" : "Front"} photo</strong><button class="primary" id="apply" disabled>Done</button></div>
      <div class="photoTools">
        <button id="polish" disabled>${icon("sparkle")} Touch up</button>
        <div id="compare" hidden role="group" aria-label="Compare touch-up">
          <button id="before">Original</button><button id="after">Touched up</button><button id="manual">Edit</button>
        </div>
      </div>
      <div class="cutStage"><img id="comparison" alt="" width="640" height="640" draggable="false" hidden><canvas id="brush" aria-label="Edit garment edges"></canvas><span class="brushRing" aria-hidden="true" hidden></span></div>
      <small role="status">Preparing photo…</small>
      <button id="removePolish" class="plain" hidden>${icon("undo")} Undo touch-up</button>
      <fieldset disabled>
        <div class="row"><select aria-label="Tool"><option>Erase</option><option>Restore</option></select>
        <button id="zoom">2×</button><button id="undoCut" aria-label="Undo crop edit" disabled>${icon("undo")}</button><button id="resetCut">Reset</button></div>
        <label>Brush size<input id="size" type="range" min="3" max="55" value="18"></label>
        <label>Edge trim<input id="trim" type="range" min="12" max="88" value="50"></label>
      </fieldset>`;
    document.body.append(editor);
    const find = selector => editor.querySelector(selector);
    const canvas = find("canvas"), mode = find("select"),
      trim = find("#trim"), note = find("small"), apply = find("#apply");
    const side = Number(back);
    const polish = find("#polish"), compare = find("#compare"), image = find("#comparison");
    const remove = find("#removePolish");
    let rollback, revertEffect, original = prior[side], changed = false;
    editor.onclose = () => {
      revertEffect?.();
      rollback?.();
      editor.remove();
    };
    find("#abort").onclick = () => editor.close();
    editor.showModal();
    try {
      // Comparing saved photos needs no model inference. Prepare a mask
      // only when opening the brush tools.
      let draw, paint;
      async function prepareBrush() {
        if (!cut) {
          const file = photo ? await (await fetch(photo)).blob() : await sampleBlob(i.tile, back);
          cut = await isolate(file);
        }
        if (!editor.open) return;
        rollback = cut.checkpoint();
        trim.value = edge = cut.edge ?? 50;
        ({draw, paint} = cut.refine(canvas, mode));
      }
      const undo = find("#undoCut"), edits = [];
      let edge = trim.value, trimming = false;
      function remember(restore = cut.checkpoint()) {
        changed = true;
        afterSrc = null;
        if (edits.length === 15) edits.shift();
        edits.push({ edge, restore });
        undo.disabled = false;
      }
      if (!original) await prepareBrush();
      if (!editor.open) return;
      canvas.hidden = !!original;
      image.hidden = !original;
      const fit = bindCutStage(editor, () => cut.checkpoint(), () => draw(),
        (...args) => paint(...args), remember);
      let beforeSrc, afterSrc, beforeEdits;
      function showView(view) {
        const edit = view === "manual";
        const switching = image.hidden !== edit;
        if (!edit) {
          if (view === "after" && !afterSrc) {
            try {
              afterSrc = cut.render().src;
            } catch (err) {
              note.textContent = err.message;
              return;
            }
          }
          image.src = view === "before" ? beforeSrc : afterSrc;
          image.alt = view === "before" ? "Original photo" : "Touched-up photo";
        }
        canvas.hidden = !edit;
        image.hidden = edit;
        find("fieldset").hidden = !edit;
        polish.hidden = !!original;
        compare.hidden = remove.hidden = !original;
        for (const button of compare.children)
          button.setAttribute("aria-pressed", String(button.id === view));
        note.textContent = edit ? "Pinch to zoom · Drag with two fingers to move" :
          "Switch views to compare · Done keeps the touch-up";
        if (switching) fit();
      }
      for (const button of compare.children) {
        button.onclick = async () => {
          if (button.id === "manual" && !draw) {
            compare.inert = true;
            note.textContent = "Preparing brush tools…";
            try {
              await prepareBrush();
              if (!editor.open) return;
            } catch (err) {
              note.textContent = err.message;
              return;
            } finally {
              compare.inert = false;
            }
          }
          showView(button.id);
        };
      }
      polish.onclick = () => {
        try {
          const before = changed ? cut.render().src : photo;
          beforeEdits = { edits: edits.slice(), changed };
          revertEffect = cut.touchUp();
          afterSrc = cut.render().src;
          original = { photo: before, edge: +trim.value };
          beforeSrc = before || sampleOriginal;
          draw();
          showView("after");
        } catch (err) {
          revertEffect?.();
          revertEffect = null;
          note.textContent = err.message;
        }
      };
      remove.onclick = () => {
        if (revertEffect) {
          revertEffect();
          revertEffect = null;
          trim.value = edge = original.edge;
          original = null;
          edits.splice(0, edits.length, ...beforeEdits.edits);
          changed = beforeEdits.changed;
          afterSrc = null;
          undo.disabled = !edits.length;
          draw();
          showView("manual");
          note.textContent = "Touch-up undone";
          return;
        }
        // A saved original is already cropped. Restore its exact bytes.
        rollback?.();
        rollback = null;
        restoreCut[side]?.();
        const restored = restoreCut[side] ? cut : null;
        if (restored) restored.edge = original.edge;
        prior[side] = restoreCut[side] = undefined;
        if (back) {
          rearCut = restored;
          backPhoto = original.photo;
          showRear("Original restored");
        } else {
          frontCut = restored;
          src = original.photo;
          preview.innerHTML = pic({...i, photo: src, cutout: true});
          state("Original restored");
        }
        editor.close();
      };
      const sampleOriginal = demo && Number.isInteger(i.tile) && !(original ? original.photo : photo)
        ? await sampleBlob(i.tile, back, true) : null;
      if (!editor.open) return;
      polish.disabled = false;
      if (original) {
        beforeSrc = original.photo || sampleOriginal;
        afterSrc = photo;
        showView("after");
      }
      undo.onclick = () => {
        const previous = edits.pop();
        if (!previous) return;
        afterSrc = null;
        previous.restore();
        trim.value = edge = previous.edge;
        trimming = false;
        undo.disabled = !edits.length;
        note.textContent = "Edit undone";
        draw();
      };
      mode.onchange = () => {
        note.textContent = mode.value === "Restore" ? "Brush over faded areas to bring them back." : "";
        draw();
      };
      function adjustEdge() {
        edge = trim.value;
        cut.adjust(+edge);
        note.textContent = "Trimming resets brush edits. Undo to restore.";
        draw();
      }
      trim.oninput = () => {
        if (!trimming) remember();
        trimming = true;
        adjustEdge();
      };
      trim.onchange = trim.onblur = () => { trimming = false; };
      find("#resetCut").onclick = () => {
        remember();
        trim.value = 50;
        adjustEdge();
      };
      if (!original) showView("manual");
      apply.disabled = find("fieldset").disabled = false;
      apply.onclick = async () => {
        try {
          if (!changed && !revertEffect) {
            editor.close();
            return;
          }
          const result = afterSrc ? { src: afterSrc } : cut.render();
          cut.edge = +trim.value;
          if (back) {
            rearCut = cut;
            backPhoto = result.src;
            showRear();
          } else {
            if (!src && demo && sampleBack({...i, backPhoto})) {
              // Retain the matching sample rear when refining its original front.
              const paired = await sampleBlob(i.tile, true, true);
              if (!editor.open) return;
              backPhoto = paired;
            }
            frontCut = cut;
            src = result.src;
            preview.innerHTML = pic({photo: src, cutout: true});
            state("");
          }
          prior[side] = original;
          if (revertEffect) restoreCut[side] = revertEffect;
          revertEffect = null;
          rollback = null;
          editor.close();
        } catch (err) {
          note.textContent = err.message;
        }
      };
    } catch (err) {
      note.textContent = err.message;
    }
  }
  async function viewPhoto(back) {
    if (processing || backBusy) return;
    const photo = (back ? backPhoto : src) || await sampleBlob(i.tile, back, true);
    if (!form.isConnected) return;
    const dialog = document.createElement("dialog");
    dialog.className = "cutEditor photoViewer";
    dialog.innerHTML = `<div class="row"><strong>${back ? "Back" : "Front"}</strong>
      <button aria-label="Close photo">${icon("close")}</button></div>
      <div class="cutStage"><img id="comparison" alt="${esc(i.name || "Garment")}" width="640" height="640" draggable="false"><canvas hidden></canvas><span class="brushRing" hidden></span></div>
      <div class="row"><button id="zoom">2×</button><button class="primary">${icon("edit")} Edit</button></div>`;
    document.body.append(dialog);
    dialog.querySelector("img").src = photo;
    dialog.onclose = () => dialog.remove();
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.querySelector(".primary").onclick = () => {
      dialog.close();
      enlarge(back);
    };
    dialog.showModal();
    bindCutStage(dialog);
  }
  refine.onclick = () => enlarge(false);
  el.editRear.onclick = () => enlarge(true);
  el.expandFront.onclick = preview.onclick = () => viewPhoto(false);
  el.expandRear.onclick = el.rearPreview.onclick = () => viewPhoto(true);
  function showRear(message = "") {
    const preview = rearPicture({ ...i, photo: src, backPhoto });
    rear.classList.toggle("processing",backBusy);
    form.querySelector("#front").classList.toggle("processing",processing);
    if (backBusy) message = "Processing…";
    rear.querySelector("#rearPreview").innerHTML = preview;
    rear.querySelector("small").textContent = message;
    el.rearPreview.hidden = !preview;
    el.editRear.hidden = !preview && !rearCut;
    el.removeRear.hidden = !preview && !rearCut;
    refine.hidden = !frontCut && !src && !(demo && Number.isInteger(i.tile));
    el.expandFront.hidden = refine.hidden || failed || (!src && !Number.isInteger(i.tile));
    el.expandRear.hidden = !preview;
    el.preview.hidden = el.expandFront.hidden || processing || failed;
    form.querySelector("#front").classList.toggle("emptyFace", el.preview.hidden);
    rear.classList.toggle("emptyFace", !preview);
    form.querySelector("#front").querySelector(".imageTools").hidden = refine.hidden || processing;
    rear.querySelector(".imageTools").hidden = !preview;
    el.preview.disabled = processing || refine.hidden;
    rear.querySelectorAll("button").forEach(b => b.disabled = backBusy);
    submit.disabled = processing || failed || backBusy;
  }
  el.removeRear.onclick = () => {
    prior[1] = restoreCut[1] = undefined;
    rearCut = null;
    backPhoto = null;
    showRear();
  };
  el.rearCamera.onchange = el.rearFile.onchange = async e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    backBusy = true;
    showRear();
    let message = "";
    try {
      const cut = await isolate(file);
      const result = cut.render();
      prior[1] = restoreCut[1] = undefined;
      rearCut = cut;
      backPhoto = result.src;
    } catch {
      message = "Couldn’t isolate the back. Try a photo against a contrasting background.";
    } finally {
      backBusy = false;
      showRear(message);
    }
  };
  showRear();
  const category = el.namedItem("type");
  for (const [key, customKey] of [
    ["material", "customFabric"],
  ]) {
    const choice = el.namedItem(key),
      entry = el.namedItem(customKey);
    if (choice.value !== customChoice) entry.value = "";
    function syncCustom() {
      const active = choice.value === customChoice;
      entry.closest("label").hidden = !active;
      entry.disabled = !active;
      entry.required = active;
      entry.pattern = ".*\\S.*";
    }
    choice.addEventListener("change", syncCustom);
    syncCustom();
  }
  const fieldsToFill = [
    "name",
    "color",
    "type",
    "material",
    "formOverride",
    "weatherMode",
    "season",
  ];
  const initial = Object.fromEntries(
    fieldsToFill.map((k) => [k, el.namedItem(k).value]),
  );
  // Existing values and direct user edits take priority over every photo pass.
  const touched = new Set(
    i.id
      ? fieldsToFill.filter((k) =>
          k === "season" ? i.weatherMode : initial[k],
        )
      : [],
  );
  for (const event of ["input", "change"])
    form.addEventListener(event, (e) => touched.add(e.target.name), true);
  let suggestion = null;
  function applyHints() {
    const values = suggestion
      ? photoDefaults(
          suggestion.guess,
          touched.has("color") ? el.color.value : suggestion.color,
          touched.has("type") ? category.value : suggestion.guess.type,
        )
      : initial;
    for (const key of fieldsToFill) {
      if (touched.has(key)) continue;
      if (key === "weatherMode" && !values[key]) {
        form
          .querySelectorAll('[name="weatherMode"]')
          .forEach((r) => (r.checked = false));
      } else el.namedItem(key).value = values[key];
    }
    syncPalette();
    showScale();
    showSimilar();
  }
  function showSimilar() {
    const box = form.querySelector("#similar");
    if (!box) return;
    const type = category.value,
      color = el.color.value.trim(),
      material = el.material.value;
    const matches = similarItems(
      {
        type,
        color,
        material: material === customChoice ? el.customFabric.value : material,
        name: el.name.value,
        photo: src,
      },
      s.items,
    );
    box.hidden = !matches.length;
    box.innerHTML = matches.length
      ? "<p>You may already own this</p><ul>" +
        matches
          .slice(0, 3)
          .map((a) => "<li>" + pic(a) + "<span>" + esc(a.name) + "</span></li>")
          .join("") +
        "</ul>" +
        (matches.length > 3
          ? "<small>And " + (matches.length - 3) + " more</small>"
          : "")
      : "";
  }
  form.addEventListener("input", showSimilar);
  form.addEventListener("change", showSimilar);
  showSimilar();
  function state(text, loading = false, error = false) {
    processing = loading;
    failed = error;
    status.textContent = text;
    status.className = error ? "warn" : "";
    showRear(rear.querySelector("small").textContent);
  }
  cancel.onclick = () => {
    version++;
    files = [];
    prior[0] = i.beforeFront;
    restoreCut[0] = null;
    frontCut = null;
    src = i.photo;
    suggestion = null;
    applyHints();
    preview.innerHTML = pic(i);
    cancel.hidden = true;
    el.photos.value = el.camera.value = "";
    state("");
  };
  async function start(batch) {
    if (!batch.length) return;
    prior[0] = restoreCut[0] = undefined;
    files = batch;
    const id = ++version;
    refine.hidden = true;
    frontCut = null;
    cancel.hidden = false;
    preview.innerHTML =
      '<div class="pic pending">' + icon("Wardrobe") + "</div>";
    state("Processing…", true);
    try {
      const cut = await isolate(files[0]);
      if (version !== id || !form.isConnected) return;
      function finish() {
        try {
          let result = cut.render();
          src = result.src;
          suggestion = {
            guess: result.guess ?? { type: "Top", confidence: 0 },
            color: result.color,
          };
          applyHints();
          preview.innerHTML = pic({ photo: src, cutout: true });
          state(
            (suggestion.guess.confidence < 0.5
              ? "Check category"
              : "") +
              (files.length > 1
                ? " " + (files.length - 1) + " remaining"
                : ""),
          );
        } catch (err) {
          preview.innerHTML = "";
          state(err.message, false, true);
        }
      }
      frontCut = cut;
      refine.hidden = false;
      finish();
    } catch (err) {
      if (version === id) {
        preview.innerHTML = "";
        state(err.message, false, true);
      }
    }
  }
  el.photos.onchange = el.camera.onchange = (e) => {
    let list = [...e.target.files];
    e.target.value = "";
    start(list);
  };
  category.onchange = el.color.oninput = () => {
    syncPalette();
    if (suggestion) applyHints();
  };
  if (!queue.length && i.photo && !i.cutout) {
    cancel.hidden = false;
    state("Preparing your previous photo…", true);
    fetch(i.photo)
      .then((r) => r.blob())
      .then((blob) => {
        if (!version && form.isConnected) start([blob]);
      })
      .catch(() => state("Choose a replacement photo.", false, true));
  } else start(queue);
}
function gallery() {
  return (
    '<div class="row"><h1>Wardrobe</h1>' +
    btn(icon("plus"), () => edit(), "plain round", "Add") +
    '</div><div class="searchBar"><input type="search" id="search" placeholder="Search your wardrobe" aria-label="Search" value="' +
    esc(search) +
    '">' +
    btn(
      icon("Settings"),
      () =>
        sheet(
          "Filters",
          sel("Category", "type", filter, ["All", ...types]),
          (o) => {
            filter = o.type;

            go("Wardrobe");
          },
          "Apply",
        ),
      filter !== "All" ? "on" : "",
      "Filter wardrobe",
    ) +
    '</div><div id="selectionBar" class="row"><div id="bulk"></div>' +
    btn(
      "Cancel",
      () => {
        selecting = false;
        selected = [];
        syncSelection();
      },
      "plain",
    ) +
    '</div><div class="grid" id="gallery"></div>'
  );
}
function syncSelection() {
  const bulk = $("#bulk");
  $("#selectionBar > button").hidden = !selecting;
  if (selecting) {
    if (!bulk.querySelector(".danger"))
      bulk.innerHTML = btn("Delete", () => deletePieces(selected), "danger");
    const action = bulk.querySelector("button");
    action.disabled = !selected.length;
    action.textContent = selected.length
      ? "Delete (" + selected.length + ")"
      : "Delete";
  } else {
    bulk.innerHTML =
      filter === "All"
        ? "<small>" +
          s.items.length +
          (s.items.length === 1 ? " piece" : " pieces") +
          "</small>"
        : btn(
            esc(filter) + " ×",
            () => {
              filter = "All";
              render();
            },
            "tiny on",
          );
  }
  for (const button of $("#gallery").children) {
    if (!button.dataset.piece) continue;
    if (selecting)
      button.setAttribute(
        "aria-pressed",
        String(selected.includes(button.dataset.piece)),
      );
    else button.removeAttribute("aria-pressed");
  }
}
function bindWardrobeHold() {
  const grid = $("#gallery");
  let hold, suppress;
  function cancel() {
    clearTimeout(hold?.timer);
    hold = null;
  }
  function start(button) {
    selecting = true;
    selected = [button.dataset.piece];
    syncSelection();
  }
  grid.onpointerdown = (e) => {
    cancel();
    suppress = null;
    const button = e.target.closest("button[data-piece]");
    if (!button || selecting || !e.isPrimary || e.button !== 0) return;
    button.setPointerCapture(e.pointerId);
    const top = main.scrollTop;
    hold = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        hold = null;
        if (
          !button.isConnected ||
          main.scrollTop !== top ||
          document.hidden ||
          modal.open ||
          prefs.open ||
          selecting
        )
          return;
        suppress = button;
        start(button);
      }, 450),
    };
  };
  grid.onpointermove = (e) => {
    if (
      hold?.id === e.pointerId &&
      Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10
    )
      cancel();
  };
  grid.onpointerup = grid.onpointercancel = grid.onlostpointercapture = cancel;
  grid.oncontextmenu = (e) => e.preventDefault();
  // Consume the release click so the first item stays checked.
  grid.addEventListener(
    "click",
    (e) => {
      if (suppress?.contains(e.target) && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
      suppress = null;
    },
    true,
  );
  grid.onkeydown = (e) => {
    if (e.shiftKey && e.key === " " && !selecting && e.target.dataset.piece) {
      e.preventDefault();
      start(e.target);
    }
  };
}
function tiles() {
  let list = s.items.filter(
    (i) =>
      (filter === "All" || i.type === filter) &&
      [i.name, i.sub, i.color, i.material]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  $("#gallery").innerHTML =
    list
      .map((i) =>
        btn(
          pic(i) +
            esc(i.name) +
            "<br><small>" +
            esc(i.type) +
            '</small><span class="picked">' +
            icon("check") +
            "</span>",
          () => {
            if (!selecting) return itemView(i);
            selected = toggle(selected, i.id);
            if (!selected.length) selecting = false;
            syncSelection();
          },
        ),
      )
      .join("") || "<p>No pieces here yet.</p>";
  list.forEach(
    (piece, n) => ($("#gallery").children[n].dataset.piece = piece.id),
  );
  syncSelection();
}
const toggle = (a, id) =>
  a.includes(id) ? a.filter((x) => x !== id) : [...a, id];
function log(ids, kind, suggested = false, d = date, prior) {
  if (kind === "Worn" && d > day()) throw Error("Choose today or earlier.");

  if (!ids.length) throw Error("Choose at least one piece.");
  if (
    kind === "Saved" &&
    s.logs.some(
      (l) => l.kind === kind && l.id !== prior?.id && key(l.ids) === key(ids),
    )
  )
    throw Error("Already saved. Change a piece or choose a different action.");
  if (
    kind === "Worn" &&
    s.logs.some(
      (l) =>
        l.kind === kind &&
        l.date === d &&
        key(l.ids) === key(ids) &&
        l.id !== prior?.id,
    )
  )
    throw Error("Already logged for this date.");
  if (d >= day() && ids.some((id) => item(id).status !== "Ready"))
    throw Error("A piece is unavailable. Update your wardrobe first.");
  return save(
    (x) => {
      let l = {
        id: prior?.id || uid(),
        kind,
        date: d,
        ids,
        activity: context(d).activity,
        hour: context(d).hour,
        start: context(d).start,
        features: describe(ids.map(item)),
        climate: climate(d, ids),
        suggested,
        regen: suggested ? regen : 0,
      };
      if (prior?.kind === "Worn" && kind === "Worn" && prior.date === d) {
        l.climate = prior.climate || l.climate;
        l.activity = prior.activity;
        l.hour = prior.hour;
        l.start = prior.start;
        if (key(ids) === key(prior.ids)) Object.assign(l, prior);
        else
          l.climate = {
            ...l.climate,
            actual: l.ids.reduce((n, id) => n + Number(item(id).heat), 0),
            base: climate(d, ids).base,
          };
      }
      if (prior) {
        x.logs = x.logs.filter((a) => a.id !== prior.id);
        if (prior.date !== d || key(prior.ids) !== key(ids) || kind !== "Worn")
          x.feedback = x.feedback.filter((e) => e.log !== prior.id);
      }
      if (kind === "Worn" && d === day()) reset();
      x.logs.unshift(l);
    },
    kind === "Worn" ? "" : "Saved to favorites",
  );
}
function builder(ids = [], prior) {
  sheet(
    prior ? "Edit outfit" : "Build an outfit",
    sel("Action", "kind", prior?.kind || "", [
      ["", "Choose action"],
      "Saved",
      "Worn",
    ]) + '<p id="chosen"></p><div class="grid" id="picker"></div>',
    (o) => {
      if (!o.kind) throw Error("Choose an action.");
      const unchanged = prior && prior.kind === o.kind;
      return log(
        ids,
        o.kind,
        false,
        unchanged ? prior.date : day(),
        unchanged ? prior : undefined,
      );
    },
    "Save outfit",
  );
  const pieces = s.items.filter(
    (i) => i.status !== "Archived" || ids.includes(i.id),
  );
  const picker = $("#picker");
  picker.innerHTML = pieces
    .map((i) =>
      btn(
        pic(i) +
          esc(i.name) +
          '<span class="picked">' +
          icon("check") +
          "</span>",
        () => {
          ids = toggle(ids, i.id);
          sync();
        },
      ),
    )
    .join("");
  function sync() {
    $("#chosen").innerHTML = names(ids) || "Select pieces below.";
    Array.from(picker.children).forEach((b, j) =>
      b.setAttribute("aria-pressed", String(ids.includes(pieces[j].id))),
    );
  }
  sync();
}
function climate(d, ids) {
  const c = context(d),
    w = getWeather(d),
    m = learn(s.feedback, s.logs);
  let actual = 0,
    base = 0;
  for (let id of ids) {
    const i = item(id),
      h = Math.max(0, +i.heat + (m["heat " + id] || 0));
    actual += h;
    if (
      c.carry === "No" ||
      !["Coat", "Midlayer", "Hat", "Gloves", "Scarf"].includes(i.type)
    )
      base += h;
  }
  const outside = w ? (w.cold + w.hot) / 2 : null;
  return {
    Outside: outside,
    Indoors: +c.room,
    actual,
    base,
    walk: +c.walk,
    bias: +s.prefs.bias,
    zone: c.exposure === "Indoors" ? "Indoors" : "Outside",
  };
}
function wearButtons(l) {
  return (
    '<div class="wearFeedback" role="group" aria-label="Outfit feedback">' +
    [
      ["Cold", "Too cold", "cold"],
      ["Style", "Not my style", "dislike"],
      ["Hot", "Too hot", "sun"],
    ]
      .map(([reason, label, symbol]) => {
        const prior = s.feedback.find(
          (e) => e.log === l.id && e.reason === reason && !e.item,
        );
        return btn(
          icon(symbol) + label,
          () =>
            prior
              ? save((x) => {
                  x.feedback = x.feedback.filter((e) => e.id !== prior.id);
                }, "")
              : record(l.ids, reason, l),
          "plain",
          label,
        ).replace("<button ", '<button aria-pressed="' + Boolean(prior) + '" ');
      })
      .join("") +
    "</div>"
  );
}
function record(ids, reason, l, o = {}) {
  const clothes = ids.map(item),
    env = l?.climate || climate(l?.date || date, ids);
  const e = {
    id: uid(),
    ids,
    date: l?.date || date,
    worn: !!l,
    log: l?.id,
    activity: l?.activity || context().activity,
    hour: l ? l.hour : context().hour,
    start: l ? l.start : context().start,
    reason,
    features: o.item
      ? describe([item(o.item)])
      : l?.features || describe(clothes),
    layers: clothes.some((i) => ["Midlayer", "Coat"].includes(i.type)),
    ...o,
  };
  if (thermal(e)) {
    e.zone = e.zone || env.zone;
    e.temp = env[e.zone];
    if (Number.isFinite(e.temp)) {
      let target = Math.max(
        1,
        (25 - e.temp) / 3.3 + env.bias - (e.zone === "Outside" ? env.walk : 0),
      );
      let actual = e.zone === "Outside" ? env.actual : env.base;
      if (e.zone === "Outside" || env.base === env.actual)
        e.residual = actual - target;
    }
  } else delete e.zone;
  if (e.swipe || reason === "Swap")
    return save((x) => x.feedback.push(e), "", false);
  return save(
    (x) => {
      x.feedback = x.feedback.filter((a) => {
        let same = l
          ? a.log === l.id
          : !a.worn && a.date === date && key(a.ids) === key(ids);
        return (
          a.reason === "Swap" ||
          (a.item || null) !== (e.item || null) ||
          !same ||
          thermal(a) !== thermal(e) ||
          (thermal(e) && a.zone !== e.zone)
        );
      });
      x.feedback.push(e);
    },
    l ? "" : "Feedback saved · Undo in Insights",
  );
}
function feedback(ids) {
  sheet(
    "What missed?",
    sel("Where", "zone", climate(date, ids).zone, ["Outside", "Indoors"]) +
      sel("Reason", "reason", "", [
        ["", "Choose a reason"],
        ["Dislike", "Dislike combination"],
        ["Cold", "Too cold"],
        ["Hot", "Too warm"],
        ["Color", "Poor colors"],
        ["Pattern", "Pattern mismatch"],
        ["Style", "Wrong style"],
        ["Formality", "Wrong formality"],
        ["Comfort", "Uncomfortable"],
        ["Fit", "Poor fit"],
        ["Variety", "Too repetitive"],
        ["Layers", "Wrong layers"],
        ["Occasion", "Wrong occasion"],
        ["Like", "Like"],
      ]) +
      sel("Applies to", "item", "", [
        ["", "Whole outfit"],
        ...ids.map((id) => [id, item(id).name]),
      ]),
    (o) => {
      if (!o.reason) throw Error("Choose a reason.");
      return record(ids, o.reason, null, o);
    },
    "Save feedback",
  );
}
function personalSummary(m, c, w) {
  const notes = [];
  function note(symbol, title, text) {
    notes.push(
      '<div class="learning">' +
        icon(symbol) +
        "<div><b>" +
        esc(title) +
        "</b><p>" +
        esc(text) +
        "</p></div></div>",
    );
  }
  const ratings = s.feedback.filter(
    (e) => !e.item && ["Cold", "Hot"].includes(e.reason),
  );
  const outside = w ? (w.cold + w.hot) / 2 : null;
  for (const zone of ["Outside", "Indoors"]) {
    const delta = offset(
      m,
      zone,
      c.activity,
      zone === "Outside" ? outside : +c.room,
    );
    const count = ratings.filter(
      (e) => e.zone === zone && e.reason === (delta > 0 ? "Cold" : "Hot"),
    ).length;
    if (count >= 2 && Math.abs(delta) > 0.15)
      note(
        delta > 0 ? "cold" : "sun",
        zone === "Outside" ? "Outdoors" : "Indoors",
        "I’m choosing " +
          (delta > 0 ? "warmer" : "lighter") +
          " outfits after " +
          count +
          " “too " +
          (delta > 0 ? "cold" : "hot") +
          "” ratings.",
      );
  }
  const last = s.feedback.at(-1);
  if (
    !notes.length &&
    last &&
    !last.item &&
    ["Cold", "Hot"].includes(last.reason)
  )
    note(
      last.reason === "Cold" ? "cold" : "sun",
      "Temperature adjustment",
      "Your last rating nudges similar days toward " +
        (last.reason === "Cold" ? "warmer" : "lighter") +
        " outfits.",
    );
  if (
    last?.reason === "Style" &&
    !last.item &&
    (m["pair " + key(last.ids)] || 0) < 0
  )
    note(
      "dislike",
      "Style feedback",
      "I’m less likely to suggest " +
        last.ids.map((id) => item(id).name).join(" + ") +
        " together.",
    );
  const scores = Object.entries(m).sort((a, b) => b[1] - a[1]);
  const pair = scores.find(
    ([k, v]) =>
      k.startsWith("match ") &&
      v > 0.35 &&
      k
        .slice(6)
        .split("|")
        .every((id) => item(id)),
  );
  if (pair) {
    const [a, b] = pair[0].slice(6).split("|").map(item);
    note("Outfits", "A pairing I favor", a.name + " with " + b.name + ".");
  }
  const scope = styleContext(c);
  const prefix = scope + " · ";
  const trait = scores
    .filter(
      ([k, v]) =>
        k.startsWith(prefix) &&
        /^(Color|Material) /.test(k.slice(prefix.length)) &&
        Math.abs(v) > 0.3,
    )
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  if (trait) {
    const value = trait[0].slice(prefix.length).split(" ").slice(1).join(" ");
    note(
      "sparkle",
      scope + " picks",
      "I give " +
        value +
        " pieces " +
        (trait[1] > 0 ? "more" : "less") +
        " weight for this occasion.",
    );
  }
  const swap = [...s.feedback]
    .reverse()
    .find((e) => e.reason === "Swap" && item(e.to) && item(e.from));
  if (swap)
    note(
      "flip",
      "Last swap",
      "You chose " + item(swap.to).name + " over " + item(swap.from).name + ".",
    );
  if (!notes.length)
    note(
      "sparkle",
      "Still learning",
      s.feedback.length || s.logs.some((l) => l.kind === "Worn" && l.features)
        ? "I’m using your choices. I’ll show patterns as they repeat."
        : "Swipe, swap a piece or wear a look to personalize your suggestions.",
    );
  return (
    '<section class="panel lessons"><h2>What I’ve learned</h2>' +
    notes.join("") +
    "</section>"
  );
}
function rate(n, d) {
  return d ? Math.round((100 * n) / d) + "%" : "—";
}
function insights() {
  let worn = s.logs.filter((l) => l.kind === "Worn"),
    used = new Set(worn.flatMap((l) => l.ids)),
    events = s.feedback,
    comfort = events.filter(
      (e) => e.worn && ["Comfortable", "Cold", "Hot"].includes(e.reason),
    ),
    stats = [
      ["Wardrobe worn", rate(used.size, s.items.length)],
      ["Outfits worn", worn.length],
    ];
  let model = s.model.weights,
    readable = (k) =>
      k
        .split(/(\s|\|)/)
        .map((t) => item(t)?.name || t)
        .join(" ");
  let counts = {},
    gaps = {};
  for (let v of s.views)
    for (let a of v.gaps || []) gaps[a] = (gaps[a] || 0) + 1;
  let repeated = Object.entries(gaps)
    .filter(([, n]) => n >= 3)
    .map(([k, n]) => esc(k) + " · " + n + " days")
    .join("<br>");
  for (let e of comfort)
    if (e.reason !== "Comfortable") {
      let k = e.reason + " · " + e.zone + " · " + e.activity;
      counts[k] = (counts[k] || 0) + 1;
    }
  return (
    "<h1>Insights</h1>" +
    (demo
      ? "<small>Your demo preferences are saved separately on this device.</small>"
      : "") +
    personalSummary(model, context(day()), getWeather(day())) +
    "<details><summary>More insights</summary>" +
    '<div class="grid">' +
    stats
      .map(
        ([k, v]) =>
          '<div class="panel"><span class="stat">' +
          v +
          "</span>" +
          k +
          "</div>",
      )
      .join("") +
    "</div>" +
    (Object.keys(counts).length ? "<h3>Temperature feedback</h3>" : "") +
    Object.entries(counts)
      .map(([k, v]) => esc(k) + " · " + v + "<br>")
      .join("") +
    "<details><summary>Learned preferences · " +
    events.length +
    " signals</summary><p>Positive scores favor a choice or add warmth. Negative heat means a piece feels lighter. Style and thermal signals fade independently. Worn feedback carries more weight.</p>" +
    Object.entries(model)
      .map(([k, v]) => "<p>" + esc(readable(k)) + " · " + v.toFixed(2) + "</p>")
      .join("") +
    btn(
      "Reset learning",
      () => {
        if (
          confirm(
            "Reset ratings and learned preferences? Your wear history stays intact.",
          )
        )
          return save((x) => {
            reset();
            x.feedback = [];
            x.logs.forEach((l) => delete l.features);
          });
      },
      "wide",
    ) +
    "</details><details><summary>Feedback history</summary>" +
    [...events]
      .reverse()
      .map(
        (e) =>
          "<p>" +
          esc(
            [
              e.date,
              e.reason,
              e.zone,
              Number.isFinite(e.temp) ? temp(e.temp) : "",
              e.item ? item(e.item)?.name : "",
            ]
              .filter(Boolean)
              .join(" · "),
          ) +
          " · " +
          names(e.ids) +
          " " +
          btn(
            "Undo",
            () =>
              save((x) => {
                clearSession();
                x.feedback = x.feedback.filter((a) => a.id !== e.id);
              }),
            "tiny",
          ) +
          "</p>",
      )
      .join("") +
    "</details><details><summary>Recurring wardrobe gaps</summary><p>" +
    (repeated || "No repeated gaps across three forecast days yet.") +
    "</p></details><details><summary>Wears by piece</summary>" +
    s.items
      .map((i) => {
        let n = worn.filter((l) => l.ids.includes(i.id)).length;
        return "<p>" + esc(i.name) + " · " + n + " wears" + "</p>";
      })
      .join("") +
    "</details></details>"
  );
}
function backup() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ app: "Loominary", demo, data: s })], {
      type: "application/json",
    }),
  );
  a.download = "Loominary-" + (demo ? "demo-" : "") + day() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return save(
    (x) => (x.backup = Date.now()),
    "Export requested. Check your downloads.",
  );
}
async function restore(file) {
  let o = JSON.parse(await file.text());
  if (o.app !== "Loominary" || o.demo !== demo)
    throw Error("Backup does not match this profile.");
  let data = migrate(o.data);
  if (demo) sampleProfile(data);
  convertOldPlans(data);
  data.items.forEach((i) => (i.status = "Ready"));
  if (!demo && data.items.some((i) => i.tile != null))
    throw Error("Sample pieces cannot be restored here.");
  delete data.cache;
  if (
    confirm(
      "Replace current profile with " +
        data.items.length +
        (data.items.length === 1 ? " piece and " : " pieces and ") +
        data.logs.length +
        (data.logs.length === 1 ? " outfit?" : " outfits?") +
        " Export current data first if needed.",
    )
  ) {
    reset();
    request++;
    loading = false;
    locationIssue = "";
    lastFix = 0;
    await save((x) => {
      for (let k of Object.keys(x)) delete x[k];
      Object.assign(x, data);
    }, "Restored");
    refresh(true);
  }
}
const systemDark = matchMedia("(prefers-color-scheme: dark)");
function theme() {
  try {
    return localStorage.getItem("loominary.appearance") || "system";
  } catch {
    return "system";
  }
}
function applyTheme(mode = theme()) {
  const dark = mode === "dark" || (mode === "system" && systemDark.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("meta[name=theme-color]").content = dark ? "#18151e" : "#faf8f6";
  prefs
    .querySelectorAll("[data-mode]")
    .forEach((el) =>
      el.setAttribute("aria-pressed", String(el.dataset.mode === mode)),
    );
}
systemDark.addEventListener("change", () => applyTheme());
window.addEventListener("storage", (e) => {
  if (e.key === "loominary.appearance") applyTheme();
});
applyTheme();
function settings() {
  let p = s.prefs;
  return (
    '<div class="row"><h2 id="prefsHeading" autofocus tabindex="-1">Settings</h2>' +
    btn(icon("close"), () => dismiss(prefs), "plain", "Close settings") +
    "</div>" +
    '<div class="settings"><h3>Appearance</h3><div role="group" aria-label="Appearance" class="modes">' +
    [
      ["system", "System"],
      ["sun", "Light"],
      ["moon", "Dark"],
    ]
      .map(
        ([symbol, name]) =>
          '<button type="button" data-mode="' +
          name.toLowerCase() +
          '">' +
          icon(symbol) +
          name +
          "</button>",
      )
      .join("") +
    '</div><div class="panel"><h3>Daily defaults</h3>' +
    (!demo
      ? btn(
          esc(p.loc?.name || "Set weather location"),
          () => locationSheet(),
          "wide",
        )
      : "<p>Demo uses sample weather.</p>") +
    btn(
      "Preferences · °" + esc(p.unit),
      () =>
        sheet(
          "Preferences",
          sel("Temperature units", "unit", p.unit, ["F", "C"]) +
            sel("I tend to feel", "bias", p.bias, [
              [-1, "Warm"],
              [0, "Balanced"],
              [1, "Cold"],
            ]) +
            input(
              "Rotation window (days)",
              "rotation",
              p.rotation,
              "number",
              "min=0 max=60 required",
            ),
          (o) => save((x) => Object.assign(x.prefs, o)),
        ),
      "wide",
    ) +
    ["Weekday", "Weekend"]
      .map((d) => btn(d + " routine", () => adjust(d), "wide"))
      .join("") +
    btn(icon("Insights") + "Review learning", () => go("Insights"), "wide") +
    '</div><details><summary>Privacy & backups</summary><p>Photos, history and preferences live in this browser. Clearing site data, storage pressure or changing devices can remove them. Install before adding pieces. Backups include photos and location in plain text. Store them privately.</p><small id="quota"></small>' +
    btn(icon("download") + "Export full backup", backup, "wide primary") +
    '<label>Restore backup<input type="file" id="restore" accept=".json"></label></details>' +
    btn(
      demo ? "Exit demo" : "Explore sample wardrobe",
      () => load(!demo),
      "wide",
    ) +
    "</div>"
  );
}
function showPrefs() {
  let pos = prefs.open ? prefs.scrollTop : 0;
  let expanded = prefs.open && prefs.querySelector("details")?.open;
  if (prefs.contains($("#toast"))) document.body.append($("#toast"));
  prefs.innerHTML = settings();
  prefs.querySelector("details").open = !!expanded;
  prefs.querySelectorAll("[data-mode]").forEach(
    (b) =>
      (b.onclick = () => {
        try {
          localStorage.setItem("loominary.appearance", b.dataset.mode);
        } catch {
          alert("Appearance can’t be saved on this device.");
        }
        applyTheme(b.dataset.mode);
      }),
  );
  applyTheme();
  if (!prefs.open) prefs.showModal();
  $("#prefsHeading").focus({ preventScroll: true });
  prefs.scrollTop = pos;
  bindBackups();
}
// Avoid restoring pointer focus to the trigger underneath a closing sheet.
document.addEventListener(
  "pointerdown",
  () => document.documentElement.classList.add("pointerMode"),
  true,
);
document.addEventListener(
  "keydown",
  () => document.documentElement.classList.remove("pointerMode"),
  true,
);
function dismiss(dialog) {
  if (!dialog.open) return;
  dialog.close();
  if (document.documentElement.classList.contains("pointerMode")) {
    const active = document.activeElement;
    if (active?.matches("button,summary,input,select,textarea,[tabindex]"))
      active.blur();
  }
}
// Only dismiss the top dialog when the entire tap lands on its backdrop.
for (const dialog of [modal, prefs]) {
  let startY;
  dialog.addEventListener("pointerdown", e=>{
    if (!e.isPrimary || e.button!==0 || e.target.closest("button,input,select") ||
        !dialog.firstElementChild?.contains(e.target)) return;
    startY=e.clientY;
    dialog.classList.add("dragSheet");
    dialog.setPointerCapture(e.pointerId);
  });
  dialog.addEventListener("pointermove", e=>{
    if (startY!=null && e.isPrimary) dialog.style.translate="0 "+Math.max(0,e.clientY-startY)+"px";
  });
  function finishDrag(e) {
    if (startY==null || !e.isPrimary) return;
    const dy=e.clientY-startY;
    startY=undefined;
    dialog.classList.remove("dragSheet");
    dialog.style.translate="";
    if (dy>75 && e.type==="pointerup") dismiss(dialog);
    else if (dy>0 && motionOK()) dialog.animate([{translate:"0 "+dy+"px"},{translate:"none"}],{duration:140});
  }
  dialog.addEventListener("pointerup",finishDrag);
  dialog.addEventListener("pointercancel",finishDrag);
  let startedOutside = false;
  function outside(e) {
    if (e.target !== dialog) return false;
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  }
  dialog.addEventListener("pointerdown", (e) => {
    startedOutside = e.isPrimary && outside(e);
  });
  dialog.addEventListener("pointercancel", () => {
    startedOutside = false;
  });
  dialog.addEventListener("click", (e) => {
    if (startedOutside && outside(e)) dismiss(dialog);
    startedOutside = false;
  });
}
function render() {
  actions = [];
  $("header").innerHTML =
    "<strong>Loominary</strong>" +
    '<div class="line">' +
    (demo ? btn("Exit demo", () => load(false), "tiny") : "") +
    btn(icon("Gear"), showPrefs, "plain gear", "Settings") +
    "</div>";
  main.className = tab.toLowerCase();
  let pages = {
    Today: today,
    Wardrobe: gallery,
    Outfits: outfits,
    Insights: insights,
  };
  $("nav").innerHTML = Object.keys(pages)

    .map((t) => btn(icon(t) + t, () => go(t), tab === t ? "on" : ""))
    .join("");
  main.innerHTML =
    pages[tab]() +
    (!demo &&
    s.items.length &&
    Date.now() - (s.backup || 0) > 30 * 86400000 &&
    tab === "Wardrobe"
      ? btn("Keep your pieces safe · Export backup", backup, "wide")
      : "");
  if (tab === "Outfits") hydrateLooks(main);
  if ($("#deck")) bindDeck($("#deck"));
  const dress = $(".dressChip select");
  if (dress) dress.onchange = async () => {
    const quickDress = dress.value;
    reset();
    await save(x=>{x.contexts[date]={...x.contexts[date],quickDress};});
  };
  if (
    tab === "Today" &&
    date === day() &&
    $("#deck") &&
    !busy &&
    change?.reason !== "Similar" &&
    !s.views.some((v) => v.date === day()) &&
    !loading
  ) {
    const ids = shown.ids,
      gaps = shown.warnings.filter((a) => a !== "Weather unavailable");
    save(
      (x) =>
        x.views.push({
          date: day(),
          ids,
          shown: true,
          gaps,
        }),
      "",
      false,
    ).catch((e) => toast(e.message));
  }
  if (tab === "Wardrobe") {
    tiles();
    bindWardrobeHold();
    $("#search").oninput = (e) => {
      search = e.target.value;
      tiles();
    };
  }
  if (prefs.open) showPrefs();
}
function bindBackups() {
  $("#restore").onchange = (e) => {
    if (e.target.files[0])
      restore(e.target.files[0]).catch((err) => alert(err.message));
  };
  navigator.storage
    ?.estimate?.()
    .then((o) => {
      if ($("#quota"))
        $("#quota").textContent =
          Math.round(o.usage / 1e6) +
          " MB used of " +
          Math.round(o.quota / 1e6) +
          " MB available";
    })
    .catch(() => {});
}
// Keep the installable app portrait-first. Browsers can reserve OS shortcuts.
for (const type of ["gesturestart", "gesturechange", "gestureend", "dblclick"])
  document.addEventListener(type, (e) => e.preventDefault(), {
    passive: false,
  });
document.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false },
);
window.addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  },
  { passive: false },
);
window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && ["+", "=", "-", "0"].includes(e.key))
    e.preventDefault();
});
// Native lock where supported. Counter-rotate on phones that decline it.
function syncPhone() {
  const angle = window.orientation ?? screen.orientation?.angle ?? 0;
  const turn =
    matchMedia(
      "(pointer: coarse) and (orientation: landscape) and (max-height: 520px)",
    ).matches && Math.abs(angle) % 180 === 90;
  const root = document.documentElement;
  if (turn)
    root.dataset.turn = angle === 90 || angle === -270 ? "left" : "right";
  else delete root.dataset.turn;
}
function lockPhone() {
  syncPhone();
  if (matchMedia("(pointer: coarse)").matches)
    screen.orientation?.lock?.("portrait-primary")?.catch(syncPhone);
}
window.addEventListener("resize", syncPhone);
window.addEventListener("orientationchange", syncPhone);
screen.orientation?.addEventListener("change", syncPhone);
window.addEventListener("pageshow", lockPhone);
document.addEventListener("fullscreenchange", lockPhone);
lockPhone();
async function start() {
  if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener("controllerchange", () =>
      toast("Update ready. Reopen Loominary to use it."),
    );
  }
  if ("serviceWorker" in navigator)
    navigator.serviceWorker
      .register("./sw.js")
      .catch(() => toast("Offline setup failed. Reload online."));
  db = await new Promise((ok, no) => {
    let r = indexedDB.open("loominary", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("store");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  await load(false);
  let lastHour = new Date().getHours();
  function rollover() {
    if (
      document.hidden ||
      modal.open ||
      prefs.open ||
      inFlight ||
      busy ||
      (date === day() && lastHour === new Date().getHours())
    )
      return;
    lastHour = new Date().getHours();
    if (date === day()) {
      if (tab === "Today" || tab === "Insights") render();
      return;
    }
    date = day();
    reset();
    render();
    refresh(true);
  }
  setInterval(rollover, 60000);
  for (const overlay of [modal, prefs])
    overlay.addEventListener("close", rollover);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !modal.open) {
      rollover();
      refresh();
    }
  });
  window.addEventListener("online", () => refresh(true));
  setInterval(() => {
    if (!document.hidden && !modal.open && !busy && s.prefs.loc) refresh();
  }, 900000);
}
start().catch(
  (e) => (main.textContent = "Unable to open local storage. " + e.message),
);
