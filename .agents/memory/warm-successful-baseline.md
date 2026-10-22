---
name: Warm successful baseline
description: Release baseline to preserve when testing changes intended to increase device heating.
---

## Rule

Treat the signed Warmie 3.54.23 APK as the most successful release so far. Preserve it unchanged and use it as the control build for any future thermal-load experiment.

**Why:** The user explicitly identified this APK as the best-performing version. More aggressive CPU or GPU calculations can behave differently across Android devices and may reduce sustained heat by triggering throttling sooner.

**How to apply:** Make experimental heating changes only in a new version with a higher version code. Keep 3.54.23 available for direct temperature-rise, stability, battery, and throttling comparisons; never replace its APK with a newly built binary carrying the same filename or version.

## Device feedback after restoring the welcome screen

The user reported less perceived heat with 3.54.29 than with 3.54.28. This is not yet a measured temperature comparison.

**Why:** Identical calculation code does not establish that the native workload started successfully or that the phone sustained the same load.

**How to apply:** Use the actual 3.54.28 APK as the comparison for this report. Check runtime workload activation and comparable starting conditions before attributing the difference to the welcome screen or changing the heating algorithm.