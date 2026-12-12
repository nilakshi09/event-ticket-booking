import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Icon } from './ui/Icon';

type Tone = 'success' | 'error';
interface Toast {
  id: number;
  tone: Tone;
  message: string;
}

const ToastContext = createContext<(tone: Tone, message: string) => void>(() => undefined);

let nextId = 1;

/** Short confirmations ("Booked 2 tickets") and failures, announced to screen readers too. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((tone: Tone, message: string) => {
    const id = nextId++;
    setToasts((current) => [...current, { id, tone, message }]);
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4500);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="flex max-w-sm animate-toast-in items-center gap-3 rounded-xl border border-line bg-raised px-4 py-3 text-sm shadow-lift"
          >
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-full ${
                toast.tone === 'success' ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'
              }`}
            >
              <Icon name={toast.tone === 'success' ? 'check' : 'alert'} className="size-3.5" />
            </span>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
