#!/bin/bash
set -euo pipefail

if [[ -z "${CI_PRIMARY_REPOSITORY_PATH:-}" || -z "${CI_DERIVED_DATA_PATH:-}" ]]; then
  echo "Este script debe ejecutarse desde Xcode Cloud." >&2
  exit 1
fi

cd "$CI_PRIMARY_REPOSITORY_PATH"

if ! command -v node >/dev/null 2>&1 || [[ "$(node -p 'process.versions.node.split(`.`)[0]')" != "22" ]]; then
  if ! command -v brew >/dev/null 2>&1; then
    echo "No se encontró Node.js 22 ni Homebrew para instalarlo." >&2
    exit 1
  fi
  HOMEBREW_NO_AUTO_UPDATE=1 brew install node@22
  export PATH="$(brew --prefix node@22)/bin:$PATH"
fi

if [[ "$(node -p 'process.versions.node.split(`.`)[0]')" != "22" ]]; then
  echo "Se requiere Node.js 22 para reproducir la compilación validada." >&2
  exit 1
fi

PNPM_PREFIX="$CI_DERIVED_DATA_PATH/malvinas-tooling"
npm install --global --prefix "$PNPM_PREFIX" pnpm@10.26.1
export PATH="$PNPM_PREFIX/bin:$PATH"

pnpm install --frozen-lockfile
pnpm --filter @workspace/malvinas run typecheck
PORT=26085 pnpm --filter @workspace/malvinas run build:ios
pnpm --filter @workspace/malvinas run ios:sync
