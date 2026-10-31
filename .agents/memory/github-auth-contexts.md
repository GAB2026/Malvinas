---
name: GitHub authentication contexts
description: Git, GitHub CLI and the connected GitHub integration can have different authorization states.
---

No deducir que Git, GitHub CLI y la integración conectada de GitHub comparten una sesión de autenticación válida.

**Why:** En este proyecto, la lectura del repositorio público funcionó mientras Git rechazaba el push y la CLI no tenía sesión propia; una vía autorizada distinta sí tenía permiso de escritura.

**How to apply:** Comprobar la autorización del canal que vaya a realizar la operación. No interpretar un fallo de un canal como ausencia de acceso a toda la cuenta, no solicitar nuevas credenciales si ya hay una vía autorizada utilizable y nunca imprimir ni guardar valores de secretos.

Las actualizaciones de políticas alojadas en GitHub de este proyecto deben gestionarse desde Replit, no delegarse al usuario como una carga manual de archivos.

**Why:** El usuario aclaró que estas operaciones siempre se habían realizado desde Replit.

**How to apply:** Usar la conexión existente y, si su autorización falla, ofrecer la reconexión integrada antes de pedir pasos manuales en GitHub.
