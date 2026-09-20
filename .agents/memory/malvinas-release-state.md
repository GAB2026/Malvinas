---
name: Malvinas release state
description: Estado actual de publicación de Distancia a Las Malvinas en Play Console
---

## Estado al 20/09/2026

### Estado de Google Play
El acceso a producción está concedido. Google Play ya tiene registrado el `versionCode 21`, por lo que cualquier lanzamiento posterior debe usar un código superior.

**Why:** Play Console rechazó un nuevo intento de subir 1.2.8 porque el código 21 ya había sido utilizado en una versión anterior.

**How to apply:** Antes de generar o subir cualquier AAB nueva, confirmar el mayor versionCode registrado en Play Console y usar uno estrictamente superior.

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
