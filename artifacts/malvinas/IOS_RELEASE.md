# Distancia Malvinas iOS

## Próxima actualización para App Store — 1.0.1 (build 4)

- La leyenda de compartir en iOS deja de repetir los kilómetros que ya aparecen
  en la imagen; conserva «Las Malvinas son Argentinas».
- La etiqueta de ubicación usa `subLocality` de Apple como localidad más precisa,
  cuando está disponible, seguida por ciudad, partido, provincia y país. Sin ese
  dato, conserva la localidad que devuelve Apple. La ubicación aproximada por IP
  no gana precisión que el proveedor no ofrece.
- Android conserva su texto, numeración y comportamiento actuales.
- GitHub Actions ya validó la compilación y las pruebas nativas en simulador.
- Codemagic terminó el flujo de firma, exportación y publicación desde
  `ios/malvinas-build-4` (commit `91270cf`). Confirmar que App Store Connect
  procesó la versión 1.0.1 (4) y añadirla al grupo interno de TestFlight.
- Codemagic ya completó la configuración de firma de una compilación anterior;
  no hace falta reutilizar el `.p12` externo cuya contraseña se desconoce.
- El flujo firmado de GitHub Actions sigue como alternativa; sus secretos Apple
  no están configurados.
- El archivo Xcode es la fuente de `1.0.1 (4)`; ningún contador del CI debe
  reemplazar el número de compilación.
- La prueba del simulador no sustituye un IPA firmado ni la prueba en un iPhone.

## Reconocimiento de llegada para iPhone

El proyecto incorpora la ilustración nueva aprobada por el usuario, con
«Mención honorífica» y «Orden del Libertador», sin la leyenda inferior.
Solo iOS utiliza esta variante; no se regeneraron los binarios Android.
También incorpora una recreación nueva de la bandera: tela blanca y letras negras
altas y estrechas. No es la fotografía del partido ni se presenta como tal.
La adaptación a retrato conserva todas las letras. No se incluyen las dos
fotografías antiguas en el paquete específico de iPhone.
En Puerto Argentino se muestra «Lugar: Puerto Argentino». En cualquier otro
punto de las Islas se omite completamente la línea de lugar. Fecha y hora
locales se conservan en pantalla y en la imagen compartida, sin texto de ejemplo.
Fuera de las Islas se mantiene el cálculo de distancia existente.

Las comprobaciones de TypeScript, lógica y renderizado web no sustituyen
la compilación firmada con Xcode ni las pruebas en un iPhone real.

## Estado

Proyecto Capacitor para iOS 15 o superior, destinado a iPhone.
Nombre para iPhone y App Store: **Distancia Malvinas iOS**.
Versión publicada confirmada por el usuario: **1.0.0**, build **3**.
Próxima actualización preparada: **1.0.1**, build **4**.
Identificador `ar.malvinas.distancia`.
Está basada en las funciones de Android 1.2.10, pero su numeración es independiente.
Android conserva su nombre, identidad y secuencia de versiones; no se generó
ni se actualizó un APK/AAB como parte de esta preparación de iPhone.

### Historial del primer envío a App Store — 10 de diciembre de 2026

El usuario confirmó el 12 de diciembre de 2026 que Apple ya publicó la versión
1.0.0. Los avisos y bloqueos siguientes describen el estado de ese primer envío,
no el estado actual de la app.

- El usuario confirmó que las pruebas de la versión para iPhone en un dispositivo
  real terminaron satisfactoriamente.
- El usuario autorizó enviar esta versión a revisión pública después de las pruebas.
  Esta autorización corresponde a este lanzamiento, no a versiones futuras.
- En App Store Connect, **Distancia a Malvinas**, versión 1.0, figura «En preparación
  para el envío». Apple aún no recibió la versión para revisión.
- App Store Connect bloquea el envío hasta completar: derechos del contenido en
  Información de la app, selección de la compilación probada, prácticas de privacidad,
  nivel de precio y URL de soporte para Español (España).
- La compilación 2 disponible en TestFlight es interna y no puede enviarse a clientes.
  Además, su versión es 1.0.0 y la ficha de App Store dice 1.0. Para el envío público,
  usar una compilación nueva con versión 1.0.0, build superior a 2 y exportación App Store.
- El usuario aclaró que la imagen de fondo fue generada por el asistente para
  evitar depender de autorización sobre una foto de terceros. No describirla como
  foto tomada por el usuario. Las fuentes Inter y Merriweather son recursos distintos
  y se distribuyen con licencia SIL Open Font License.
- La vista previa de App Privacy muestra ubicación exacta y aproximada, para
  funcionalidad de la app y vinculadas con la identidad. La captura muestra el
  botón «Publicar»; todavía hay que confirmar la clasificación y publicar esas
  respuestas. La URL de política configurada es la de Android/web
  (`malvinas-privacy.html`), no la política específica para iPhone.
