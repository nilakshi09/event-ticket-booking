import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { TextField } from '../components/ui/TextField';
import { AuthLayout } from './AuthLayout';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: e.target.value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register(form.name, form.email, form.password);
      navigate('/', { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError(0, 'UNKNOWN', 'Something went wrong'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Create an account" subtitle="It takes a few seconds, then you can book.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {error && !error.details.length && <Alert>{error.message}</Alert>}
        <TextField label="Name" autoComplete="name" value={form.name} onChange={update('name')} error={error?.fieldMessage('name')} required />
        <TextField label="Email" type="email" autoComplete="email" value={form.email} onChange={update('email')} error={error?.fieldMessage('email')} required />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={update('password')}
          error={error?.fieldMessage('password')}
          hint="At least 8 characters"
          required
        />
        <Button type="submit" busy={busy} className="mt-2 w-full">
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-bold text-ink underline decoration-accent-to underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
