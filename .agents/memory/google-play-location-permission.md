---
name: Google Play location permission
description: Minimum-scope location policy and deadlines for Android apps on Google Play.
---

Google Play's location policy announcement says enforcement begins January 27, 2027. Apps requesting `ACCESS_FINE_LOCATION` must submit a Play Console declaration explaining why coarse location or the Android location button is insufficient. For apps targeting Android 17 / API 37 or later, one-time or infrequent location requests must use the Android location button for transactional access.

**Why:** Google requires the minimum location scope necessary for an app's core functionality and may reject apps that use precise location without a reviewed declaration.

**How to apply:** Before January 27, 2027, review each Android app's fine-location permission and complete its Play Console declaration or remove the permission. Before targeting API 37+, assess whether infrequent location flows need the system location button. For Malvinas, preserve the user's existing GPS/IP/manual flow unless they approve a policy-driven change.
