# Distancia Malvinas iOS

## Reconocimiento de llegada para iPhone

El proyecto incorpora la ilustración nueva aprobada por el usuario, con
«Mención honorífica» y «Orden del Libertador», sin la leyenda inferior.
Solo iOS utiliza esta variante; no se regeneraron los binarios Android.
En Puerto Argentino se muestra «Lugar: Puerto Argentino». En cualquier otro
punto de las Islas se omite completamente la línea de lugar. Fecha y hora
locales se conservan en pantalla y en la imagen compartida, sin texto de ejemplo.
Fuera de las Islas se mantiene el cálculo de distancia existente.

Las comprobaciones de TypeScript, lógica y renderizado web no sustituyen
la compilación firmada con Xcode ni las pruebas en un iPhone real.

## Estado

Proyecto Capacitor para iOS 15 o superior, destinado a iPhone.
Nombre para iPhone y App Store: **Distancia Malvinas iOS**.
Versión iOS **1.0.0**, compilación **1**, identificador `ar.malvinas.distancia`.
Está basada en las funciones de Android 1.2.10, pero su numeración es independiente.
Android conserva el nombre **Distancia a Las Malvinas**, la versión **1.2.10**
y el código de versión **23**.

La preparación del proyecto, el bundle web y las comprobaciones estáticas
se pueden realizar aquí. **Todavía no hay un IPA firmado ni una compilación
validada por Xcode.** No se debe afirmar que está aprobado para App Store.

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
Xcode 26.2, Node 22 y pnpm 10.26.1. No usa certificados, perfiles, secretos de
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
TestFlight ni App Store.** Tampoco ejecuta pruebas de GPS o de compartir.

## Compilar localmente con Xcode

Desde la raíz del repositorio:

```sh
pnpm install --frozen-lockfile
PORT=26085 pnpm --filter @workspace/malvinas run build:cap
pnpm --filter @workspace/malvinas run ios:sync
pnpm --filter @workspace/malvinas run ios:open
```

Se abre `ios/App/App.xcodeproj`; el proyecto usa Swift Package Manager,
no necesita CocoaPods. Dejar que Xcode resuelva las dependencias.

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
En Xcode: Product > Archive > Distribute App > App Store Connect.
Probar primero mediante TestFlight y luego enviar a revisión.
La revisión de Apple es independiente de Google Play; no garantiza aprobación.

Antes del envío se deben completar:

- Política de privacidad pública y accesible, revisada para iOS.
  Mantener alineados `public/privacy.html` y `docs/malvinas-privacy.html`;
  comprobar que la URL declarada sirva la versión actual y que los apartados
  específicos de Android se distingan correctamente del funcionamiento en iOS.
- Explicar la consulta a ipapi.co (IP), a Nominatim (coordenadas o ciudad para
  geocodificación) y a Google Fonts, además de los archivos locales.
- Confirmar un correo real de soporte y las URL públicas del propietario.
- Completar App Privacy con las prácticas reales, incluidas las de terceros.
  El manifiesto de APIs requerido no sustituye esas declaraciones.
- Capturas reales de iPhone, descripción, categoría, clasificación de edad,
  derechos de las imágenes y notas para el revisor.
- Verificar requisitos vigentes de SDK y privacidad en App Store Connect.

No hay certificados, claves privadas ni un equipo Apple inventado en el proyecto.
