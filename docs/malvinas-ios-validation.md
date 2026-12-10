# Validación de Malvinas iOS antes de TestFlight

Fecha: 26 de noviembre de 2026. Edición iPhone 1.0.0 (1).

## Qué significa cada comprobación

- TypeScript y pruebas de lógica: verifican el código compartido y sus contratos,
  no compilan Swift.
- `build:ios` y después `ios:sync`: preparan recursos y dependencias nativas.
  No demuestran que el proyecto compile en Xcode.
- `xcodebuild build`: compila Swift, storyboard y dependencias del target App
  para el SDK de simulador; no comprueba el funcionamiento de los permisos.
- `IOSValidation`: pruebas XCTest alojadas en la app real, con WKWebView,
  registro local de plugins y recursos de producción. No son pruebas de Safari.
- iPhone real: necesario para validar precisión reducida, comportamiento del
  hardware y las extensiones de compartir de aplicaciones instaladas.

## Comprobaciones locales

Pasaron TypeScript, las 19 pruebas de contratos iOS/datos/etiquetas/privacidad, los casos de
llegada en islas principales y exteriores y el verificador del bundle iOS.
Se ejecutó `build:ios` **antes** de `ios:sync`.

Se revisó que `LocalGeocoderPlugin.swift` esté en Sources, que `Main.storyboard`
instancie `LocalBridgeViewController` y que su registro use `LocalGeocoder`,
el mismo nombre que `src/lib/ios-location.ts`. La prueba nativa debe confirmar
esta cadena; la inspección de archivos por sí sola no basta.

Correcciones limitadas a iPhone:

- La etiqueta de GPS ya no promete precisión exacta cuando iOS puede entregar
  una ubicación reducida.
- Se conserva el flujo original de la pantalla principal: el formulario manual
  aparece únicamente cuando fallan GPS e IP (sin botones extra en la interfaz).
- Las coordenadas manuales rechazan números incompletos como `51abc`.
- El error de Apple `geocodeFoundNoResult` se devuelve como `not-found` para
  mostrar «No se encontró esa ciudad», no un error genérico de conexión.
- Los errores por demasiadas búsquedas seguidas, demora o app en segundo plano
  conservan sus instrucciones de reintento en la interfaz.

No se modificó el proyecto Android ni se generó APK/AAB.

## Pruebas nativas y evidencia

El workflow `.github/workflows/build-malvinas-ios-simulator.yml` utiliza
Xcode 26.2. Conserva el log de compilación, los resultados `.xcresult` y una
captura del simulador, incluso cuando una prueba falla.

Las pruebas `ios/Tests/IOSValidation.swift` verifican:

1. El controlador real del storyboard y la disponibilidad del plugin local.
2. GPS concedido con coordenadas simuladas de Buenos Aires.
3. GPS denegado mediante el permiso del simulador y su error nativo específico.
4. Rechazos de coordenadas/búsquedas inválidas a través del puente JavaScript–Swift.
5. Búsqueda por localidad con el servicio real de Apple y ausencia de resultados.
6. Ingreso de coordenadas con coma decimal y rechazo de números incompletos.
7. Llegada en Puerto Argentino, Gran Malvina y Beauchêne; la línea de lugar se
   muestra solamente para Puerto Argentino.
8. Generación de historia 1080×1920 y Feed 1080×1350 por los manejadores reales,
   apertura de `UIActivityViewController`, cancelación y eliminación del archivo.
9. Regreso a ingreso manual cuando GPS está denegado e IP no está disponible.
   En este último caso se inyecta exclusivamente el fallo de red de GeoJS.

Una ejecución verde requiere que también pasen los pasos XCTest. No basta
con encontrar un ZIP de App.app: se empaqueta antes de las pruebas.
Los casos que dependen de Apple requieren acceso a su servicio; no se sustituyen
sus respuestas por datos de ejemplo para conseguir un resultado verde.

