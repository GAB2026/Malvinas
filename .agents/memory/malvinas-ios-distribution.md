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

El usuario eligió Codemagic con el plan personal gratuito para compilar iOS porque solo dispone de iPhone. No habilitar facturación ni publicar en TestFlight sin aprobación explícita.

**Why:** Xcode Cloud requiere una Mac para configurar el primer flujo; el usuario prefiere un servicio remoto y aprobó Codemagic usando el plan gratuito.

**How to apply:** Mantener la compilación manual y separada de la distribución. El usuario debe conectar el repositorio y configurar la clave/firma de Apple directamente en Codemagic; nunca pedirlas por chat ni guardarlas en el repositorio.
