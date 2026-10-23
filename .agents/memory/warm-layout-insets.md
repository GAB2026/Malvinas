---
name: Warm layout insets
description: Decision for keeping Warm controls clear of Android navigation areas across devices.
---

The main screen should preserve a minimum bottom margin plus `safe-area-inset-bottom` without relying on device- or Android-version-specific offsets. Give the duration choices their own clear space above the unpin reminder; do not repeat the pinning explanation above the choices.

**Why:** Android WebViews do not expose edge-to-edge and navigation insets consistently across OEMs and Android versions. The user subsequently asked to raise the duration choices and lower the unpin reminder on their phone, without covering other text.

**How to apply:** Keep the footer clear of system navigation while preserving `env(safe-area-inset-bottom)` support. Prefer changing spacing between the duration choices and reminder over per-model layout patches; inspect short displays for clipping.

Keep Warmie in portrait automatically without asking for permission, but do not change the phone-wide auto-rotate setting.

**Why:** The user wants auto-rotation disabled during Warmie use without an extra confirmation, while a regular app cannot silently rewrite the system-wide setting.

**How to apply:** Lock the Android Activity orientation, not the device setting. Recheck this decision if supporting large-screen devices where Android may disregard an app's orientation request.

Show the welcome/use notice every time Warmie is opened, not only on first installation or after an update.

**Why:** The user explicitly requested that subsequent openings look like the first opening, and removed the redundant pinning explanation from the main screen because it is covered in the welcome notice.

**How to apply:** Acknowledging “Entendido” applies only to the current opening. An idle app reopened from the background also needs the notice, but system pinning and billing dialogs must not cause an extra welcome screen during the same use.

The welcome window should start near the top and fit all approved paragraphs plus “Entendido” without scrolling on the user's phone at normal text size.

**Why:** The user reported that the low-positioned welcome window hid information and required scrolling. They confirmed the raised, compact layout in the direct APK installation and subsequently confirmed that, once Google Play actually updated to the intended build, it behaved the same as the APK. The initial discrepancy was resolved by receiving the update, not by another layout change.

**How to apply:** Use the available screen height, compact decorative spacing before reducing readability, and keep the acknowledgement visible. Retain a scroll fallback for unusually small displays or accessibility font enlargement rather than clipping warnings.