---
name: Malvinas APK comparison
description: Cómo distinguir cambios reales del APK de diferencias causadas por el estado de permisos de Android.
---

Antes de afirmar que dos releases de Malvinas tienen distinto comportamiento GPS, comparar el árbol `assets/public`, el manifiesto, la firma y las clases nativas de los APK reales.

**Why:** Los APK 1.2.6 y 1.2.8 entregados al usuario tenían el bundle web y el manifiesto de permisos idénticos; las únicas diferencias eran la versión y el selector nativo de Instagram. Android puede mostrar un flujo distinto según el estado persistente del permiso y del servicio de ubicación.

**How to apply:** Reproducir el permiso desde un estado limpio o documentado. El diálogo genérico solo aparece cuando Android considera que debe pedir autorización; si el permiso ya fue concedido, rechazado o restaurado, la app pasa directamente al resultado de geolocalización o a su fallback.