**Resultado de ejecución:** aprobado el 26/11/2026 en GitHub Actions
([ejecución 45842240448](https://github.com/GAB2026/Malvinas/actions/runs/45842240448),
commit `732d4198`, rama aislada `ios-validation/pre-testflight`).

- Entorno: Xcode 26.2, SDK iPhoneSimulator 26.2, simulador iPhone 17 Pro (arm64),
  sin firma.
- `** BUILD SUCCEEDED **` y `** TEST BUILD SUCCEEDED **`.
- `testGrantedGPS`: aprobado (7,5 s), con permiso de ubicación concedido.
- `testDeniedManualArrivalAndShare`: aprobado (14,6 s), con permiso revocado,
  búsqueda/coordenadas manuales, llegadas a islas y compartir 9:16/4:5.
- 0 fallos. Artefacto conservado: `malvinas-ios-1.0.0-simulator-arm64`.

**Repetición tras la revisión (10/12/2026):** con el runner ARM64 `macos-15`
y el botón «Cancelar» del ingreso manual, la
[ejecución 48550847093](https://github.com/GAB2026/Malvinas/actions/runs/48550847093)
(commit `4a56d1dc`) aprobó ambas pruebas en iPhone 17 Pro simulado (12,1 s y
18,0 s). El primer intento falló porque el servicio de geocodificación de Apple
respondió «no encontrado» para «Buenos Aires, Argentina» en 57 ms; el reintento
sin cambios pasó. Esa prueba depende de la red de Apple y puede fallar de forma
intermitente.

**Ajuste del flujo manual (10/12/2026):** a pedido del usuario se quitaron los
botones extra («Ingresar ubicación manualmente» y «Cancelar») de `App.tsx` para
conservar la pantalla y el flujo originales (GPS → IP → formulario manual solo
cuando ambos fallan). Se actualizó `IOSValidation.swift` para abrir el
formulario manual mediante el respaldo real de GPS denegado + IP no disponible.
Pasaron localmente TypeScript, las pruebas de `ios-location.test.mjs`,
`build:ios` y `ios:sync`. La ejecución de simulador en GitHub Actions
([ejecución 48567372332](https://github.com/GAB2026/Malvinas/actions/runs/48567372332),
commit `b6106df7`) quedó en cola por falta de capacidad temporal de los
servidores `macos-15`; conviene verificar su resultado cuando GitHub la ejecute.

Este resultado valida compilación nativa, registro del plugin y comunicación
Swift–JavaScript en el simulador. No valida firma, TestFlight ni los puntos de
la sección siguiente.

## Qué sigue requiriendo iPhone real

No se debe presentar la siguiente lista como aprobada por el simulador:

- Primer permiso concedido/denegado desde el diálogo del sistema.
- Ubicación exacta desactivada: recibir una posición aproximada, calcular la
  distancia, no mostrar «GPS preciso» ni bloquear el uso.
- Localización global desactivada; sin red real; recuperación al restablecerla.
- Pasar a segundo plano durante la consulta y volver; repetir una búsqueda.
- Cancelar y volver a abrir el panel de compartir manualmente.
- Enviar historia y Feed a WhatsApp, Instagram y TikTok instalados, comprobar
  texto, fecha/hora y que no se pierdan los extremos de la historia.
- Pantalla pequeña, notch/Dynamic Island, indicador de inicio y tamaño de texto.
- Revisión de presentación de la Orden y derechos antes de afirmar conformidad.

Registrar modelo, versión iOS, versión/build de la app y resultado de cada caso,
con capturas sin ubicaciones personales. Un simulador no verifica GPS físico
ni garantiza la aceptación de imágenes por una extensión de terceros.

## Firma, política pública y TestFlight: pasos sujetos a aprobación

No se subió una compilación a Apple ni se cambiaron declaraciones de App Store
Connect como parte de estas comprobaciones.

1. Resolver los fallos nativos y completar las pruebas reales anteriores.
2. Confirmar membresía Apple Developer, equipo propietario y disponibilidad de
   `ar.malvinas.distancia`. Mantener Android sin cambios.
3. En una Mac, instalar dependencias del monorepo; ejecutar `build:ios`, después
   `ios:sync`, abrir App.xcodeproj y seleccionar el equipo en Signing & Capabilities.
4. Comprobar versión 1.0.0 y elegir un build no utilizado en App Store Connect;
   crear un Archive para dispositivo físico con Xcode 26 o superior.
   Conservar el archive y los símbolos. Un ZIP de simulador no es un IPA.
5. Verificar que las dos políticas iOS sean idénticas. GitHub Pages utiliza
   `main` y `/docs`; por tanto, publicar únicamente
   `docs/malvinas-privacy-ios.html` mediante una actualización aprobada a esa rama.
   **No reemplazar** `docs/malvinas-privacy.html` (Android/web).
6. Después de esa publicación, comprobar respuesta HTTP 200 y contenido de
   `https://gab2026.github.io/Malvinas/malvinas-privacy-ios.html`.
   Esta es la ruta prevista a partir de la configuración de Pages comprobada;
   no se afirma que ya esté publicada o validada.
7. Presentar al propietario las respuestas propuestas de App Privacy, los
   proveedores Apple/GeoJS/Cloudflare, las URL y las notas de revisión.
   Confirmar correo de soporte, clasificación por edad, capturas y derechos.
   No declarar automáticamente «no recopilamos datos».
8. **Pedir aprobación explícita antes de subir el archive a App Store Connect
   o de guardar cualquier cambio de declaraciones.** La autorización para
   compilar sin firma no autoriza esos dos pasos.
9. Con aprobación: Xcode Organizer → Distribute App → App Store Connect.
   Esperar procesamiento, revisar avisos de privacidad/cifrado y distribuir
   primero a testers internos. Los externos pueden requerir revisión beta.
   Pedir aprobación aparte antes de enviar a revisión pública.

Referencia de Apple consultada:
https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/
