import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Button } from './ui/Button';

export const CONTAINER = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8';

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-raised focus:px-4 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/85 backdrop-blur-md">
        <nav className={`${CONTAINER} flex flex-wrap items-center gap-x-3 gap-y-3 py-3.5 sm:gap-x-8`} aria-label="Main">
          <NavLink to="/" className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight">
            <img src="/favicon.svg" alt="" className="size-7" />
            TicketWise
          </NavLink>
          {user && (
            // On phones the links get their own row under the brand and logout
            <div className="order-last -mx-1 flex w-full gap-1 overflow-x-auto px-1 text-sm sm:order-none sm:w-auto">
              <NavItem to="/">Events</NavItem>
              <NavItem to="/bookings">My bookings</NavItem>
              {isAdmin && <NavItem to="/admin">Manage events</NavItem>}
            </div>
          )}
          <div className="ml-auto flex items-center gap-2 text-sm sm:gap-3">
            {user ? (
              <>
                <span className="hidden items-center gap-2.5 sm:flex" title={user.name}>
                  <span aria-hidden className="grid size-8 place-items-center rounded-full bg-raised font-bold text-ink">
                    {user.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden text-ink-muted lg:inline">{user.name}</span>
                  {isAdmin && (
                    <span className="hidden rounded-full border border-line-strong px-2 py-0.5 text-xs text-ink-muted lg:inline">Admin</span>
                  )}
                </span>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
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
      <main id="main" className={`${CONTAINER} flex-1 py-8 sm:py-12`}>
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
        `rounded-full px-3.5 py-2 whitespace-nowrap transition duration-150 ${
          isActive ? 'bg-accent font-bold text-white shadow-glow' : 'text-ink-muted hover:bg-raised hover:text-ink'
        }`
      }
    >
      {children}
    </NavLink>
  );
}
