---
name: Warm successful baseline
description: Release baseline to preserve when testing changes intended to increase device heating.
---

## Rule

Treat the signed Warmie 3.54.23 APK as the most successful release so far. Preserve it unchanged and use it as the control build for any future thermal-load experiment.

**Why:** The user explicitly identified this APK as the best-performing version. More aggressive CPU or GPU calculations can behave differently across Android devices and may reduce sustained heat by triggering throttling sooner.

**How to apply:** Make experimental heating changes only in a new version with a higher version code. Keep 3.54.23 available for direct temperature-rise, stability, battery, and throttling comparisons; never replace its APK with a newly built binary carrying the same filename or version.