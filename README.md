# Label Something

A phone-friendly, static photo-labeling experiment by Sarah Forrest.

## Use

Tap the plus to add a photo, optionally turn on confidence scores, and download a PNG. Glass labels have no connector lines or nodes. Tags can be dragged. Original photos are not modified. Exports are capped at 2400 pixels on the longest side for mobile reliability.

## Detection and limits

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
