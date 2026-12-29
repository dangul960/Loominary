# Loominary

Open [Loominary](https://dangul960.github.io/Loominary/) in Safari and choose Share → Add to Home Screen. Launch from the icon before adding clothes. Install and load once online. In Settings choose a city, preferences and routines. Add a dress or a top and bottom to begin. The example wardrobe is isolated.

## Architecture

Static, dependency-free ES modules on GitHub Pages. Run locally with `python3 -m http.server 8000` and open localhost. Bump the cache version in sw.js whenever shipping changed assets. The app shell is cached within the project scope. Open-Meteo hourly forecasts refresh on launch or resume after one hour. Cached readings are flagged after an hour and discarded for scoring after six. Temperatures are stored in Celsius. Travel dates use destination-local hourly slots. No paid service or account is required for personal use.

IndexedDB stores schema 2 snapshots with revision checks and atomic replacement. Images are compressed locally to 640px JPEG. The v1 adapter supplies missing defaults. Export backups regularly, particularly before moving browsers. Restore validates the profile and refreshes transient weather. Exports are unencrypted. Data shares the GitHub Pages origin with other sites on the same hostname. Use a dedicated domain for stronger isolation. Cloud sync would require identity, conflict resolution and key management, so this version uses local backups.

## Ranking and measurement

engine.mjs filters unavailable and restricted pieces, then searches combinations with a bounded beam. Warmth targets use apparent temperature, activity, exposure, removable layers and indoor conditions. Rain and wind resistance are scored separately. Colors and fits are heuristics. Learning replays decaying bounded signals with stronger weight for wear reports. Undo or reset from Insights. Days accepted counts dates with a directly confirmed suggestion divided by dates with displayed looks. Comfort considers explicit thermal check-ins only. Gaps require three days of repeated top-pick warnings.

Run `node --test test.mjs`. Nine tests cover weather windows, availability, constraints, seasonal transitions, protection, layers, learning, rotation, backup and migration. Two synthetic 60-day simulations compare personalized and fixed rankings using absolute warmth error. These use the model's own scale and cannot establish real-world benefit. Chromium checks covered a 390×844 touch viewport and desktop, demo isolation, photo entry, offline reload, export/restore, wear feedback, manual outfits, day adjustments and a captured Open-Meteo response. Physical iPhone behavior is unverified.

## Limits

Large photo libraries increase snapshot cost. Browser eviction remains possible. Weather and warmth estimates cannot guarantee protection. The request parser supports named pieces and listed adjustments. Background cleanup whitens bright pixels and can affect light clothing. Trip suggestions are temporary and greedy. No automatic material inference, AI tagging, calendar access, push notifications or cloud sync. Cost per wear assumes US dollars. In-app check-ins and backup prompts are optional.
