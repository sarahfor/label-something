# Label Something

A phone-friendly, static photo-labeling experiment by Sarah Forrest.

## Use

Tap the plus to add a photo, optionally turn on confidence scores, and tap Save 4K. Glass labels have no connector lines or nodes. Tags can be dragged. Original photos are not modified. The PNG export has a 3840-pixel longest edge and preserves the photo's aspect ratio. Smaller originals are enlarged; this does not recover missing image detail. The interactive preview stays smaller to keep phone memory use down, while labels are redrawn at export resolution.

On iPhone or Android, Add image uses the browser's native image picker. Choose Photo Library, Photos, or Gallery when offered. The browser and phone determine the exact choices; the app does not force camera capture. Both the initial upload and replacement control accept images, including HEIC/HEIF with a browser-side conversion fallback. If an embedded social browser restricts file picking, open the page in Safari or Chrome.

Save 4K opens the native share/save sheet on touch devices that support file sharing; choose Save Image, Photos, or the desired destination when available. Otherwise it downloads the PNG normally. The exact save options depend on the phone and browser. Cancelling the share sheet does not trigger a second download.

## Detection and limits

Each distinct person can have a label; duplicate detections of the same person are merged. Other object categories appear once. In the basic detector fallback, the highest-scoring instance is kept.

The primary path sends a resized JPEG (1024px longest edge) and optional labeling instructions to a protected OpenAI vision-language backend. A single request with reasoning disabled returns the labels; the 4K export uses the original image rather than this analysis copy. It identifies visible objects with approximate boxes; it cannot guarantee accuracy. Labels stay literal unless the visitor requests a mood. Personal descriptions must be explicitly provided, not inferred from appearance. The microphone uses the browser's speech-recognition service when supported; dictation fills the instructions field for review before applying.

Vision-language results do not expose calibrated detection scores, so the confidence toggle is disabled for those results. Percentages are never invented. If the service is unavailable, basic TensorFlow.js COCO-SSD detection runs on the device with 80 common categories and a minimum model score of 65%. Text instructions are not applied in that fallback, and the app says so. Basic detector scores are not guarantees of correctness.

Labels use compact translucent charcoal tags with pale type, no connectors, and placement close to objects in available space. Faces and label collisions are penalized; tags can still be dragged to refine placement.

## Privacy

Photos and instructions pass through the backend to OpenAI with response storage disabled (`store:false`). This app does not persist them; provider retention rules still apply. Exports are composed on the device. API credentials exist only in server-side secret settings, never in this repository or the browser.

The backend counts images added and completed AI runs using random IDs. It stores token usage and estimated cost for a lifetime $100 app-level API budget. Re-labeling an image does not count as another upload. A separate selection does. Daily hashed network identifiers limit abuse and are cleared after two days on active requests. Counts cannot recover activity before tracking started, and blocked/failed network events may be missed. GitHub and hosting/API providers may retain standard infrastructure logs.

The owner-only usage dashboard requires ChatGPT sign-in. The budget applies only to this app, not other uses of the API key, hosting, or taxes. Photos and API secrets are never committed to this repository.

## Development

Serve `docs/` using a static HTTP server. Run `node --test tests/*.test.mjs`. `node scripts/vendor.mjs` refreshes the pinned third-party assets. GitHub Pages serves the `docs/` folder on `main`.

## Credits

- TensorFlow.js 4.22.0 and COCO-SSD 2.2.3, Apache-2.0. Model: TensorFlow.js savedmodel/ssd_mobilenet_v2.
- Lucide 0.468.0, ISC.
- heic2any 0.0.4, MIT, with third-party HEIF decoding components distributed in its build.
- License texts are included alongside bundled files.

## Creator

[Instagram](https://www.instagram.com/sarforre/) · [Website](https://sarahforrestai.com/) · [LinkedIn](https://www.linkedin.com/in/sarforre/)
