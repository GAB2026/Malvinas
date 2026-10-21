---
name: macOS build dependencies
description: Cross-platform dependency constraints for the iOS GitHub build.
---

Las optimizaciones de dependencias del monorepo deben conservar las variantes nativas de macOS para las herramientas de compilación web.

**Why:** El entorno original estaba optimizado exclusivamente para Linux. La instalación en GitHub macOS terminó correctamente, pero la compilación de Vite falló porque se habían excluido explícitamente los binarios Darwin de Rollup; existía la misma exclusión para esbuild, Lightning CSS y Tailwind Oxide.

**How to apply:** Al reducir paquetes opcionales o regenerar configuración del workspace, mantener las variantes Darwin arm64 y x64 de las herramientas usadas por iOS y regenerar el lockfile junto con la configuración. Una instalación exitosa por sí sola no valida una compilación en otra plataforma.
