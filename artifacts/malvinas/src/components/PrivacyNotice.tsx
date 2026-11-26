import {
  Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Capacitor } from '@capacitor/core';

/** Bundled platform-specific HTML is available offline, in the current screen. */
export function PrivacyNotice() {
  const policyUrl = `${import.meta.env.BASE_URL}${Capacitor.getPlatform() === 'ios'
    ? 'privacy-ios.html' : 'privacy.html'}`;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          data-testid="button-privacy"
          className="min-h-11 rounded-lg px-3 text-sm text-white/85 underline underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#74ACDF]"
        >
          Política de privacidad
        </button>
      </DialogTrigger>
      <DialogContent className="flex h-[85dvh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-2 overflow-hidden rounded-xl border-white/20 bg-[#0a1628] p-4 text-white">
        <DialogTitle className="pr-8 text-base">Política de privacidad</DialogTitle>
        <DialogDescription className="sr-only">
          Cómo Malvinas usa tu ubicación, los servicios externos y las imágenes que compartís.
        </DialogDescription>
        <iframe
          src={policyUrl}
          title="Política de privacidad de Distancia a Las Malvinas"
          className="min-h-0 w-full flex-1 rounded-lg border-0 bg-[#0a1628]"
          referrerPolicy="no-referrer"
        />
      </DialogContent>
    </Dialog>
  );
}
