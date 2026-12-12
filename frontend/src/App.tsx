import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';

/** Routes are filled in feature by feature; for now each page is a placeholder. */
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Placeholder title="Upcoming events" />} />
          <Route path="bookings" element={<Placeholder title="My bookings" />} />
          <Route path="admin" element={<Placeholder title="Manage events" />} />
          <Route path="login" element={<Placeholder title="Log in" />} />
          <Route path="register" element={<Placeholder title="Create an account" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function Placeholder({ title }: { title: string }) {
  return <h1 className="text-3xl font-semibold">{title}</h1>;
}
