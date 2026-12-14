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

El usuario había elegido Codemagic con el plan personal gratuito porque solo dispone de iPhone, pero confirmó que no tiene cuenta de Codemagic ni una cuenta personal de GitHub. Para el build 4 aprobó preparar una alternativa firmada en GitHub Actions. La integración de GitHub de Replit ya puede subir ramas y disparar workflows; el flujo firmado requiere que se configuren materiales de firma de Apple.

**Why:** El usuario pidió evitar depender de una cuenta de Codemagic y autorizó continuar con la conexión de GitHub ya disponible en Replit.

**How to apply:** Usar la integración de GitHub de Replit para gestionar el repositorio y lanzar Actions; no indicar al usuario que inicie sesión en GitHub para esos pasos. Mantener la compilación separada de la subida: no cargar builds a App Store Connect ni distribuir por TestFlight sin aprobación explícita. No pedir ni guardar claves privadas, certificados o contraseñas en el chat o el repositorio; utilizar un flujo seguro para configurar la firma.
