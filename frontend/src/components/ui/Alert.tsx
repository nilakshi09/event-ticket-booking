import { Icon } from './Icon';

export function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-ink">
      <Icon name="alert" className="mt-px size-4 shrink-0 text-danger" />
      <div>{children}</div>
    </div>
  );
}
