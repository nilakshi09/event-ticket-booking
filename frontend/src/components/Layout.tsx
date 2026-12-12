import { NavLink, Outlet } from 'react-router';

export function Layout() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-4" aria-label="Main">
          <NavLink to="/" className="font-display text-xl font-bold tracking-tight">
            TicketWise
          </NavLink>
          <div className="flex gap-1 text-sm">
            <NavItem to="/">Events</NavItem>
            <NavItem to="/bookings">My bookings</NavItem>
            <NavItem to="/admin">Manage events</NavItem>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}

function NavItem({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `rounded-full px-3 py-1.5 transition-colors ${
          isActive ? 'bg-accent text-white' : 'text-ink-muted hover:text-ink'
        }`
      }
    >
      {children}
    </NavLink>
  );
}
