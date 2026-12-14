---
name: Malvinas iPhone distribution
description: User-selected distribution route for the iPhone adaptation.
---

El usuario confirmó el 12 de diciembre de 2026 que Apple ya publicó la app para iPhone.

**Why:** La primera publicación en App Store terminó; las siguientes modificaciones pertenecen a actualizaciones de una app ya publicada.

**How to apply:** No describir la app como pendiente de publicación. Preparar cada cambio posterior con una versión y compilación iOS nuevas, sin alterar por defecto la secuencia Android.

La adaptación de Distancia a Las Malvinas para iPhone debe ser una app para publicar en App Store, no solamente una web para Safari.

**Why:** El usuario eligió explícitamente “Como app para publicar en App Store” al consultar cómo distribuirla.

**How to apply:** Continuar hacia compilación iOS, firma, TestFlight y revisión de Apple. No presentar una web instalada desde Safari como cumplimiento de este pedido ni confundir un proyecto Xcode preparado con una app compilada o aprobada.

La edición iOS debe tener una denominación y numeración de versión diferenciadas de Android.

**Why:** El usuario pidió cambiar el número de versión y la denominación para que no se confunda con la de Android.

**How to apply:** Mantener la identificación y la secuencia de versiones de iPhone separadas; no renombrar ni renumerar Android al preparar una edición iOS.

La revisión de servicios y privacidad para iPhone no autoriza a trasladar los cambios ni las conclusiones a Android.

**Why:** Se eligió resolver la geocodificación de iPhone con el servicio nativo de Apple para evitar que el envío a App Store dependa de cumplir las condiciones del servidor público de Nominatim. Los proveedores anteriores de Android/web quedaron fuera de este cambio.

**How to apply:** Evaluar y describir cada edición por los servicios que realmente usa. No afirmar que la revisión de iOS saneó las condiciones o la declaración de privacidad de Android.

La cuenta Codemagic de Malvinas está disponible y ya tiene la firma iOS y la integración de App Store Connect configuradas. Codemagic es la ruta preferida para compilar y subir futuras versiones iOS; el flujo firmado de GitHub Actions es una alternativa y todavía requiere sus propios secretos.

**Why:** El usuario mostró una compilación completada en Codemagic que configuró la firma, aplicó el perfil de App Store, exportó el IPA y ejecutó la etapa de publicación.

**How to apply:** Preferir el flujo `codemagic.yaml` para futuras compilaciones iOS. Su publicación carga a App Store Connect pero no asigna automáticamente testers; añadir la compilación al grupo interno después del procesamiento de Apple. No depender de un `.p12` externo cuya contraseña se desconoce ni revocar certificados existentes sin autorización explícita.
