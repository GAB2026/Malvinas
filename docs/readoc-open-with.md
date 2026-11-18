# ReaDoc: apertura de adjuntos en Android

## APK de prueba

- Versión: **1.0.3**, código **4**.
- Paquete: `com.funapp.readoc`.
- Salida: `generated-artifacts/readoc-v1.0.3-open-with.apk`.
- SHA-256: `f0bd254bac11bc115d46897f6c3231256a6cb9beaad4489676bb47ff49c5befa`.
- APK de depuración firmada, no una publicación en Google Play.

## Comportamiento

Android puede ofrecer ReaDoc al abrir o compartir un PDF, DOCX o XLSX.
Se usan `ACTION_VIEW` y `ACTION_SEND`, incluido `EXTRA_STREAM` o `ClipData`
para compartir. La actividad `singleTask` recibe nuevos adjuntos con la app
abierta; la suscripción del lector recupera el documento pendiente al arrancar.

Los proveedores pueden enviar `content://` con identificadores opacos y MIME
`application/octet-stream`. ReaDoc consulta el nombre y tamaño, y si no hay
metadatos intenta identificar el formato por el MIME concreto. No acepta enlaces
HTTP como documentos. Los formatos antiguos DOC y XLS no están admitidos.

Se aprovecha únicamente el acceso concedido por Android; no se solicita un permiso
persistente ni acceso general al almacenamiento. El original se abre en modo
lectura. Se crea una copia temporal privada con límite durante la transferencia,
se valida otra vez antes del visor y se elimina la copia al terminar o fallar.
Los adjuntos externos no se guardan automáticamente en Recientes.

Límites compartidos con el selector local:

- PDF y DOCX: 40 MiB.
- XLSX: 12 MiB, más los límites existentes de hojas, filas, columnas y celdas.
- Firma del contenido y estructura/metadatos ZIP de Office comprobados antes del
  renderizado. Los documentos protegidos, dañados o renombrados se rechazan.

No se añaden servidores, telemetría ni dependencias remotas para leer documentos.
El APK no declara permisos de Internet, almacenamiento ni acceso a archivos
multimedia. El único permiso declarado por las dependencias es el permiso privado
de receptores no exportados de la propia aplicación.

## Verificaciones realizadas

- `pnpm --filter @workspace/readoc test`: 13 pruebas aprobadas, incluidos
  documentos DOCX y XLSX, arranque con evento retenido, llegada de otro adjunto,
  eliminación de suscripciones, errores y limpieza de copias.
- `pnpm --filter @workspace/readoc typecheck`: aprobado.
- `PORT=5173 pnpm --filter @workspace/readoc build:cap` y
  `pnpm --filter @workspace/readoc cap:sync`: aprobados.
- Con Java 21 y SDK Android 35/36:
  `./gradlew :app:testDebugUnitTest :app:assembleDebug --no-daemon --console=plain`.
  Diez pruebas nativas de integración Robolectric aprobadas, además de la prueba
  unitaria de ejemplo ya existente.
- Las pruebas nativas usan un proveedor de contenido controlado y el
  `ContentResolver` Android: importación de solo lectura, consulta del documento
  pendiente, un nuevo intento, envío por stream/ClipData, proveedores sin
  metadatos, permisos vencidos, archivo ausente, tamaños desconocidos o falsos,
  archivos vacíos, formatos antiguos, MIME incompatible, identificadores
  reemplazados/liberados y ubicaciones no admitidas.
- Resolución del manifiesto Android para VIEW/SEND de los tres formatos y VIEW
  genérico con URI opaca; ausencia de resolución de enlaces HTTPS.
- `aapt dump badging`, `aapt dump permissions` y `apksigner verify` sobre el APK:
  versión, permisos y firma comprobados.
- Vista web reiniciada y comprobada visualmente; los visores y la selección
  interna conservan su interfaz.

No había teléfono ni emulador conectado. Las verificaciones de permisos y
proveedores son automatizadas, no una prueba realizada dentro de WhatsApp o Gmail.

## Uso en un teléfono

1. Instalar la APK de prueba.
2. Descargar el adjunto en WhatsApp/correo si todavía no está disponible localmente.
3. Elegir **Abrir con → ReaDoc**; si la app de origen solo muestra su propio visor,
   usar su opción de compartir o abrir desde Archivos.
4. Cuando Android lo ofrezca, seleccionar **Siempre** para el formato deseado.
   ReaDoc no puede imponerse como aplicación predeterminada.
5. Repetir con ReaDoc cerrada y luego abierta, para PDF, DOCX y XLSX.
6. Si caduca el permiso o desaparece el archivo, volver a abrirlo desde la app de
   origen o descargarlo a Archivos, tal como indica el mensaje de ReaDoc.
