import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginApi } from '../api/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InlineError } from '@/components/ui/inline-error';
import { AuthShell } from '../components/AuthShell';
import { ArrowRight } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(false);

    if (!email || !password) {
      setError('Please fill out all fields.');
      return;
    }

    try {
      setLoading(true);
      const res = await loginApi(email, password);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify({
        id: res.data.userId,
        name: res.data.name,
        email: res.data.email
      }));
      if (res.data.organizationId) {
        localStorage.setItem('activeOrgId', res.data.organizationId);
      }
      // Redirect to landing or admin console dashboard (route /)
      navigate('/');
    } catch (err) {
      const error = err as { message?: string };
      setError(error.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      description="Log in to manage your flags, environments and API keys."
      footer={
        <span>
          New here?{' '}
          <Link to="/register" className="font-semibold text-foreground underline underline-offset-4 hover:text-highlight-foreground">
            Create an account
          </Link>
        </span>
      }
    >
      <form onSubmit={handleLogin} className="grid gap-4" noValidate>
        {error && <InlineError message={error} onDismiss={() => setError(null)} />}
          <div className="grid gap-2">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" size="lg" disabled={loading} className="mt-2 w-full">
            {loading ? 'Logging in…' : 'Log in'}
            <ArrowRight aria-hidden="true" />
          </Button>
        </form>
    </AuthShell>
  );
};

export default LoginPage;
