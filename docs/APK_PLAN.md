# Android preview

[Download the build artifact](https://github.com/Arpit-Agnihotri-15/DVLarpers/actions/runs/50478899938) while retained by Actions. Unzip and verify the APK SHA-256 against `48ba4b8179632589c5ac99699eddab5e352fc16a7c11ee3c65cbed16d274df9b` for that run only.

The bilingual launcher opens Sanjaya in the Android browser. The browser owns permissions, cookies, audio and model downloads. An initial network connection is required. The build uses a temporary signing key. Later builds may require uninstalling the preview.

Before distribution, test on physical phones with TalkBack. Verify each shortcut, Back navigation, denied permissions, speech interruption, background camera shutdown and offline recovery. Use durable release signing for upgrades. This preview has no embedded native inference or Play Store release.
