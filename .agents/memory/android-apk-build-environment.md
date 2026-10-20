---
name: Android APK builds
description: Requisitos del SDK temporal de Nix para compilar Distancia a Las Malvinas en este entorno.
---

Al compilar la APK con el SDK temporal de Nix, incluir las plataformas y build-tools de Android 35 y 36, y usar como `ANDROID_HOME` la raíz `libexec/android-sdk` del paquete.

**Why:** aunque la app usa compile SDK 36, una dependencia Android aún requiere build-tools 35; la raíz exterior del paquete Nix provoca advertencias de ubicación inconsistente y puede impedir que Gradle detecte los componentes.

**How to apply:** si no hay SDK configurado en una sesión, construir un SDK Nix reducido con ambas versiones (sin emulador, imágenes de sistema ni NDK), habilitar temporalmente `NIXPKGS_ACCEPT_ANDROID_SDK_LICENSE=1` y exportar la raíz interna solo para el comando de Gradle.

Para Malvinas con AGP 9 y los plugins Capacitor 8 actuales, mantener desactivados temporalmente Kotlin integrado y el nuevo DSL de AGP. Usar el comando de sincronización definido por el proyecto, no ejecutar Capacitor directamente, porque la sincronización regenera un submódulo con la versión AGP anterior.

**Why:** sin esas compatibilidades, los plugins fallan por una extensión Kotlin duplicada y por intentar convertir el nuevo DSL a la API antigua; además, una sincronización directa revierte silenciosamente parte de la actualización.

**How to apply:** conservar estas compatibilidades mientras los plugins sigan aplicando `kotlin-android` y usando la API DSL heredada; reevaluarlas al actualizar Capacitor.

No asumir que el comando `java` activo usa Java 21: en este entorno puede volver a Java 17 entre sesiones aunque haya un JDK 21 instalado en Nix.

**Why:** una compilación de Capacitor nueva falló con `invalid source release: 21` mientras las compilaciones anteriores habían utilizado otro JDK.

**How to apply:** comprobar `java -version` y pasar `JAVA_HOME` al JDK 21 disponible explícitamente al comando de Gradle si el Java predeterminado es anterior.