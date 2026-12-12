import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Button } from './ui/Button';

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4" aria-label="Main">
          <NavLink to="/" className="font-display text-xl font-bold tracking-tight">
            TicketWise
          </NavLink>
          {user && (
            <div className="flex gap-1 text-sm">
              <NavItem to="/">Events</NavItem>
              <NavItem to="/bookings">My bookings</NavItem>
              {isAdmin && <NavItem to="/admin">Manage events</NavItem>}
            </div>
          )}
          <div className="ml-auto flex items-center gap-3 text-sm">
            {user ? (
              <>
                <span className="hidden text-ink-muted sm:inline">
                  {user.name}
                  {isAdmin && <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs">Admin</span>}
                </span>
                <Button variant="ghost" onClick={handleLogout} className="px-3">
                  Log out
                </Button>
              </>
            ) : (
              <>
                <NavItem to="/login">Log in</NavItem>
                <NavItem to="/register">Sign up</NavItem>
              </>
            )}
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
          isActive ? 'bg-accent font-bold text-white' : 'text-ink-muted hover:text-ink'
        }`
      }
    >
      {children}
    </NavLink>
  );
}
