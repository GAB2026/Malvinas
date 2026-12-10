# Revisión de contenido y privacidad de Malvinas para iPhone

Fecha de consulta de fuentes: 18 de noviembre de 2026.

## Comprobación técnica posterior — 26 de noviembre de 2026

El target iOS con `LocalGeocoderPlugin` compiló sin firma con Xcode 26.2 para
simulador. Se añadieron pruebas nativas del registro del controlador, permisos,
búsqueda, llegada y compartir. La compilación por sí sola no valida esos flujos.
El resultado y las limitaciones se registran en
[malvinas-ios-validation.md](malvinas-ios-validation.md).
No hay por ello una aprobación jurídica, un IPA firmado ni declaraciones nuevas
en App Store Connect. La publicación de la política específica y el envío a
TestFlight siguen sujetos a aprobación.

## Actualización para la edición de iPhone — 26 de noviembre de 2026

Las observaciones del cuerpo de este informe documentan el código anterior.
La compilación específica de iPhone ahora:

- Incluye una recreación nueva de la bandera, adaptada a retrato, no la fotografía
  histórica; excluye del paquete las imágenes antiguas de bandera y medalla.
- Usa geocodificación nativa de Apple para nombres y búsquedas de localidades.
  No consulta Nominatim ni ipapi.co desde el paquete de iPhone.
- Conserva la alternativa por IP usando GeoJS. Los términos consultados no la
  limitan a evaluación ni a uso no comercial; prohíben usos ilícitos/abusivos y
  permiten limitar o suspender el servicio. No se contrató ningún plan.
- Incluye las tipografías localmente y sus licencias, sin consultas a Google Fonts.
- Incorpora una política propia de iPhone, todavía no publicada en GitHub Pages.

Fuentes consultadas para esta actualización:

- https://www.geojs.io/tos/
- https://www.geojs.io/privacy/
- https://www.geojs.io/docs/general/
- https://www.geojs.io/docs/v1/endpoints/geo/
- https://developer.apple.com/documentation/corelocation/clgeocoder

GeoJS indica que no conserva registros de acceso, mantiene registros de error
anonimizados y utiliza Cloudflare. No se deduce de ello un borrado inmediato en toda
la cadena de proveedores. Apple advierte que la geocodificación usa la red y está
limitada por frecuencia. La app reutiliza resultados en memoria y evita peticiones
simultáneas; no realiza consultas en segundo plano.

