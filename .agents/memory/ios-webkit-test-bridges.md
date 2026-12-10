---
name: WebKit callbacks in native tests
description: Xcode can accept try await on callback-only APIs without awaiting their results.
---

En pruebas nativas con WKWebView, no asumir que escribir `try await` convierte
una API con callback en una operación asíncrona que devuelve su resultado.
Con el SDK de Xcode 26, la sobrecarga de `callAsyncJavaScript` con callback
opcional puede seleccionarse y devolver `Void`, aunque el código compile.

**Why:** La compilación aceptó un ayudante que prometía devolver `Any`, pero
envolvía `Void`; las únicas señales eran los avisos de que no había operaciones
asíncronas ni llamadas que pudieran lanzar errores. Eso impide comprobar el
valor JavaScript aunque la llamada sí se envíe a WebKit.

**How to apply:** Envolver explícitamente el callback `Result` con
`withCheckedThrowingContinuation` y comprobar los valores devueltos.
Prestar la misma atención a los callbacks de finalización de UIKit:
`await` por sí solo no garantiza haber esperado una presentación o un cierre.
