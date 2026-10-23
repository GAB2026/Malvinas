import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame } from 'lucide-react';
import { useTranslations } from '@/lib/i18n';

interface Props {
  open: boolean;
  onDismiss: () => void;
}

export function useWelcomeSheet(suppressReopen = false) {
  // Acknowledgement lasts only until the next app opening, never across launches.
  const [open, setOpen] = React.useState(true);

  const dismiss = React.useCallback(() => {
    setOpen(false);
  }, []);

  React.useEffect(() => {
    const onAppOpen = () => {
      if (!suppressReopen) setOpen(true);
    };
    window.addEventListener('warmie-open', onAppOpen);
    return () => window.removeEventListener('warmie-open', onAppOpen);
  }, [suppressReopen]);

  return { open, dismiss };
}

export default function WelcomeSheet({ open, onDismiss }: Props) {
  const t = useTranslations();
  const w = t.welcome;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop — no tap-to-dismiss so user reads the text */}
          <motion.div
            key="welcome-backdrop"
            className="fixed inset-0 bg-black/70 z-40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Sheet */}
          <motion.div
            key="welcome-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="warmie-welcome-title"
            className="warm-welcome-sheet fixed left-0 right-0 z-50 bg-[#1a1008] border border-white/10 rounded-3xl px-5 py-4 flex flex-col gap-3 overflow-hidden"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          >
            {/* Handle */}
            <div className="w-10 h-1 rounded-full bg-white/20 self-center shrink-0" />

            {/* Icon + title */}
            <div className="flex flex-col items-center gap-1 shrink-0">
              <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center">
                <Flame size={22} className="text-primary" />
              </div>
              <h2 id="warmie-welcome-title" className="text-lg font-semibold text-foreground text-center">
                {w.title}
              </h2>
              <p className="text-xs text-muted-foreground">{import.meta.env.VITE_WARMIE_BUILD_LABEL}</p>
            </div>

            {/* Full-height notice; only very small displays or enlarged system
                fonts need scrolling. Keep the acknowledgement always visible. */}
            <div className="warm-welcome-body flex-1 min-h-0 overflow-y-auto flex flex-col gap-3 text-sm text-muted-foreground leading-[1.4]">
              <p>{w.body1}</p>
              <p>{w.body2}</p>
              <p>{w.body3}</p>
              <p>{w.body4}</p>
              <p>{w.body5}</p>
            </div>

            {/* CTA */}
            <button
              onClick={onDismiss}
              className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-base active:scale-95 transition-transform shrink-0"
            >
              {w.cta}
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
