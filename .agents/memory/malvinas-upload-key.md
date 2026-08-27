---
name: Malvinas upload key
description: Estado de la clave de carga usada para publicar AAB de Distancia a Las Malvinas.
---

La aplicación no tenía un keystore release original disponible; las APK existentes eran debug. Se generó una nueva upload key para registrarla mediante el restablecimiento de clave de carga de Google Play. El certificado PEM se comparte con Play Console y el keystore privado debe permanecer solo en el workspace protegido.

**Why:** regenerar otra clave después de solicitar el reset produciría un certificado distinto y haría que la clave aprobada por Play no coincida con la usada para firmar el AAB.

**How to apply:** conservar esta misma clave para el AAB 1.2.2 y futuras cargas; no cambiar la clave de firma de la aplicación en Play Console.