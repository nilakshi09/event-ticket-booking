import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthContext';
import { GuestOnly, RequireAdmin, RequireAuth } from './auth/guards';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { AdminPage } from './pages/AdminPage';
import { EventsPage } from './pages/EventsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route element={<GuestOnly />}>
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
              </Route>
              <Route element={<RequireAuth />}>
                <Route index element={<EventsPage />} />
                <Route path="bookings" element={<Placeholder title="My bookings" />} />
                <Route element={<RequireAdmin />}>
                  <Route path="admin" element={<AdminPage />} />
                </Route>
              </Route>
              <Route path="*" element={<Placeholder title="Page not found" />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

/** Temporary until each page is built. */
function Placeholder({ title }: { title: string }) {
  return <h1 className="text-4xl font-bold">{title}</h1>;
}
