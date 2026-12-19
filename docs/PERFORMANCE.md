# Browser performance and recognition checks

## Method

Run a production build, launch npm run start -- -p 3180 and run node scripts/benchmark.cjs in another terminal. The same local Chrome setup at 390 × 844 uses a canvas camera with public/scene.jpg, then the sample still scene and public/label.png. Times start before clicking Start camera or Analyze photo. They end at the first box or result. The live screen can begin loading before the click. The still detector is warm from the live test. Speech synthesis is stubbed.

| Interaction | Previous build 44e0adb | During optimization |
|---|---:|---:|
| Live first start | 7084 ms | 4722 ms |
| Live repeat start | 5097 ms | 866 ms |
| Still after live | 3081 ms | 411 ms |
| First label | 1943 ms | 1394 ms |
| Repeat label | 1414 ms | 946 ms |

These are individual observations, not percentile estimates. Another baseline run during simultaneous benchmarks took 19778 ms to show the first box. Device load, model caching, network and camera permission can dominate startup. Measure on the target phone before making latency commitments.

## Accuracy boundaries

The [public YOLOX release](https://github.com/Megvii-BaseDetection/YOLOX/releases/tag/0.1.1rc0) supplies the pretrained Nano and S weights. No training data was collected. Nano and Tiny both confirmed the chair, bottle, cup and dining table in the sample and three people in a separate image after matching mirrored detections. These checks do not establish relative accuracy across categories. Nano reduces download and inference work. Small objects may benefit from a closer still in Detailed mode.

Review tests/live.spec.ts for repeat suppression, shifted position, permission and release checks. Tests/upgrades.spec.ts covers Pocket text, a rotated inverted code, chat consent, narrow screens, uniform input and detailed mode. OCR has separate tiny screenshot tests. For a release evaluation, use unseen indoor photos with consent, annotate visible objects and transcription independently, and report missed and incorrect labels separately from speed.

## Mobile release browser check

The deployed site for b746f04 was checked with the same script in desktop Chrome at a mobile viewport. The simulated camera returned chair, dining table, bottle and cup in 5,094 ms on first use and 927 ms on the second start. The still result took 1,536 ms. The label took 5,301 ms on first use and 933 ms on repeat. Both transcriptions read “MANGO JUICE” and “250 ml”. These single observations include startup and asset loading. They cannot predict native phone latency or population accuracy.

[Android emulator checks](https://github.com/Arpit-Agnihotri-15/DVLarpers/actions/runs/50482970292) exercised the sample image, OCR, QR and live start, frame processing and stop on an Android 14 x86-64 debug build. The [web workflow](https://github.com/Arpit-Agnihotri-15/DVLarpers/actions/runs/50483174141) passed 29 tests.