- El usuario autorizó mostrar `gabengoa@gmail.com` en una página pública de soporte.
  La página está publicada y verificada en
  `https://gab2026.github.io/Malvinas/malvinas-support-ios.html`.
- La política específica para iPhone está publicada y verificada en
  `https://gab2026.github.io/Malvinas/malvinas-privacy-ios.html`. App Store Connect
  todavía muestra la URL de Android/web; reemplazarla por la dirección de iPhone.
- La página de App Store Connect mostró además avisos sobre la declaración de
  comerciante de la UE y el cuestionario actualizado por edades; revisar el primero
  si se ofrecerá la app en la UE y completar el segundo cuando Apple lo requiera.
  Los avisos sobre China solo aplican si se elige esa distribución.

La preparación del proyecto, el bundle web y las comprobaciones estáticas
se pueden realizar aquí. **El target App, incluido el plugin local de
geocodificación, ya compiló sin firma con Xcode 26.2 para simulador.**
Las pruebas nativas XCTest pasaron en el simulador (Xcode 26.2, iPhone 17 Pro).
El alcance y la evidencia de esas pruebas están en
[`docs/malvinas-ios-validation.md`](../../docs/malvinas-ios-validation.md).
La prueba física reportada por el usuario y la prueba del simulador son verificaciones
distintas. La app todavía no está aprobada ni publicada en App Store.

### Validación nativa — 26 de noviembre de 2026

