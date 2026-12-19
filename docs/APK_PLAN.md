# Sanjaya for Android 3.0

Install the signed **Sanjaya-3.0.apk** on Android 8.0 or later. The app identifier is `app.dvlarpers.sanjaya.mobile`. The older preview has a separate identifier. It can remain installed, so look for the home screen that says **On this phone**. The AAB is a publishing artifact.

## First use

1. Open **Describe a photo** and choose **Try sample**. Listen for common objects and their horizontal positions in the image.
2. Open **Read text** and try the sample label. The Hindi toggle switches the interface and selects the Devanagari recognizer. Install a matching device voice if unavailable.
3. **Scan a code** displays the first readable code. Check the destination yourself. The app never follows a scanned link automatically.
4. Choose **Live detection** and **Start camera** in a controlled room. Allow the camera only when you want it. Results can lag or miss objects. The time shown is processing time for a sampled frame. Stop the camera before moving.
5. The browser button opens Sanjaya online for document reading, account settings, questions, personal labels and simulated SOS. The Android app does not transfer photos or results to the website.

The package includes CameraX, YOLOX Nano, ONNX Runtime and ML Kit recognition models. Camera and gallery processing run on the phone. The APK has no Internet permission. The Android speech engine and system document picker can have separate network behavior. Use an offline voice and local files for private material.

## Build and validation

The [workflow](../.github/workflows/android.yml) uses JDK 17, Gradle 8.10.2 and Android SDK 35. Run `bash android/build.sh` from the checkout with Gradle on PATH. The script checks the model digest and assembles release APK, bundle and debug test builds. CI runs [the emulator checks](../android/smoke.sh) against the debug build.

Production signing happens outside CI. Keep the private signing key and its credential out of the repository. Future updates must use the same certificate and a higher version code. The APK verifier in [Sign.java](../android/Sign.java) checks v2 and v3 and compares the embedded signer against the supplied certificate.

## Before wider distribution

Test a physical phone with TalkBack, denied camera access, airplane mode, Hindi speech, large fonts and screen rotation. Test a long session on a low-memory phone, verify battery drain, confirm camera shutdown when backgrounded and check signed upgrades. Verify store requirements separately before distribution. No hazard detection, navigation or emergency dispatch is provided.
