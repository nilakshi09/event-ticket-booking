import type { ReactNode } from 'react';

/** The title block at the top of every page, so headings line up across the app. */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <h1 className="text-4xl leading-[1.05] font-bold sm:text-5xl">{title}</h1>
        {description && <p className="mt-3 text-lg text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}
