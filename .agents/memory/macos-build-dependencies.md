---
name: macOS build dependencies
description: Cross-platform dependency constraints for the iOS GitHub build.
---

Las optimizaciones de dependencias del monorepo deben conservar las variantes nativas de macOS para las herramientas de compilación web.

**Why:** El entorno original estaba optimizado exclusivamente para Linux. La instalación en GitHub macOS terminó correctamente, pero la compilación de Vite falló porque se habían excluido explícitamente los binarios Darwin de Rollup; existía la misma exclusión para esbuild, Lightning CSS y Tailwind Oxide.

**How to apply:** Al reducir paquetes opcionales o regenerar configuración del workspace, mantener las variantes Darwin arm64 y x64 de las herramientas usadas por iOS y regenerar el lockfile junto con la configuración. Una instalación exitosa por sí sola no valida una compilación en otra plataforma.

La arquitectura del servidor de GitHub y la del simulador compilado no son necesariamente la misma. No inferir la arquitectura del servidor por un nombre de macOS sin verificar la documentación vigente.

**Why:** GitHub cambió `macos-15` a ARM64 y canceló una compilación antes de iniciarla por falta de capacidad de esos servidores. La documentación oficial conserva `macos-15-intel` con Xcode 26.2.

**How to apply:** Distinguir una cancelación por capacidad de un error de código. Un servidor Intel puede compilar el destino de simulador ARM64; eso no significa que pueda ejecutarlo. Como el workflow ahora ejecuta XCTest en simulador arm64, debe usar `macos-15` (ARM64); ante falta de capacidad, reintentar en vez de volver a Intel. Volver a comprobar las etiquetas y las versiones de Xcode disponibles antes de cambiarlas.
