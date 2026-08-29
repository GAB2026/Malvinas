---
name: Malvinas release state
description: Estado actual de publicación de Distancia a Las Malvinas en Play Console
---

## Estado al 29/08/2026

### versionCode actual en repo
- `versionCode 20`, `versionName "1.2.7"` — flujo de compartir Instagram mediante selector implícito de Android

### Flujo restante para producción
1. Google aprueba → aparece link de opt-in en Play Console → Prueba cerrada → Testers
2. Conseguir 12 testers activos durante 14 días corridos
3. Recién entonces se habilita "Solicitar acceso a producción"

### App ID
`ar.malvinas.distancia`

### Imagen de fondo actual
`artifacts/malvinas/src/assets/default-bg.jpg` — foto real del cartel "LAS MALVINAS SON ARGENTINAS" sobre pasto, retrato 572×1024, cartel en la mitad inferior.

### Regla importante
Cada push que dispara un build en CI **debe tener el versionCode incrementado** en `artifacts/malvinas/android/app/build.gradle` ANTES del commit. Play Console rechaza versionCodes repetidos o menores al último subido.

**Why:** ya perdimos builds por olvidar incrementar el code antes de pushear.

### Ubicación cuando se rechaza el permiso
Si el usuario elige **No permitir**, la app continúa con ubicación aproximada por IP. Si el permiso fue concedido pero el interruptor global de Ubicación está apagado, se abren los ajustes del sistema y se reintenta al regresar.

**Why:** Android no permite a una app normal activar silenciosamente el interruptor global; el rechazo explícito del permiso sí debe permitir continuar sin llevar al usuario a Ajustes.
