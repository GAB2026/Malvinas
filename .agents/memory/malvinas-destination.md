---
name: Malvinas destination
description: User-selected geographic destination and scope of the coordinate change.
---

Use Monte Longdon as the destination for distance calculations, at latitude -51.6685797 and longitude -57.9807795, instead of Puerto Argentino.

**Why:** The user explicitly selected Monte Longdon and supplied these exact coordinates.

**How to apply:** Preserve this destination in future releases. The user explicitly corrected the scope: only change latitude and longitude; user-facing messages must continue saying "Islas Malvinas", not Monte Longdon. Do not alter the user's GPS, IP fallback, or manual location flow.

La descripción de la ubicación del usuario debe incluir localidad, provincia o jurisdicción superior y país, cuando el proveedor disponga de esos datos.

**Why:** El usuario pidió distinguir la localidad junto con la jurisdicción que la contiene y el país.

**How to apply:** Ampliar la etiqueta sin cambiar las coordenadas ni inventar divisiones administrativas que el proveedor no devuelva.
