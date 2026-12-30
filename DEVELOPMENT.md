# Loominary

Open [Loominary](https://dangul960.github.io/Loominary/) in Safari and choose Share → Add to Home Screen. Launch from the icon before adding clothes. Install and load once online. Allow location when prompted, or tap the weather card to choose a city. Set preferences and routines in Settings. Add a dress or a top and bottom to begin. The example wardrobe is isolated.

## Architecture

Static ES modules on GitHub Pages. Run locally with `python3 -m http.server 8000` and open localhost. Bump the cache version in sw.js whenever shipping changed assets. The app shell is cached within the project scope. Open-Meteo hourly forecasts refresh on launch or resume after one hour. Cached readings are flagged after an hour and discarded for scoring after six. Temperatures are stored in Celsius. No paid service or account is required for personal use.

IndexedDB stores schema 2 snapshots with revision checks and atomic replacement. Images are compressed locally to 640px JPEG. The v1 adapter supplies missing defaults. Export backups regularly, particularly before moving browsers. Restore validates the profile and refreshes transient weather. Exports are unencrypted. Data shares the GitHub Pages origin with other sites on the same hostname. Use a dedicated domain for stronger isolation. Cloud sync would require identity, conflict resolution and key management, so this version uses local backups.

## Ranking and measurement

engine.mjs filters unavailable and restricted pieces, then searches combinations with a bounded beam. Warmth targets use apparent temperature, activity, exposure, removable layers and indoor conditions. Rain and wind resistance are scored separately. Colors and fits are heuristics. Learning replays decaying bounded signals with stronger weight for wear reports. Undo a swipe on Today or remove a wear record and its associated feedback from Outfits. Explicit style rejections outweigh the saved outfit bonus. Names provide initial formality and exercise cues. Legacy style labels are ignored. Occasion and dress code inform ranking.

Run `node --test test.mjs`. 43 tests cover weather windows, availability, constraints, seasonal transitions, protection, layers, learning, rotation, backup and migration. Two synthetic 60-day simulations compare personalized and fixed rankings using absolute warmth error. These use the model's own scale and cannot establish real-world benefit. Chromium checks covered a 390×844 touch viewport and desktop, demo isolation, photo entry, offline reload, export/restore, wear feedback, manual outfits, day adjustments and a captured Open-Meteo response. Physical iPhone behavior is unverified.

## Limits

Large photo libraries increase snapshot cost. Browser eviction remains possible. Weather and warmth estimates cannot guarantee protection. The request parser supports named pieces and listed adjustments. Segmentation detects the foreground and can include hands, hangers or nearby objects. Photograph a single garment against a contrasting surface. No fiber composition detection, calendar access, push notifications or cloud sync.

## Photo and preference update

Camera and library selections run locally in a module worker using U²-Net small and ONNX Runtime Web. See THIRD-PARTY.txt. Allow roughly 15 MB for the initial offline cache. Images are downscaled, masked, edge-adjusted, framed on white and compressed before storage. Use Refine cutout to erase or restore details. An invalid mask blocks saving the photo. Opening an older piece in Edit processes its previous photo for review before saving. Original files on the device remain untouched.

Automatic weather uses browser permission and rounds coordinates to two decimal places before storage and requests. It checks for movement when resuming and while open. A selected city overrides device tracking. Clear location in Settings to stop. Demo mode uses a fixed sample forecast.

Wears snapshot the day's conditions and style attributes. Confirmed choices are weak style evidence. Check-ins can keep an indoor rating, an outdoor rating and a style response per wear. Piece-specific thermal reports adjust only that item's estimated insulation. Other thermal feedback adjusts the user's general, environment, activity and temperature-band preferences. Thermal and style histories decay separately. Reset learning preserves wear counts.

Chromium tests used a synthetic garment photograph, two simulated GPS positions, a recorded forecast response and offline reload. Test with real photos before relying on automatic edges and colors.


## Single-outfit release

Today presents one look. Swipe left for too cold, right for too hot and down for a style mismatch. Swipe up for a similar look based on the first outfit, weather, locks and existing preferences. Browsing and undoing a similar look only change the current session. The captions and keyboard arrows are alternatives. A thermal swipe shifts the target and reranks available looks by insulation. A style swipe favors a different core combination. The session excludes already viewed combinations. Undo removes the most recent signal and restores the previous selection. The menu keeps detail and manual controls accessible.

Each rating commits a versioned profile in one IndexedDB transaction. The stored model contains numerical weights and observation counts. Replaying the rating history on write, import and startup keeps undo and reset deterministic. Style swipes update the exact combination, individual pieces and shared attributes. Feedback on a worn outfit carries more weight than a swipe. Insights exposes learned values. No remote training service is used.

Location is requested automatically unless a fixed city was chosen or location was cleared. Rounded coordinates supply the forecast. The city label is a local estimate using the nearest populated place in a reduced GeoNames cities5000 dataset. Small towns and municipal borders may differ. See THIRD-PARTY.txt. Mobile Chromium tests covered all three touch directions, next-look changes, undo, persisted weights, weather permission fallback and offline reopening. Viewport widths ranged from 320 to 1366 pixels.

## Garment recognition and selection

The app runs a small local classifier on the foreground mask and image brightness. Its ten labels map to six wardrobe categories. The data comes from Fashion-MNIST with extra overlapping shoe examples. The model cannot reliably distinguish every garment, particularly accessories and layers. Predictions below 50% category confidence use a broad editable category and prompt for review. A simple shape estimate is used when the classifier cannot load. Users can correct names, category, color, fabric and temperature. Fabric and warmth are editable estimates based on garment type. Water and wind resistance always require confirmation.

Tapping a piece on Today shows same-category alternatives scored with the rest of the outfit held fixed. Only an explicit replacement generates a preference event. Undo removes that event. Wear history contributes bounded item, occasion and whole-outfit preferences, excluding explicit style rejections. Color scoring groups neutral colors and considers hue distance for accents. Unknown color names incur no penalty.

### Recognition model v18

The classifier combines 400 silhouette and brightness values with 200 local edge features. Its two hidden layers have 72 and 36 units. Weights use signed 8-bit integers with per-output scales and floating-point biases. Uncertain bright objects get a second pass reflected horizontally at lower brightness. The classifier download shrank from 141,464 to 47,100 bytes. The segmentation model is unchanged.

On 10,000 Fashion-MNIST test images, the JavaScript classifier improved ten-label accuracy from 86.84% to 88.64% and six-category accuracy from 92.86% to 93.72%. Inputs used a foreground bounding box, proportional resizing to 20×20, and a brightness threshold of 15. This benchmark excludes segmentation and does not establish camera accuracy.

### Pairings, routines and hourly layers

Wears, likes, style rejections and piece swaps update bounded scores for individual pairs. A swap compares each alternative with the pieces retained. Temperature feedback remains separate. Existing swaps without retained pieces still teach individual preferences. Undo and reset replay the remaining evidence.

Office uses Work preferences. Dinner and everyday outings starting at or after 6 pm use Evening. Earlier everyday outings use Weekend on Saturday and Sunday or Weekday otherwise. Other explicit occasions retain their own profiles. Feedback follows the original wear time when available. Older records fall back to date and occasion. The device clock determines the current hour. Insights shows the active profile.

Hourly scoring uses remaining apparent temperatures during the routine and considers removable garments in discrete steps. After the scheduled return it considers the current hour and up to three more hours today. The outfit explanation shows layer changes and retains protective shells when needed. No additional network calls or remote storage are required.

### Demo wardrobe

The demo uses the same item editor, warmth calculation, learning model, ranking and IndexedDB transactions as the personal wardrobe, with a separate storage key and a sample forecast. It starts with 25 garments and no invented wear history. The first nine IDs remain stable. The one-time catalog upgrade preserves stored edits, deleted items, saved looks and feedback. New sample photos use a second locally cached sheet.
