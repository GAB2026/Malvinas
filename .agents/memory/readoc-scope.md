---
name: ReaDoc scope
description: User-selected identity and initial document-format scope for the independent Android reader.
---

The user named the new Android document reader **ReaDoc** and selected Word .docx, Excel .xlsx and PDF. Legacy .doc and .xls are not part of the initial scope.

**Why:** The user explicitly chose the modern-format option and supplied this name.

**How to apply:** Keep ReaDoc independent from Warmie and Distancia a Las Malvinas. Do not imply legacy-format compatibility.

ReaDoc must be available in Android's document chooser so the user can select it as the default reader for attachments opened from WhatsApp or Gmail, not only pick files inside the app.

**Why:** The user confirmed the initial reader worked and explicitly asked to open these attachments automatically.

**How to apply:** Preserve external document opening for PDF, DOCX and XLSX. Android's user-selected default and source-app previews remain under system/source-app control; never claim ReaDoc can silently set itself as default.

La apertura desde otras apps debe seguir siendo totalmente local, sin Internet ni
permisos generales de almacenamiento y sin modificar los originales.

**Why:** El usuario lo exigió expresamente para la integración Android «Abrir con».

**How to apply:** Conservar el acceso temporal concedido por Android y los mismos
lectores/límites locales al ampliar la integración o añadir nuevos proveedores.
