import { isolate } from "./cutout.mjs";
import {
  types,
  key,
  day,
  fresh,
  migrate,
  rank,
  learn,
  fitModel,
  direction,
  nearestCity,
  describe,
  offset,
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
  Today:
    "M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2M19 2v5m-2.5-2.5h5",
  Wardrobe: "M9 7a3 3 0 1 1 4 3q-1 0-1 2L2 18v1h20v-1l-10-6",
  Outfits: "M12 3l10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5",
  Insights: "M4 20V10m8 10V4m8 16v-7",
  Gear: "M19.39 8.94L19.73 9.93L22.05 10.23L22.05 13.77L19.73 14.07L19.39 15.06L18.93 16.00L20.36 17.85L17.85 20.36L16.00 18.93L15.06 19.39L14.07 19.73L13.77 22.05L10.23 22.05L9.93 19.73L8.94 19.39L8.00 18.93L6.15 20.36L3.64 17.85L5.07 16.00L4.61 15.06L4.27 14.07L1.95 13.77L1.95 10.23L4.27 9.93L4.61 8.94L5.07 8.00L3.64 6.15L6.15 3.64L8.00 5.07L8.94 4.61L9.93 4.27L10.23 1.95L13.77 1.95L14.07 4.27L15.06 4.61L16.00 5.07L17.85 3.64L20.36 6.15L18.93 8.00ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon: "M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z",
  system: "M8 3h8q2 0 2 2v14q0 2-2 2H8q-2 0-2-2V5q0-2 2-2ZM11 18h2",
  edit: "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  undo: "M9 5l-6 6 6 6M3 11h11q7 0 7 8",
  camera: "M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  photos: "M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 9h.1",
  pin: "M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  more: "M5 12h.1M12 12h.1M19 12h.1",
  Settings:
    "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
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
// Android vibrates from script. iOS has no vibration API, and only ticks when a
// finger really toggles a native switch, so selection buttons get one on top.
const buzz = () => navigator.vibrate?.(15);
const needsSwitch = () =>
  !navigator.vibrate && matchMedia("(pointer: coarse)").matches;
const tappable = (button) =>
  needsSwitch()
    ? '<span class="tap">' +
      button +
      '<label aria-hidden="true"><input type="checkbox" switch tabindex="-1"></label></span>'
    : button;
document.onclick = async (e) => {
  if (e.target.matches(".tap input"))
    return e.target.closest(".tap").querySelector("button").click();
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
    btn(icon("close"), () => modal.close(), "plain", "Close") +
    "</div><form>" +
    body +
    (save && caption
      ? '<button class="wide primary">' + caption + "</button>"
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
  status = "All",
  selecting = false,
  selected = [],
  section = "All",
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
  form: 1,
  carry: "Yes",
  code: 0,
  ...s.contexts[weekend(d)],
  ...s.contexts[d],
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
function go(t) {
  prefs.close();
  tab = t;
  toast("");
  selecting = false;
  selected = [];
  modal.close();
  render();
  main.scrollTop = 0;
  scrollTo(0, 0);
}
function read() {
  return new Promise((ok, no) => {
    let r = db
      .transaction("store")
      .objectStore("store")
      .get(demo ? "demo" : "real");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function save(fn, msg, redraw = true) {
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
      modal.close();
      queueMicrotask(render);
    }
    if (msg) toast(msg);
  } finally {
    busy = false;
  }
}
const heats = [1, 1, 2, 2, 3, 0.4, 0.5, 0.5, 0.3, 0, 0];
function sample() {
  let a = fresh();
  a.items = [
    "Navy crewneck",
    "Cable knit",
    "Oxford shirt",
    "Chinos",
    "Indigo jeans",
    "Wool trousers",
    "Leather sneakers",
    "Chelsea boots",
    "Rain jacket",
  ].map((name, j) => ({
    name,
    id: "g" + j,
    tile: j,
    type: types[[0, 0, 0, 1, 1, 1, 5, 5, 4][j]],
    heat: [1.8, 2.3, 1, 1, 0.95, 1.4, 0.3, 0.6, 1.5][j],
    color: [
      "Navy",
      "Ivory",
      "Blue",
      "Tan",
      "Navy",
      "Gray",
      "White",
      "Brown",
      "Olive",
    ][j],
    form: [1, 2, 2, 2, 1, 3, 1, 2, 1][j],
    status: "Ready",
    water: j >= 7 ? "Yes" : "No",
    wind: j === 8 ? "Yes" : "No",
  }));
  return a;
}
async function load(mode) {
  if (busy) return;
  demo = mode;
  loading = false;
  locationIssue = "";
  lastFix = 0;
  request++;
  s = migrate((await read()) || (demo ? sample() : fresh()));
  s.model = fitModel(s);
  reset();
  date = day();
  search = "";
  filter = status = section = "All";
  go("Today");
  refresh();
}
async function json(url) {
  let r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw Error("Weather service unavailable");
  return r.json();
}
let loading = false;
const forecast = (loc) =>
  json(
    "https://api.open-meteo.com/v1/forecast?latitude=" +
      loc.latitude +
      "&longitude=" +
      loc.longitude +
      "&timezone=auto&forecast_days=14&hourly=temperature_2m,apparent_temperature,precipitation_probability,wind_speed_10m,relative_humidity_2m,snowfall",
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
        if (force && enable && !modal.open) locationSheet(false, err.message);
        return;
      }
      if (id !== request) return;
      locationIssue = "";
      lastFix = Date.now();
      const moved =
        !loc?.auto ||
        loc.name === "Current location" ||
        next.latitude !== loc.latitude ||
        next.longitude !== loc.longitude;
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
    if (!data.hourly?.time?.length || busy) throw Error();
    await save(
      (x) => (x.cache = { h: data.hourly, at: Date.now() }),
      "",
      false,
    );
  } catch {
    if (id === request) toast("Forecast unavailable. Check your connection.");
  } finally {
    if (id === request) {
      loading = false;
      if (!modal.open && !inFlight && (tab === "Today" || prefs.open)) render();
    }
  }
}
function useLocation() {
  modal.close();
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
function locationSheet(trip, issue = "") {
  sheet(
    "Find a city",
    (issue
      ? '<p class="warn">' +
        esc(issue) +
        " Choose a city or enable location in browser settings.</p>"
      : "") +
      (!trip && !demo
        ? btn("Use my location", useLocation, "wide") +
          (s.prefs.loc ? btn("Clear location", forgetLocation, "wide") : "")
        : "") +
      input("City or postal code", "q", "", "text", "required"),
    async (o) => {
      let data = await json(
        "https://geocoding-api.open-meteo.com/v1/search?count=7&name=" +
          encodeURIComponent(o.q),
      );
      if (!data.results) throw Error("No match. Try a nearby city.");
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
                if (trip) return packing(loc);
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
const style = [
    "Any",
    "Classic",
    "Sport",
    "Minimal",
    "Street",
    "Business",
    "Relaxed",
  ],
  forms = [
    [1, "Casual"],
    [2, "Smart"],
    [3, "Formal"],
  ],
  yes = ["No", "Yes"];
function adjust(which) {
  let c = which
    ? {
        activity: "Everyday",
        exposure: "Mixed",
        room: 21,
        start: 8,
        end: 18,
        walk: 0,
        form: 1,
        carry: "Yes",
        code: 0,
        ...s.contexts[which],
      }
    : context();
  sheet(
    which || "Day details",
    (which
      ? ""
      : input(
          "Plan for",
          "date",
          date,
          "date",
          'required min="' + day() + '" max="' + day(13) + '"',
        )) +
      fields(
        sel("Occasion", "activity", c.activity, [
          "Everyday",
          "Office",
          "Exercise",
          "Dinner",
          "Travel",
          "Event",
        ]),
        sel("Mostly", "exposure", c.exposure, ["Mixed", "Indoors", "Outside"]),
        sel("Style level", "form", c.form, forms),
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
      "</details>" +
      (which
        ? ""
        : sel("Remember for", "scope", "date", [
            ["date", "This date"],
            ["routine", "This weekday or weekend routine"],
          ])),
    async (o) => {
      if (+o.start > +o.end) throw Error("Return must follow departure.");
      o.room = cel(o.room);
      let d = o.date || date,
        k = which || (o.scope === "routine" ? weekend(d) : d);
      delete o.date;
      delete o.scope;
      reset();
      date = d;
      await save((x) => {
        x.contexts[k] = o;
        if (!which && k !== d) delete x.contexts[d];
      });
    },
    "Apply",
  );
}
function pic(i) {
  return (
    '<div class="pic">' +
    (i.photo && i.cutout
      ? '<img alt="" src="' + esc(i.photo) + '">'
      : Number.isInteger(i.tile)
        ? '<div class="demo" style="background-position:' +
          (i.tile % 3) * 50 +
          "% " +
          Math.floor(i.tile / 3) * 50 +
          '%"></div>'
        : icon("Wardrobe")) +
    "</div>"
  );
}
const art =
  '<svg class="art" viewBox="0 0 460 170" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><circle cx="375" cy="65" r="43" fill="#fff4cc"/><path fill="#e6b4ae" d="M70 170Q150 150 230 102T370 100T480 70V170"/><path fill="#ae94b8" d="M70 170Q130 95 255 124T470 74V170"/><path fill="#806793" d="M100 170Q230 135 320 146T470 104V170"/><path fill="#533e68" d="M210 170Q360 151 460 130V170"/><path fill="none" stroke="#6d5075" stroke-width="2" d="M280 49q7-2 11 5q3-8 11-9M305 65q5-2 8 4q3-6 8-7"/></svg>';
function getWeather(d = date) {
  if (!demo && Date.now() - s.cache?.at > 21600000) return null;
  return demo
    ? {
        low: 11,
        high: 19,
        cold: 13,
        hot: 18,
        rain: 10,
        snow: 0,
        wind: 12,
        humidity: 58,
      }
    : weather(s.cache?.h, d, context(d));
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
        w.humidity +
        "% humidity · " +
        Math.round(w.wind * (s.prefs.unit === "F" ? 0.621 : 1)) +
        (s.prefs.unit === "F" ? " mph" : " km/h") +
        " wind</p>"
      : "") +
      (date !== day() ? "<p>Forecasts may change.</p>" : "") +
      (demo
        ? "<p>Exit the demo for local weather.</p>"
        : (locationIssue
            ? '<p class="warn">' + esc(locationIssue) + "</p>"
            : "") +
          (s.cache
            ? "<p>Updated " + new Date(s.cache.at).toLocaleString() + "</p>"
            : "") +
          (loc?.auto
            ? btn("Refresh location", useLocation, "wide primary")
            : btn("Use my location", useLocation, "wide primary")) +
          (loc && !loc.auto
            ? btn(
                "Refresh forecast",
                () => {
                  modal.close();
                  return refresh(true);
                },
                "wide",
              )
            : "") +
          btn("Choose city", () => locationSheet(), "wide")),
  );
}
let change = null,
  historyStack = [],
  showAnother = false,
  inFlight = false;
function clearSession() {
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
    "</h1>" +
    btn(
      d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
        " · " +
        esc(c.activity) +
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
      btn(icon("plus") + "Add clothes", () => edit(), "primary wide") +
      btn("Explore sample wardrobe", () => load(true), "plain wide") +
      "</section>"
    );
  const chosen =
    s.logs.find((l) => l.date === date && l.kind === "Worn") ||
    s.logs.find(
      (l) =>
        l.date === date &&
        l.kind === "Planned" &&
        l.ids.every((id) => item(id)?.status === "Ready"),
    );
  if (chosen && !showAnother) {
    const worn = chosen.kind === "Worn";
    return (
      head +
      '<article class="look"><div class="row"><h2>' +
      (worn ? "Wearing today" : "Planned look") +
      "</h2>" +
      btn(
        "Change",
        () => {
          showAnother = true;
          seen = [key(chosen.ids)];
          render();
        },
        "plain",
      ) +
      "</div>" +
      flatlay(chosen.ids) +
      '<p class="caption">' +
      names(chosen.ids) +
      "</p><small>" +
      checkSummary(chosen) +
      "</small></article>" +
      (worn
        ? btn(
            "How did it feel?",
            () => feedback(chosen.ids, chosen),
            "primary wide",
          )
        : date === day()
          ? tappable(
              btn(
                "Wear this",
                () => {
                  buzz();
                  return log(chosen.ids, "Worn", false, date, chosen);
                },
                "primary wide",
              ),
            )
          : btn("Edit plan", () => builder(chosen.ids, chosen), "primary wide"))
    );
  }
  let looks = rank(s, { ...c, change }, w, locks, skip, seen, date);
  shown = looks[0];
  let undo = historyStack.length
    ? btn(icon("undo"), undoSwipe, "plain undo", "Undo")
    : "";
  if (!shown)
    return (
      head +
      '<section class="panel empty"><h2>' +
      (seen.length ? "You’ve seen every match" : "No matching outfit") +
      "</h2><p>" +
      (seen.length
        ? "Your feedback is saved. Revisit earlier looks or add another piece."
        : "Check your dress code, available pieces and locks.") +
      "</p>" +
      undo +
      btn(
        "Review looks",
        () => {
          reset();
          render();
        },
        "wide",
      ) +
      btn("Open wardrobe", () => go("Wardrobe"), "wide") +
      "</section>"
    );
  return head + card(shown, c, w, undo);
}
function flatlay(ids) {
  let display = [...ids].sort(
    (a, b) =>
      ["Top", "Dress", "Bottom", "Shoes", "Midlayer", "Coat"].indexOf(
        item(a).type,
      ) -
      ["Top", "Dress", "Bottom", "Shoes", "Midlayer", "Coat"].indexOf(
        item(b).type,
      ),
  );
  if (display.length > 3) display = ids;
  return (
    '<div class="flat n' +
    ids.length +
    '">' +
    display
      .map((id) =>
        btn(
          pic(item(id)),
          () => piece(id, ids),
          locks.includes(id) ? "selected" : "",
          item(id).name,
        ),
      )
      .join("") +
    "</div>"
  );
}
function card(r, c, w, undo) {
  const saved = s.logs.find((l) => l.kind === "Saved" && key(l.ids) === r.k);
  const label =
    r.notice || (change?.reason === "Style" ? "New style" : "Your outfit");
  const warning = r.warnings
    .filter((x) => x !== "Weather unavailable")
    .join(" · ");
  return (
    '<article class="look" id="deck" tabindex="0" aria-label="Recommended outfit. Left for too cold, right for too hot, down for not my style.">' +
    '<div class="row"><h2>' +
    esc(label) +
    '</h2><div class="line">' +
    undo +
    btn(
      icon("heart"),
      () =>
        saved
          ? save(
              (x) => (x.logs = x.logs.filter((l) => l.id !== saved.id)),
              "Removed from favorites",
            )
          : log(r.ids, "Saved"),
      saved ? "plain loved" : "plain",
      saved ? "Unsave" : "Favorite",
    ) +
    btn(icon("more"), () => options(r, c, w), "plain more", "Outfit options") +
    "</div></div>" +
    flatlay(r.ids) +
    '<div class="caption">' +
    names(r.ids) +
    "</div>" +
    (warning ? '<small class="warn">' + esc(warning) + "</small>" : "") +
    '<span id="motion" aria-hidden="true"></span>' +
    (needsSwitch()
      ? '<input class="drag" type="checkbox" switch tabindex="-1" aria-hidden="true">'
      : "") +
    "</article>" +
    '<div class="gestures">' +
    tappable(btn("← Too cold", () => swipe("Cold"), "plain")) +
    tappable(btn("↓ Not my style", () => swipe("Style"), "plain")) +
    tappable(btn("Too hot →", () => swipe("Hot"), "plain")) +
    "</div>" +
    tappable(btn(
      icon("check") + (date === day() ? "Wear this" : "Plan look"),
      async () => {
        buzz();
        const kind = date === day() ? "Worn" : "Planned";
        let existing = s.logs.find(
          (l) => l.date === date && l.kind === "Planned",
        );
        await log(r.ids, kind, true, date, existing);
        clearSession();
        render();
      },
      "primary wide wear",
    ))
  );
}
function options(r, c, w) {
  sheet(
    "Outfit options",
    btn("Why this outfit?", () => explain(r, c, w), "wide") +
      btn(
        "Show another",
        () => {
          seen.push(r.k);
          regen++;
          change = null;
          go("Today");
        },
        "wide",
      ) +
      btn("Request a look", requestLook, "wide") +
      btn("Edit outfit", () => builder(r.ids), "wide") +
      btn("Give detailed feedback", () => feedback(r.ids), "wide") +
      btn("Like this look", () => record(r.ids, "Like"), "wide") +
      (locks.length || skip.length || seen.length || tune
        ? btn(
            "Clear adjustments",
            () => {
              reset();
              go("Today");
            },
            "wide",
          )
        : "") +
      "<p>Tap a piece to swap or lock it. Swipe left for a warmer look, right for a cooler one, or down for a different style.</p>",
  );
}
async function undoSwipe() {
  if (inFlight || !historyStack.length) return;
  const previous = historyStack.at(-1);
  await save(
    (x) => {
      x.feedback = x.feedback.filter((e) => e.id !== previous.id);
    },
    "",
    false,
  );
  historyStack.pop();
  seen = previous.seen;
  tune = previous.tune;
  change = previous.change;
  regen = previous.regen;
  render();
}
function motion(deck, reason, amount = 1) {
  const hint = deck.querySelector("#motion");
  const label =
    { Cold: "🥶 Too cold", Hot: "🥵 Too hot", Style: "🙅 Not my style" }[
      reason
    ] || "";
  if (hint.textContent !== label) hint.textContent = label;
  deck.dataset.swipe = reason || "";
  deck.style.setProperty("--power", String(Math.min(1, amount)));
}
async function swipe(reason) {
  if (!shown || inFlight || !$("#deck")) return;
  inFlight = true;
  buzz();
  let r = shown,
    id = uid(),
    deck = $("#deck"),
    old = { id, seen: [...seen], change, tune, regen };
  let coreIds = r.ids.filter((id) =>
    ["Top", "Bottom", "Dress", "Midlayer", "Coat"].includes(item(id).type),
  );
  try {
    motion(deck, reason);
    let animation = deck.animate?.(
      [
        { transform: deck.style.transform || "none" },
        {
          transform:
            reason === "Style"
              ? "translateY(65px)"
              : "translateX(" + (reason === "Cold" ? "-" : "") + "90px)",
          opacity: 0,
        },
      ],
      {
        duration: matchMedia("(prefers-reduced-motion:reduce)").matches
          ? 0
          : 145,
        fill: "forwards",
      },
    );
    await animation?.finished.catch(() => {});
    if (!deck.isConnected) return;
    await record(r.ids, reason, null, {
      id,
      swipe: true,
      coreIds,
      features: describe(coreIds.map(item)),
    });
    historyStack.push(old);
    seen.push(r.k);
    regen++;
    change = { reason, ids: r.ids };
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

  // iOS ticks when a finger drags a native switch across its middle. WebKit
  // starts following the finger 200ms into a touch, so keep the invisible
  // switch to one side of the finger and jump it to the other side to tick.
  const knob = deck.querySelector("input.drag");
  let on = false,
    owed = false,
    felt = null;
  function follow(e, action) {
    if (!knob) return;
    if (action && action !== felt) owed = true;
    felt = action;
    if (owed && e.timeStamp - start.time > 220) {
      on = !on;
      owed = false;
    }
    knob.style.left =
      e.clientX -
      deck.getBoundingClientRect().left -
      knob.offsetWidth / 2 +
      (on ? -40 : 40) +
      "px";
  }
  if (knob)
    knob.onclick = (e) => {
      // A plain tap goes through to the garment underneath.
      if (!moved)
        document
          .elementsFromPoint(e.clientX, e.clientY)
          .find((el) => el.matches("button[data-i]"))
          ?.click();
    };

  function resetDrag() {
    start = null;
    deck.style.transform = "";
    deck.classList.remove("dragging");
    motion(deck, null);
  }
  deck.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || inFlight) return;
    moved = false;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, time: e.timeStamp };
    if (knob) {
      on = owed = knob.checked = false;
      felt = null;
      knob.style.left = "0px";
    }
  };
  deck.onpointermove = (e) => {
    if (!start || e.pointerId !== start.id) return;
    let x = e.clientX - start.x,
      y = e.clientY - start.y;
    if (!moved && Math.hypot(x, y) < 9) return;
    moved = true;
    deck.setPointerCapture(e.pointerId);
    deck.classList.add("dragging");
    let action = direction(x, y, 15);
    // Tick when the colored glow appears or changes.
    if (action && action !== deck.dataset.swipe) buzz();
    motion(deck, action, Math.hypot(x, y) / 65);
    deck.style.transform =
      "translate(" +
      x * 0.32 +
      "px," +
      Math.max(-12, y * 0.32) +
      "px) rotate(" +
      x * 0.022 +
      "deg)";
    follow(e, action);
  };
  deck.onpointercancel = resetDrag;
  deck.onpointerup = (e) => {
    if (!start || start.id !== e.pointerId) return;
    let reason = direction(
      e.clientX - start.x,
      e.clientY - start.y,
      Math.min(60, deck.clientWidth * 0.16),
    );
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
    let reason = { ArrowLeft: "Cold", ArrowRight: "Hot", ArrowDown: "Style" }[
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
      " inside.</p><p>Estimated warmth is " +
      r.total.toFixed(1) +
      " on a relative scale." +
      (r.base < r.total
        ? " Removing " +
          names(outer.map((i) => i.id)) +
          " brings it to " +
          r.base.toFixed(1) +
          "."
        : "") +
      "</p><p>" +
      esc(r.warnings.join(". ")) +
      "</p><p>" +
      esc(
        [
          ...new Set(a.flatMap((i) => [i.color, i.second]).filter(Boolean)),
        ].join(" · "),
      ) +
      "</p>" +
      personalSummary(m, c, w) +
      "<small>Ranked for comfort, weather protection, dress, color, recent wear and " +
      Object.keys(m).length +
      " learned weights. Warmth is an estimate.</small>",
  );
}
function piece(id, ids) {
  let i = item(id);
  sheet(
    i.name,
    '<div class="mini">' +
      pic(i) +
      "</div>" +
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
        "wide primary",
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
      btn(
        "Swap piece",
        () => {
          locks = ids.filter((x) => x !== id);
          skip.push(id);
          clearSession();
          showAnother = true;
          go("Today");
        },
        "wide",
      ) +
      btn("Edit garment", () => edit(i), "wide"),
  );
}
const statuses = ["Ready", "Laundry", "Unavailable", "Seasonal", "Archived"];
function edit(i = { type: "" }, queue = []) {
  let files = queue,
    src = i.photo,
    version = 0,
    processing = false,
    failed = false;
  let worn = s.logs.filter((l) => l.kind === "Worn" && l.ids.includes(i.id));
  sheet(
    i.id ? "Edit piece" : "Add clothes",
    '<div class="mini" id="preview">' +
      pic(i) +
      '</div><div class="line capture">' +
      btn(
        icon("camera") + "Camera",
        () => el.camera.click(),
        "",
        "Take photo",
      ) +
      btn(
        icon("photos") + "Photos",
        () => el.photos.click(),
        "",
        i.id ? "Choose photo" : "Choose photos",
      ) +
      '<input hidden type="file" accept="image/*" capture="environment" id="camera">' +
      '<input hidden type="file" id="photos" accept="image/*" ' +
      (i.id ? "" : "multiple") +
      '></div><small>Lay one piece flat on a contrasting surface. Only the cutout is saved.</small><p role="status" id="cutStatus"></p><div class="line">' +
      (i.photo
        ? btn(
            "Reprocess photo",
            async () => {
              start([await (await fetch(i.photo)).blob()]);
            },
            "plain",
          )
        : "") +
      '<button type="button" id="cancelCut" hidden>Discard new photo</button></div>' +
      '<details hidden id="refine"><summary>Refine cutout</summary><small>Slide to adjust edges. Brush to erase background or restore missing fabric. Adjusting edges resets brush edits.</small>' +
      input("Edge trim", "trim", 50, "range", "min=12 max=88") +
      fields(
        sel("Brush", "mode", "Erase", ["Erase", "Restore"]),
        input("Brush size", "size", 18, "range", "min=3 max=55"),
      ) +
      '<canvas aria-label="Brush over the cutout" id="brush"></canvas><button type="button" id="resetCut">Reset cutout</button></details>' +
      input("Name", "name", i.name, "text", 'required maxlength="100"') +
      fields(
        sel("Category", "type", i.type, [["", "Choose category"], ...types]),
        input("Primary color", "color", i.color),
      ) +
      "<details><summary>Style, warmth & availability</summary>" +
      fields(
        input("Subtype", "sub", i.sub),
        sel("Availability", "status", i.status, statuses),
        input("Second color", "second", i.second),
        sel("Pattern", "pattern", i.pattern, [
          "Solid",
          "Check",
          "Stripe",
          "Print",
          "Other",
        ]),
        input("Material", "material", i.material),
        sel("Fit", "fit", i.fit, ["Regular", "Slim", "Oversized"]),
        sel("Style", "style", i.style, style),
        sel("Formality", "form", i.form, forms),
        sel("Layering", "layer", i.layer, ["Flexible", "Solo"]),
        input(
          "Insulation · 0–10",
          "heat",
          i.heat ?? 1,
          "number",
          'min="0" max="10" step=".1" required',
        ),
        input(
          "Min °" + s.prefs.unit,
          "min",
          i.min !== "" && i.min != null ? f(i.min) : "",
          "number",
        ),
        input(
          "Max °" + s.prefs.unit,
          "max",
          i.max !== "" && i.max != null ? f(i.max) : "",
          "number",
        ),
        sel("Water resistant", "water", i.water, yes),
        sel("Wind resistant", "wind", i.wind, yes),
      ) +
      "<small>Typical insulation estimates range from 1 for a shirt to 5 for a heavy coat.</small></details><details><summary>Notes & cost</summary>" +
      input("Notes", "notes", i.notes) +
      fields(
        input("Price ($)", "price", i.price, "number", 'min="0" step=".01"'),
        input("Purchased", "bought", i.bought, "date"),
      ) +
      "<p>" +
      worn.length +
      " wears " +
      (worn.length && i.price
        ? " · $" + (i.price / worn.length).toFixed(2) + " per wear"
        : "") +
      "</p>" +
      worn.map((l) => esc(l.date)).join(", ") +
      "</details>" +
      (i.id
        ? btn(
            "Build around this piece",
            () => {
              reset();
              showAnother = true;
              locks = [i.id];
              go("Today");
            },
            "wide",
          ) +
          btn(
            i.status === "Ready" ? "Send to laundry" : "Mark ready",
            () =>
              save(
                (x) =>
                  (x.items.find((a) => a.id === i.id).status =
                    i.status === "Ready" ? "Laundry" : "Ready"),
              ),
            "wide",
          )
        : ""),
    async (o) => {
      if (processing || failed)
        throw Error("Wait for a valid cutout or discard this photo.");
      if (!o.type) throw Error("Choose a garment category.");
      if (!o.name.trim()) throw Error("Enter a name");
      if (o.min && o.max && +o.min > +o.max) throw Error("Invalid range");
      if (
        s.items.some(
          (a) =>
            a.id !== i.id &&
            (a.name.toLowerCase() === o.name.toLowerCase() ||
              (src && src === a.photo)),
        ) &&
        !confirm("Possible duplicate. Save anyway?")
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
        cutout: src !== i.photo ? true : i.cutout,
        status: o.status || "Ready",
        form: o.form || "1",
        heat: +o.heat,
        min: cel(o.min),
        max: cel(o.max),
      };
      reset();
      await save((x) => {
        if (i.id) x.items[x.items.findIndex((a) => a.id === i.id)] = next;
        else x.items.push(next);
      }, "Piece saved");
      navigator.storage?.persist?.().catch(() => {});
      if (files.length > 1) edit(undefined, files.slice(1));
    },
    "Save piece",
  );
  const form = modal.querySelector("form"),
    el = form.elements;
  const preview = form.querySelector("#preview"),
    status = form.querySelector("#cutStatus"),
    refine = form.querySelector("#refine"),
    submit = form.querySelector("button:not([type])"),
    cancel = form.querySelector("#cancelCut");
  let colorHint = "",
    autoName = "";
  function state(text, loading = false, error = false) {
    processing = loading;
    failed = error;
    status.textContent = text;
    status.className = error ? "warn" : "";
    submit.disabled = loading || error;
  }
  cancel.onclick = () => {
    version++;
    files = [];
    src = i.photo;
    preview.innerHTML = pic(i);
    refine.hidden = cancel.hidden = true;
    el.photos.value = el.camera.value = "";
    if (el.color.value === colorHint) el.color.value = i.color || "";
    if (el.namedItem("name").value === autoName)
      el.namedItem("name").value = i.name || "";
    state("");
  };
  async function start(batch) {
    if (!batch.length) return;
    files = batch;
    const id = ++version;
    let name = el.namedItem("name");
    if (!name.value || name.value === autoName)
      name.value = autoName = (files[0].name || "").replace(/\.[^.]+$/, "");
    refine.hidden = true;
    refine.open = false;
    cancel.hidden = false;
    preview.innerHTML =
      '<div class="pic pending">' + icon("Wardrobe") + "</div>";
    state("Isolating garment on this device…", true);
    try {
      const cut = await isolate(files[0]);
      if (version !== id || !form.isConnected) return;
      function finish() {
        try {
          let result = cut.render();
          src = result.src;
          if (!el.color.value || el.color.value === colorHint)
            el.color.value = colorHint = result.color;
          if (
            !name.value ||
            (name.value === autoName &&
              /^(img|image|dsc|pxl|photo)[-_0-9]*$/i.test(autoName))
          )
            name.value = autoName =
              el.color.value + " " + el.namedItem("type").value.toLowerCase();
          preview.innerHTML = pic({ photo: src, cutout: true });
          state(
            "Background removed" +
              (files.length > 1
                ? " · " + (files.length - 1) + " more after saving"
                : ""),
          );
        } catch (err) {
          preview.innerHTML = "";
          state(err.message, false, true);
        }
      }
      el.trim.value = 50;
      let draw = cut.refine(
        form.querySelector("#brush"),
        el.mode,
        el.size,
        finish,
      );
      el.trim.onchange = () => {
        cut.adjust(+el.trim.value);
        draw();
        finish();
      };
      form.querySelector("#resetCut").onclick = () => {
        el.trim.value = 50;
        el.trim.onchange();
      };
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
  el.namedItem("type").onchange = (e) => {
    el.heat.value = heats[types.indexOf(e.target.value)] ?? i.heat ?? 1;
    if (
      el.namedItem("name").value === autoName &&
      autoName.startsWith(colorHint + " ")
    )
      el.namedItem("name").value = autoName =
        colorHint + " " + e.target.value.toLowerCase();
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
    btn(icon("plus"), () => edit(), "primary round", "Add") +
    '</div><div class="searchBar"><input type="search" id="search" placeholder="Search your wardrobe" aria-label="Search" value="' +
    esc(search) +
    '">' +
    btn(
      icon("Settings"),
      () =>
        sheet(
          "Filters",
          sel("Category", "type", filter, ["All", ...types]) +
            sel("Availability", "status", status, ["All", ...statuses]),
          (o) => {
            filter = o.type;
            status = o.status;
            go("Wardrobe");
          },
          "Apply",
        ),
      filter !== "All" || status !== "All" ? "on" : "",
      "Filter wardrobe",
    ) +
    '</div><div class="row">' +
    (filter === "All" && status === "All"
      ? "<small>" +
        s.items.filter((i) => i.status !== "Archived").length +
        " pieces</small>"
      : btn(
          esc([filter, status].filter((a) => a !== "All").join(" · ")) + " ×",
          () => {
            filter = status = "All";
            render();
          },
          "tiny on",
        )) +
    btn(
      selecting ? "Cancel" : "Select",
      () => {
        selecting = !selecting;
        selected = [];
        render();
      },
      "plain",
    ) +
    '</div><div id="bulk"></div><div class="grid" id="gallery"></div>'
  );
}
function tiles() {
  let list = s.items.filter(
    (i) =>
      (filter === "All" || i.type === filter) &&
      (status === "All" ? i.status !== "Archived" : i.status === status) &&
      [i.name, i.sub, i.color, i.style, i.material, i.notes]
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
            (i.status === "Ready" ? "" : " · " + esc(i.status)) +
            "</small>",
          () => {
            if (!selecting) return edit(i);
            selected = toggle(selected, i.id);
            tiles();
          },
          selected.includes(i.id) ? "on" : "",
        ),
      )
      .join("") || "<p>No pieces here yet.</p>";
  $("#bulk").innerHTML = selected.length
    ? btn(
        "Edit " + selected.length + " pieces",
        () =>
          sheet(
            "Bulk edit",
            sel("Availability", "status", "", ["", ...statuses]) +
              sel("Style", "style", "", ["", ...style]) +
              sel("Formality", "form", "", ["", ...forms]),
            (o) =>
              save((x) => {
                for (let i of x.items)
                  if (selected.includes(i.id))
                    Object.assign(
                      i,
                      Object.fromEntries(
                        Object.entries(o).filter(([, v]) => v),
                      ),
                    );
                selected = [];
                selecting = false;
                reset();
              }),
          ),
        "primary",
      )
    : "";
}
const toggle = (a, id) =>
  a.includes(id) ? a.filter((x) => x !== id) : [...a, id];
function log(ids, kind, suggested = false, d = date, prior) {
  if (kind === "Worn" && d > day()) throw Error("Choose today or earlier.");
  if (kind === "Planned" && d < day()) throw Error("Choose today or later.");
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
        features: describe(ids.map(item)),
        climate: climate(d, ids),
        suggested,
        regen: suggested ? regen : 0,
      };
      if (prior) {
        x.logs = x.logs.filter((a) => a.id !== prior.id);
        if (prior.date !== d || key(prior.ids) !== key(ids) || kind !== "Worn")
          x.feedback = x.feedback.filter((e) => e.log !== prior.id);
      }
      x.logs.unshift(l);
    },
    kind === "Worn"
      ? "Wear confirmed"
      : kind === "Saved"
        ? "Saved to favorites"
        : "Look planned",
  );
}
function builder(ids = [], prior) {
  sheet(
    prior ? "Edit outfit" : "Build an outfit",
    fields(
      input("Date", "date", prior?.date || date, "date", "required"),
      sel("Action", "kind", prior?.kind || "", [
        ["", "Choose action"],
        "Saved",
        "Worn",
        "Planned",
      ]),
    ) + '<p id="chosen"></p><div class="grid" id="picker"></div>',
    (o) => {
      if (!o.kind) throw Error("Choose an action.");
      return log(ids, o.kind, false, o.date, prior);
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
          (i.status === "Ready" ? "" : " · " + esc(i.status)) +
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
function checkSummary(l) {
  return s.feedback
    .filter((e) => e.log === l.id)
    .map((e) => esc(e.reason + (thermal(e) && e.zone ? " · " + e.zone : "")))
    .join(" / ");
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
  if (e.swipe) return save((x) => x.feedback.push(e), "", false);
  return save((x) => {
    x.feedback = x.feedback.filter((a) => {
      let same = l
        ? a.log === l.id
        : !a.worn && a.date === date && key(a.ids) === key(ids);
      return (
        !same || thermal(a) !== thermal(e) || (thermal(e) && a.zone !== e.zone)
      );
    });
    x.feedback.push(e);
  }, "Feedback saved · Undo in Insights");
}
function feedback(ids, l) {
  const env = l?.climate || climate(l?.date || date, ids);
  let zone = () => modal.querySelector("[name=zone]").value;
  sheet(
    l ? "Comfort check" : "What missed?",
    (l
      ? "<p>" +
        names(ids) +
        "</p><small>" +
        checkSummary(l) +
        "</small>" +
        sel("Where", "zone", env.zone, ["Outside", "Indoors"]) +
        '<div class="line">' +
        [
          ["Cold", "Too cold"],
          ["Comfortable", "Comfortable"],
          ["Hot", "Too warm"],
        ]
          .map(([r, t]) => btn(t, () => record(ids, r, l, { zone: zone() })))
          .join("") +
        "</div><p>Rate the style separately. Each location keeps its own comfort rating.</p>" +
        btn("Loved the look", () => record(ids, "Like", l), "wide")
      : "") +
      (l
        ? "<details><summary>Give specific feedback</summary>"
        : sel("Where", "zone", env.zone, ["Outside", "Indoors"])) +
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
      ]) +
      input("Notes", "notes") +
      (l
        ? '<button class="wide primary" type="submit">Save detail</button></details>'
        : ""),
    (o) => {
      if (!o.reason) throw Error("Choose a reason.");
      return record(ids, o.reason, l, o);
    },
    l ? "" : "Save feedback",
  );
}
function personalSummary(m, c, w) {
  let outside = offset(
      m,
      "Outside",
      c.activity,
      w ? (w.cold + w.hot) / 2 : null,
    ),
    inside = offset(m, "Indoors", c.activity, +c.room);
  let direction = (v) =>
    Math.abs(v) < 0.1 ? "balanced" : v > 0 ? "warmer" : "cooler";
  let traits = Object.entries(m)
    .filter(
      ([k, v]) => /^(Style|Color|Fit|Pattern) /.test(k) && Math.abs(v) > 0.15,
    )
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 4);
  let signals = s.feedback.filter((e) => e.worn).length;
  return (
    '<section class="panel"><h3>Your preferences</h3><p>' +
    esc(c.activity) +
    " · " +
    direction(outside) +
    " outside, " +
    direction(inside) +
    " indoors.</p>" +
    traits
      .map(
        ([k, v]) =>
          '<span class="badge">' +
          (v > 0 ? "More " : "Less ") +
          esc(k.split(" ").slice(1).join(" ")) +
          "</span> ",
      )
      .join("") +
    "<p>" +
    signals +
    " wear ratings · " +
    s.feedback.filter((e) => !e.worn).length +
    " first impressions</p></section>"
  );
}
function outfits() {
  let logs = s.logs.filter((l) => section === "All" || l.kind === section);
  return (
    '<div class="row"><h1>Outfits</h1>' +
    btn(icon("plus"), () => builder(), "primary round", "Build") +
    '</div><div class="scroll">' +
    ["All", "Saved", "Planned", "Worn"]
      .map((k) =>
        btn(
          k,
          () => {
            section = k;
            render();
          },
          section === k ? "on" : "",
        ),
      )
      .join("") +
    "</div>" +
    btn("Plan a trip", () => locationSheet(true), "plain") +
    (logs
      .map(
        (l) =>
          '<section class="panel"><div class="row"><span class="badge">' +
          esc(l.kind) +
          "</span>" +
          esc(l.date) +
          '</div><div class="line">' +
          l.ids
            .map((id) => '<div class="thumb">' + pic(item(id)) + "</div>")
            .join("") +
          "</div>" +
          names(l.ids) +
          (l.kind === "Worn" ? "<p>" + checkSummary(l) + "</p>" : "") +
          '<div class="line">' +
          (l.kind === "Worn"
            ? btn("Check in", () => feedback(l.ids, l))
            : tappable(btn("Wear today", () => {
                buzz();
                return log(l.ids, "Worn", false, day());
              }))) +
          btn(icon("edit"), () => builder(l.ids, l), "plain", "Edit") +
          btn(icon("copy"), () => builder(l.ids), "plain", "Duplicate") +
          btn(
            icon("trash"),
            () => {
              if (confirm("Remove this record and its check-in?"))
                return save((x) => {
                  x.logs = x.logs.filter((a) => a.id !== l.id);
                  x.feedback = x.feedback.filter((a) => a.log !== l.id);
                });
            },
            "plain",
            "Remove",
          ) +
          "</div></section>",
      )
      .join("") ||
      "<p>Save a favorite, plan a look or confirm a wear to see it here.</p>")
  );
}
async function packing(loc) {
  let h = (await forecast(loc)).hourly;
  sheet(
    loc.name,
    input(
      "Departure",
      "d",
      day(),
      "date",
      'min="' + day() + '" max="' + day(13) + '" required',
    ) +
      fields(
        input("Days", "n", 3, "number", "min=1 max=14 required"),
        input("Piece limit", "limit", 10, "number", "min=1 max=60 required"),
      ),
    (o) => {
      let bag = new Set(),
        rows = [],
        virtual = { ...s, logs: [...s.logs] };
      for (let n = 0; n < +o.n; n++) {
        let d = day(
            Math.round((Date.parse(o.d) - Date.parse(day())) / 86400000) + n,
          ),
          c = context(d),
          w = weather(h, d, c);
        if (!w) throw Error("Trip extends beyond available forecasts.");
        let r = rank(virtual, c, w, [], [], [], d).find(
          (a) => new Set([...bag, ...a.ids]).size <= +o.limit,
        );
        if (r) {
          r.ids.forEach((id) => bag.add(id));
          virtual.logs.push({ ids: r.ids, date: d, kind: "Worn" });
        }
        rows.push(
          "<p>" +
            d +
            " · " +
            temp(w.low) +
            "–" +
            temp(w.high) +
            "<br>" +
            (r
              ? names(r.ids) + " " + r.warnings.join(", ")
              : "No match within limit") +
            "</p>",
        );
      }
      sheet(
        "Pack for " + loc.name,
        "<b>" +
          bag.size +
          " pieces</b><p>" +
          names([...bag]) +
          "</p>" +
          rows.join("") +
          "<small>Forecast may change.</small>",
      );
    },
    "Build packing list",
  );
}
function rate(n, d) {
  return d ? Math.round((100 * n) / d) + "%" : "—";
}
function insights() {
  let worn = s.logs.filter((l) => l.kind === "Worn"),
    accepted = worn.filter((l) => l.suggested),
    used = new Set(worn.flatMap((l) => l.ids)),
    events = s.feedback,
    comfort = events.filter(
      (e) => e.worn && ["Comfortable", "Cold", "Hot"].includes(e.reason),
    ),
    good = (a) => a.filter((e) => e.reason === "Comfortable").length;
  const stats = [
    ["Pieces worn", rate(used.size, s.items.length)],
    ["Confirmed wears", worn.length],
    ["Distinct looks", new Set(worn.map((l) => key(l.ids))).size],
    [
      "Comfort · " + comfort.length + " reports",
      rate(good(comfort), comfort.length),
    ],
    [
      "Days accepted",
      rate(
        new Set(accepted.map((l) => l.date)).size,
        s.views.filter((v) => v.shown).length,
      ),
    ],
    [
      "Refreshes / acceptance",
      accepted.length
        ? (accepted.reduce((a, l) => a + l.regen, 0) / accepted.length).toFixed(
            1,
          )
        : "—",
    ],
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
    personalSummary(model, context(day()), getWeather(day())) +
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
    '<section class="panel"><h2>Comfort over time</h2><p>' +
    (comfort.length >= 10
      ? "First five " +
        rate(good(comfort.slice(0, 5)), 5) +
        " · Latest five " +
        rate(good(comfort.slice(-5)), 5)
      : "Check in after 10 wears to compare your first and latest five reports.") +
    "</p>" +
    Object.entries(counts)
      .map(([k, v]) => esc(k) + " · " + v + "<br>")
      .join("") +
    "</section><details><summary>Learned preferences · " +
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
            "Reset ratings and learned style signals? Your wear history stays intact.",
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
          esc(e.notes) +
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
    "</p></details><details><summary>Utilization & cost per wear</summary>" +
    s.items
      .map((i) => {
        let n = worn.filter((l) => l.ids.includes(i.id)).length;
        return (
          "<p>" +
          esc(i.name) +
          " · " +
          n +
          " wears " +
          (n && i.price ? " · $" + (i.price / n).toFixed(2) : "") +
          "</p>"
        );
      })
      .join("") +
    "</details>"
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
  if (!demo && data.items.some((i) => i.tile != null))
    throw Error("Sample pieces cannot be restored here.");
  delete data.cache;
  if (
    confirm(
      "Replace current profile with " +
        data.items.length +
        " pieces and " +
        data.logs.length +
        " outfits? Export current data first if needed.",
    )
  ) {
    reset();
    request++;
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
    btn(icon("close"), () => prefs.close(), "plain", "Close settings") +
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
            sel("Usual style", "style", p.style, style) +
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
    btn("Review learning", () => go("Insights"), "wide") +
    '</div><details><summary>Privacy & backups</summary><p>Photos, history and preferences live in this browser. Clearing site data, storage pressure or changing devices can remove them. Install before adding pieces. Backups include photos and location in plain text. Store them privately.</p><small id="quota"></small>' +
    btn("Export full backup", backup, "wide primary") +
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
// Only dismiss the top dialog when the entire tap lands on its backdrop.
for (const dialog of [modal, prefs]) {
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
    if (startedOutside && outside(e)) dialog.close();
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
  if ($("#deck")) bindDeck($("#deck"));
  if (
    tab === "Today" &&
    date === day() &&
    $("#deck") &&
    !busy &&
    !s.views.some((v) => v.date === day()) &&
    !loading
  ) {
    let ids = shown.ids;
    save(
      (x) =>
        x.views.push({
          date: day(),
          ids,
          shown: true,
          gaps: shown.warnings.filter((a) => a !== "Weather unavailable"),
        }),
      "",
      false,
    ).catch((e) => toast(e.message));
  }
  if (tab === "Wardrobe") {
    tiles();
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
if (matchMedia("(display-mode: standalone)").matches)
  screen.orientation?.lock?.("portrait").catch(() => {});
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
  let now = day();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !modal.open) {
      if (now !== day()) {
        now = date = day();
        reset();
        render();
      }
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