**No equivale a una autorización jurídica general ni a una aprobación de Apple.**
La compilación nativa con Xcode 26.2 para simulador pasó el 26 de noviembre de 2026
([resultado](https://github.com/GAB2026/Malvinas/actions/runs/45838645200)).
Sigue pendiente revisar la presentación de la Orden, validar los datos y el plugin
nativo en ejecución, probar un iPhone real, publicar la política de iOS y contrastar la ficha App Privacy
con el comportamiento final. No se publicó ninguna declaración ni se subió un IPA.
Los problemas descritos a continuación siguen siendo pertinentes para Android/web,
cuyo comportamiento no se modificó en esta preparación.

## Alcance y conclusión

Revisión del código actual y de las condiciones públicas de los proveedores.
No es un dictamen jurídico, una autorización de los proveedores ni una garantía
de aprobación por Apple. No se modificó el comportamiento de la app durante esta revisión.

No conviene confirmar todavía que todos los derechos y condiciones están resueltos.
Hay problemas concretos en los servicios externos, además de un dato pendiente
sobre el origen del fondo. La nueva ilustración no resuelve esos problemas.

## Recursos gráficos

### Fondo de bandera

El archivo usado actualmente coincide byte por byte con el adjunto
`attached_assets/bandera_abajo_1785209086748.jpg`.
El 10 de diciembre de 2026 el usuario aclaró que la imagen de fondo fue generada
por el asistente precisamente para no depender de una autorización de derechos
de una fotografía de terceros. No debe describirse como una foto tomada por el
usuario ni como una obra de un fotógrafo externo. Esta aclaración corresponde a
este archivo; no demuestra por sí sola los derechos de otros recursos del paquete.
El símbolo de la bandera no equivale a los derechos sobre una fotografía concreta.

### Ilustración de la Orden

La variante iOS utiliza el recorte de la composición generada en esta conversación
a partir de una ilustración nueva; no utiliza la fotografía inicial como entrada
para esa generación. Esto reduce la dependencia de los derechos de esa fotografía,
pero no acredita una autorización estatal ni asegura exactitud histórica.

El Decreto 16643/1957 regula la condecoración y describe sus insignias. El texto
consultado no establece una licencia expresa para incorporarlas a un reconocimiento
personalizado de una aplicación. Tampoco se debe interpretar esta revisión como
prueba de una prohibición general de ilustrarlas.

La app no otorga la Orden oficial. La combinación de «Mención honorífica» y
«Orden del Libertador» merece una revisión de presentación antes del envío para
evitar que se interprete como una condecoración estatal efectivamente conferida.
No se cambió el texto aprobado por el usuario.

Fuente:
https://www.argentina.gob.ar/normativa/nacional/decreto-16643-1957-231682/texto

Las condiciones del BCRA no autorizan por sí solas una fotografía proveniente
de otra fuente. La nueva imagen no está basada en un archivo descargado del BCRA.

### Geometría costera

Las coordenadas para detectar llegada provienen de Natural Earth. Sus condiciones
permiten expresamente uso, modificación y redistribución incluso comercial, sin
permiso ni atribución obligatoria. No confundir esta geometría con el mapa
ilustrativo generado que se muestra en la composición.

Fuente: https://www.naturalearthdata.com/about/terms-of-use/

## Servicios externos

### Nominatim / OpenStreetMap

La app consulta directamente el servidor público para convertir coordenadas
en nombres de lugares y para buscar una localidad escrita por el usuario.
Se comprobó que falta atribución visible en la interfaz. Mencionar al proveedor
en una política de privacidad no sustituye automáticamente ese requisito.

La política pública del servidor también exige:

- Máximo de una solicitud por segundo para el conjunto de la aplicación,
  no una por segundo por teléfono.
- Referer o User-Agent válido que identifique la aplicación.
- Poder cambiar el servicio sin exigir una actualización de la app.
- Cumplir ODbL y evitar usos prohibidos, como autocompletado sistemático.

El cliente actual contiene URLs fijas y no tiene un control global de tráfico.
Agregar únicamente un crédito o un retraso local no soluciona todo.
El encabezado User-Agent intentado por JavaScript tampoco demuestra por sí solo
que WKWebView efectivamente lo envíe.

Una corrección requiere un acceso gestionado que cumpla estas condiciones o
un proveedor distinto autorizado, sin retirar silenciosamente las funciones
de ubicación que el usuario pidió conservar.

Fuentes:
https://operations.osmfoundation.org/policies/nominatim/
https://osmfoundation.org/wiki/Licence/Attribution_Guidelines
https://osmfoundation.org/wiki/Privacy_Policy

### ipapi.co

El cliente usa `https://ipapi.co/json/` sin clave. La página actual del proveedor
describe la modalidad gratuita como prueba/evaluación, adecuada para desarrollo
y no para producción. No se encontró en el proyecto evidencia de un acuerdo
que autorice esta modalidad en la app publicada.

No se contrató ningún plan ni se solicitó un pago. Hace falta autorización/plan
apropiado o sustituir esta alternativa por otra permitida, conservando el flujo
de GPS, ubicación aproximada y entrada manual salvo decisión expresa del usuario.

Las condiciones generales además restringen redistribución y conservación del
contenido. Antes de contratar, confirmar por escrito que el uso en la app y en
imágenes compartidas está comprendido.

La política declara que las consultas de IP se guardan temporalmente en registros
de servidor y dice que no se venden ni comparten dichas consultas. No especifica
en esa explicación un número exacto de días.

La lista extensa de herramientas publicitarias de su web no demuestra que todas
esas herramientas se ejecuten a través de la respuesta JSON usada por Malvinas.
No se deben declarar como SDKs de la app sin evidencia de integración.

Fuentes:
https://ipapi.co/#pricing
https://ipapi.co/terms/
https://ipapi.co/privacy/

### Google Fonts

La hoja de estilos carga Inter y Merriweather mediante la API web.
Google documenta recepción de IP, URL y encabezados técnicos; indica que la API
de fuentes no establece/registra cookies ni utiliza esa información para perfiles
de usuarios o publicidad dirigida.

Puede reducirse esta conexión externa empaquetando las fuentes con sus licencias.
No se modificaron las fuentes en esta revisión.

Fuente: https://developers.google.com/fonts/faq/privacy

## Declaración de privacidad de Apple

La elección actual de ubicación precisa y aproximada para funcionalidad tiene
fundamento en los flujos observados. La conservación de registros por terceros
impide afirmar que todo se descarta al responder en tiempo real.

La IP no obliga automáticamente a marcar «ID del dispositivo»: Apple pide
clasificarla según su uso. No se hallaron IDFA, cuentas, SDK publicitario,
chat ni subida automática de fotografías en el código examinado.

La búsqueda manual transmite el texto de localidad. Debe comprobarse cómo se
conserva para determinar si corresponde «Historial de búsqueda». También deben
revisarse los registros técnicos del proveedor finalmente elegido antes de cerrar
las categorías adicionales. No hay base para marcar indiscriminadamente todas.

La política de OSM confirma recepción de IP, datos técnicos y solicitudes, pero
no permite deducir un plazo universal exacto para todos los registros. Sus 180 días
de datos analíticos no son un plazo general para las consultas de geocodificación.

Con el código revisado no se encontró una finalidad publicitaria de seguimiento.
La configuración final debe contrastarse con los proveedores que queden en la
compilación, no con una posible versión futura.

La política de privacidad de Malvinas también necesita referencias claras a los
ajustes de iOS: actualmente contiene instrucciones específicas de Android.
No se actualizó ni se publicó la política durante esta revisión.

Fuente:
https://developer.apple.com/app-store/app-privacy-details/

## Orden de resolución

1. Confirmar origen del fondo o aprobar su sustitución — resuelto por la
   aclaración del usuario del 10 de diciembre de 2026 para la imagen generada.
2. Corregir el acceso a geocodificación y ubicación por IP con servicios autorizados;
   agregar los créditos correspondientes.
3. Reducir conexiones innecesarias y actualizar la política pública para iOS.
4. Contrastar los flujos definitivos con App Privacy y la declaración de derechos.
5. Compilar, firmar y probar con TestFlight antes de enviar a revisión.

No se subió una compilación a Apple ni se publicaron declaraciones desde esta revisión.
