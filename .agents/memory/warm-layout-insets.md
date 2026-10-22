---
name: Warm layout insets
description: Decision for keeping Warm controls clear of Android navigation areas across devices.
---

The main screen should preserve a minimum bottom margin plus `safe-area-inset-bottom` without relying on device- or Android-version-specific offsets. Give the duration choices their own clear space above the unpin reminder, with the short explanation for pinning above the choices.

**Why:** Android WebViews do not expose edge-to-edge and navigation insets consistently across OEMs and Android versions. The user subsequently asked to raise the duration choices and lower the unpin reminder on their phone, without covering other text.

**How to apply:** Keep the footer clear of system navigation while preserving `env(safe-area-inset-bottom)` support. Prefer changing spacing between the duration choices and reminder over per-model layout patches; inspect short displays for clipping.

Keep Warmie in portrait automatically without asking for permission, but do not change the phone-wide auto-rotate setting.

**Why:** The user wants auto-rotation disabled during Warmie use without an extra confirmation, while a regular app cannot silently rewrite the system-wide setting.

**How to apply:** Lock the Android Activity orientation, not the device setting. Recheck this decision if supporting large-screen devices where Android may disregard an app's orientation request.