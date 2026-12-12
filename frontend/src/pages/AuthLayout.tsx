import type { ReactNode } from 'react';
import { TicketStack } from '../components/TicketStack';
import { Panel } from '../components/ui/Panel';

/** Sign-in pages: a short pitch with the ticket illustration beside the form on wide screens. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16 lg:pt-6">
      <div className="hidden lg:block">
        <p className="font-display text-5xl leading-[1.05] font-bold text-balance">
          Concerts, conferences, sports and theatre, booked in a few taps.
        </p>
        <p className="mt-4 max-w-md text-lg text-ink-muted">
          See what's on, pick your seats and keep every booking in one place.
        </p>
        <TicketStack className="mt-10 w-full max-w-md" />
      </div>
      <Panel className="mx-auto w-full max-w-md lg:p-9">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-2 mb-7 text-ink-muted">{subtitle}</p>
        {children}
      </Panel>
    </div>
  );
}
