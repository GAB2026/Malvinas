---
name: Warm layout insets
description: Decision for keeping Warm controls clear of Android navigation areas across devices.
---

The main screen should use a generous universal bottom margin plus `safe-area-inset-bottom` for duration controls instead of device- or Android-version-specific offsets.

**Why:** Android WebViews do not expose edge-to-edge and navigation insets consistently across OEMs and Android versions; a fixed minimum margin protects devices where the inset is missing or misreported.

**How to apply:** Keep the duration selector above the system navigation area while preserving `env(safe-area-inset-bottom)` support. Avoid reintroducing per-model layout patches.