import { Link } from 'react-router';
import { EmptyState } from '../components/ui/States';

export function NotFoundPage() {
  return (
    <EmptyState
      icon="search"
      title="This page doesn't exist"
      description="The link may be old or mistyped. Head back to the events to find what you were after."
      action={
        <Link to="/" className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-bold text-white shadow-glow transition hover:-translate-y-px hover:brightness-110">
          Go to events
        </Link>
      }
    />
  );
}