- [Ejecución correcta de Xcode](https://github.com/GAB2026/Malvinas/actions/runs/45838645200).
- Pasaron instalación con lockfile, TypeScript, compilación web específica,
  sincronización iOS, compilación nativa y comprobación de identidad.
- El nuevo plugin Swift de geocodificación y el controlador registrado en el
  storyboard quedaron incluidos en la compilación.
- Se generó `malvinas-ios-1.0.0-simulator-arm64`, descargable desde esa ejecución.
  Contiene una app para el simulador, no un IPA instalable en un iPhone.
- El primer intento no consiguió servidor ARM64 por falta de capacidad de GitHub.
  El reintento usó un servidor Intel para compilar el destino ARM64.
- Esto comprueba compilación y empaquetado, no comunicación del plugin en ejecución,
  permisos GPS, exactitud de ubicación ni el panel de compartir.
- No se ejecutó la compilación Android ni se publicó la política o un envío a Apple.

### Actualización de ubicación y privacidad — 26 de noviembre de 2026

- iPhone usa el servicio nativo de Apple para geocodificar coordenadas y buscar
  localidades; no utiliza el servidor público de Nominatim.
- Conserva GPS → ubicación aproximada por IP → ingreso manual. La alternativa IP
  usa GeoJS por HTTPS, sin cuenta, clave ni contratación de un plan. Se revisaron
  sus términos públicos: https://www.geojs.io/tos/ y privacidad:
  https://www.geojs.io/privacy/ . No se garantiza disponibilidad ni exactitud.
- Las fuentes Inter y Merriweather se incluyen localmente con sus licencias OFL.
  No hay consultas a Google Fonts en la compilación iOS.
- `CLGeocoder` conserva compatibilidad con iOS 15–25 y sigue disponible, aunque
  está marcado como deprecado, en iOS 26. Su integración y el plugin local requieren
  pruebas nativas y en dispositivo. La compilación de Xcode y las pruebas en
  simulador pasaron; el chequeo TypeScript por sí solo no verifica Swift.
- La política de iPhone está en `public/privacy-ios.html` y
  `docs/malvinas-privacy-ios.html`. La compilación iOS también la sirve como
  `privacy.html`. **No se publicó en GitHub Pages ni se modificó App Store Connect.**
- La política Android/web original no se cambió. Sus servicios y las cuestiones
  pendientes de esa edición no se consideran resueltos por estos cambios de iOS.

## Funciones conservadas

- Destino Monte Longdon: -51.6685797, -57.9807795.
- Los mensajes siguen diciendo “Islas Malvinas”.
- Ubicación GPS en primer plano; si falla, ubicación aproximada por IP y
  formulario manual. Sin ubicación en segundo plano.
- Imagen de historia 9:16 y exportación para Feed 4:5 sin recortar la historia.
- iOS usa su panel de compartir; no los identificadores de paquetes Android.
  La presencia y las opciones de WhatsApp, Instagram y TikTok dependen de sus
  extensiones instaladas. No se garantiza publicación directa en una red social.
- No se requieren permisos de Fotos: se comparte un archivo temporal local.
  El archivo se elimina al cerrar el panel.

## Preparación en una Mac

Requisitos: macOS, Xcode 26 o superior, Node compatible con Capacitor 8 y pnpm.
Conservar la estructura del monorepo al transferirlo; no copiar solamente la
carpeta ios: Swift Package Manager referencia dependencias de node_modules.

## Compilación de simulador en GitHub

El workflow **Malvinas iOS - Simulador sin firma** usa un servidor macOS con
Xcode 26.2 en `macos-15-intel`, Node 22 y pnpm 10.26.1. El servidor Intel
compila para el simulador ARM64; el archivo sigue destinado a Mac Apple Silicon.
No usa certificados, perfiles, secretos de
Apple ni publica releases. No ejecuta el workflow de Android.

En GitHub, abrir **Actions**, elegir ese workflow y consultar su ejecución.
Cuando esté en la rama predeterminada también se puede iniciar con
**Run workflow**. Se ejecuta automáticamente en la rama `ios-simulator-ci`
y ante cambios relevantes en main o pull requests.

Si termina correctamente, descargar el artefacto
`malvinas-ios-1.0.0-simulator-arm64`. Contiene la app comprimida para un
simulador en Mac Apple Silicon, las instrucciones y el log de Xcode.
Los resultados se conservan 14 días. Si falla, revisar el log del paso y el
diagnóstico descargable; la existencia de un artefacto no implica éxito.

**No es un IPA para instalar en un iPhone, no está firmado y no se envía a
TestFlight ni App Store.** Después de empaquetar, el workflow ejecuta las pruebas
XCTest de GPS concedido/denegado, puente Swift, ingreso manual, llegada y panel
de compartir. Revisar también ese resultado: un ZIP puede existir aunque una
prueba haya fallado. No sustituye la prueba física de precisión reducida ni de
las extensiones de WhatsApp, Instagram o TikTok.

## Compilar localmente con Xcode

Desde la raíz del repositorio:

```sh
pnpm install --frozen-lockfile
PORT=26085 pnpm --filter @workspace/malvinas run build:ios
pnpm --filter @workspace/malvinas run ios:sync
pnpm --filter @workspace/malvinas run ios:open
```

Se abre `ios/App/App.xcodeproj`; el proyecto usa Swift Package Manager,
no necesita CocoaPods. Dejar que Xcode resuelva las dependencias.

Usar siempre `build:ios`, no `build:cap`, para preparar el contenido de iPhone.
`ios:sync` comprueba la marca de compilación, las imágenes, las fuentes locales
y la política antes de copiar recursos. Se detiene ante un bundle genérico.

En el target App, sección Signing & Capabilities:

1. Elegir el equipo de Apple Developer del propietario.
2. Habilitar la firma automática.
3. Confirmar que el equipo puede registrar `ar.malvinas.distancia`.
   Si no está disponible, detener el envío y elegir un identificador exclusivo
   para iOS con el propietario. No cambiar el applicationId de Android.
4. Conectar un iPhone, elegirlo como destino y ejecutar.

## Prueba obligatoria antes de distribuir

- Primer inicio: conceder GPS, comprobar la distancia y generar una imagen.
- Denegar GPS: comprobar IP o ingreso manual sin cierre de la aplicación.
- Probar Ubicación exacta desactivada, una búsqueda por localidad y una búsqueda
  sin resultados. Verificar que Apple devuelva los niveles administrativos
  disponibles y que no se invente un partido cuando el proveedor no lo informa.
- Probar con Localización global desactivada y sin conexión.
- Reabrir desde segundo plano y comprobar botones/estado.
- Compartir historia 9:16 e imagen Feed 4:5 con cada app instalada.
- Cancelar el panel, volver a compartir y verificar que no haya errores.
- Revisar notch, Dynamic Island e indicador de inicio en un iPhone pequeño.
- Comprobar “Islas Malvinas” en pantalla y en la imagen compartida.

## App Store Connect y TestFlight

Hace falta una membresía Apple Developer habilitada para distribuir.
Crear el registro en App Store Connect con el identificador indicado y el nombre
**Distancia Malvinas iOS** (sujeto a disponibilidad del nombre en Apple).
Como el propietario solo tiene iPhone, se preparó `codemagic.yaml` para Codemagic,
con un flujo manual de iOS que crea un IPA firmado
para App Store y TestFlight. Usa Node 22 y Xcode 26.2 y no tiene triggers
automáticos: cada compilación se inicia manualmente. Incluye una etapa
`publishing.app_store_connect` que sube el IPA a App Store Connect (ver
«Envío interno aprobado»).

El usuario confirmó que no tiene cuenta de Codemagic y aprobó preparar GitHub
Actions como alternativa para build 4. Esa ruta usa el flujo descrito abajo.

Antes de iniciar el flujo, hay que añadir el repositorio a Codemagic, crear una
clave de App Store Connect desde Users and Access > Integrations > App Store
Connect API y guardarla directamente en la integración Developer Portal de
Codemagic. No enviar el archivo `.p8` por chat, correo ni repositorio.
Después, en Codemagic, crear un certificado Apple Distribution y obtener un
perfil App Store para `ar.malvinas.distancia`; usar sus referencias de firma
configuradas en Code signing identities. La clave y la firma se mantienen en
Codemagic, no en GitHub ni en Replit. No revocar certificados existentes.

El plan individual de Codemagic incluye 500 minutos de Mac M2 por mes; el uso
excedente cuesta USD 0,095 por minuto si se habilita la facturación. No habilitar
la facturación para este flujo. Consultar siempre los precios vigentes antes de
iniciar builds.

Iniciar el flujo genera el IPA **y lo sube** a App Store Connect. Por eso cada
ejecución manual requiere aprobación explícita del usuario.
La revisión de Apple es independiente de Google Play; no garantiza aprobación.

### Alternativa aprobada: GitHub Actions

El flujo `.github/workflows/build-malvinas-ios-signed.yml` compila en un runner
macOS, firma el IPA con certificado y perfil de Apple, y guarda el IPA como
artefacto de GitHub Actions. No requiere una cuenta personal de GitHub para que
la conexión de Replit lance el flujo.

Antes de ejecutarlo deben configurarse estos secretos en el repositorio:

- `IOS_CERTIFICATE_P12_BASE64`: certificado Apple Distribution `.p12` codificado
  en Base64.
- `IOS_CERTIFICATE_PASSWORD`: contraseña del `.p12`.
- `IOS_PROVISIONING_PROFILE_BASE64`: perfil App Store codificado en Base64.
- `APPLE_TEAM_ID`: identificador del equipo Apple.
- `ASC_API_KEY_ID`, `ASC_API_ISSUER_ID` y `ASC_API_PRIVATE_KEY_BASE64`: clave API
  de App Store Connect, necesaria solo para cargar el IPA.

La opción `upload_to_app_store_connect` está desactivada por defecto. Al
activarla, Fastlane carga el build a App Store Connect sin enviarlo a revisión
ni asignarlo a un grupo de testers. Apple debe procesarlo antes de agregarlo a
un grupo interno de TestFlight. El flujo verifica que el IPA sea la versión
1.0.1, build 4, y no modifica Android.

Todavía no hay secretos de firma Apple configurados; el flujo no puede generar
un IPA hasta que estén disponibles. No guardar certificados, perfiles ni claves
privadas en el repositorio.

### Compilación interna de TestFlight

El usuario autorizó subir una compilación a App Store Connect para pruebas
internas por TestFlight. La compilación 2 fue exportada con
`testFlightInternalTestingOnly: true`; Apple indica que estos builds solo se pueden
añadir a grupos internos y no se pueden enviar a clientes.

La compilación 3 de la versión 1.0.0 fue la que se envió a revisión pública y Apple
la aprobó. La siguiente actualización es la versión 1.0.1, build 4. Su firma y
carga a App Store Connect no la envían automáticamente a revisión ni la asignan
a un grupo de TestFlight.

Guías del proveedor: [compilar Ionic/Capacitor](https://docs.codemagic.io/yaml-quick-start/building-an-ionic-app/),
[firma iOS](https://docs.codemagic.io/yaml-code-signing/signing-ios/) y
[precios](https://docs.codemagic.io/billing/pricing/).

La compilación no se sube automáticamente desde este repositorio. No activar
la distribución TestFlight hasta revisar la ficha, App Privacy, la política
pública y las pruebas del paquete. El usuario deberá aprobar explícitamente
cualquier envío o distribución.

Antes del envío se deben completar:

- Publicar la política específica de iPhone desde `docs/malvinas-privacy-ios.html`
  ya se completó. La URL pública está verificada; actualizar App Store Connect para
  usarla, no la URL de Android. Mantener alineadas las dos copias de iOS.
- Explicar la geocodificación de Apple, GeoJS/Cloudflare para IP y los archivos locales.
- El contacto `gabengoa@gmail.com` ya fue autorizado para soporte público. La página
  está publicada y verificada en `https://gab2026.github.io/Malvinas/malvinas-support-ios.html`.
- Completar App Privacy con las prácticas reales, incluidas las de terceros.
  El manifiesto de APIs requerido no sustituye esas declaraciones.
- Revalidar las categorías de ubicación y el vínculo con la identidad con los
  proveedores definitivos. No reutilizar automáticamente las respuestas anteriores,
  ni marcar «no recopilamos datos» solo porque el cálculo es local.
- Capturas reales de iPhone, descripción, categoría, clasificación de edad,
  derechos de las imágenes y notas para el revisor.
- Verificar requisitos vigentes de SDK y privacidad en App Store Connect.

No hay certificados, claves privadas ni un equipo Apple inventado en el proyecto.
