# Label Something

A phone-friendly, static photo-labeling experiment by Sarah Forrest.

## Use

Tap the plus to add a photo, optionally turn on confidence scores, and tap Save 4K. Glass labels have no connector lines or nodes. Tags can be dragged. Original photos are not modified. The PNG export has a 3840-pixel longest edge and preserves the photo's aspect ratio. Smaller originals are enlarged; this does not recover missing image detail. The interactive preview stays smaller to keep phone memory use down, while labels are redrawn at export resolution.

On iPhone or Android, Add image uses the browser's native image picker. Choose Photo Library, Photos, or Gallery when offered. The browser and phone determine the exact choices; the app does not force camera capture. Both the initial upload and replacement control accept images, including HEIC/HEIF with a browser-side conversion fallback. If an embedded social browser restricts file picking, open the page in Safari or Chrome.

Save 4K opens the native share/save sheet on touch devices that support file sharing; choose Save Image, Photos, or the desired destination when available. Otherwise it downloads the PNG normally. The exact save options depend on the phone and browser. Cancelling the share sheet does not trigger a second download.

## Detection and limits

Each distinct person can have a label; duplicate detections of the same person are merged. Other object categories show only their highest-scoring instance.

Real TensorFlow.js COCO-SSD (MobileNet v2) inference runs on the visitor's device. This is a conventional object detector, not a vision-language model. It recognizes 80 common object categories and cannot guarantee correct labels. It does not infer occupation or identify a person. Up to 10 labels are displayed, with a minimum confidence of 65%. One whole-image pass and nine overlapping crop passes help detect smaller objects. Reported percentages are model scores, not a guarantee of correctness.

## Privacy

No backend, API key, analytics, image upload, or server-side image storage. Images are decoded and processed in the browser. Bundled model and library files are downloaded from GitHub Pages. GitHub may log visits for security. Your photo is only shared if you choose the native Share image action. No photos are committed to this repository.

## Development

Serve `docs/` using a static HTTP server. Run `node --test tests/*.test.mjs`. `node scripts/vendor.mjs` refreshes the pinned third-party assets. GitHub Pages serves the `docs/` folder on `main`.

## Credits

- TensorFlow.js 4.22.0 and COCO-SSD 2.2.3, Apache-2.0. Model: TensorFlow.js savedmodel/ssd_mobilenet_v2.
- Lucide 0.468.0, ISC.
- heic2any 0.0.4, MIT, with third-party HEIF decoding components distributed in its build.
- License texts are included alongside bundled files.

## Creator

[Instagram](https://www.instagram.com/sarforre/) · [Website](https://sarahforrestai.com/) · [LinkedIn](https://www.linkedin.com/in/sarforre/)
