import React from 'react';
import unpinImage from '@assets/image_1792699245480.png';

export default function CloseWarmieHint() {
  return (
    <aside className="w-full max-w-xs text-center">
      <h2 className="text-sm font-medium text-foreground">Cerrar Warmie</h2>
      <img
        src={unpinImage}
        alt="Botones Aplicaciones recientes y Atrás señalados al mismo tiempo"
        className="mx-auto mt-2 w-44 rounded-lg"
        draggable={false}
      />
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Para desanclar, mantené pulsados Aplicaciones recientes y Atrás al mismo tiempo.
        Luego podés salir de Warmie.
      </p>
      <p className="mt-1 text-[10px] leading-snug text-muted-foreground/75">
        La imagen corresponde a navegación con 3 botones. Si usás gestos, seguí el aviso de Android.
      </p>
    </aside>
  );
}
