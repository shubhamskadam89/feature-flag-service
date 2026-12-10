import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerApi } from '../api/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InlineError } from '@/components/ui/inline-error';
import { AuthShell } from '../components/AuthShell';
import { ArrowRight } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(false);

    if (!name || !email || !password) {
      setError('Please fill out all fields.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    try {
      setLoading(true);
      const res = await registerApi(name, email, password);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify({
        id: res.data.userId,
        name: res.data.name,
        email: res.data.email
      }));
      if (res.data.organizationId) {
        localStorage.setItem('activeOrgId', res.data.organizationId);
      }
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
      title="Create your account"
      description="Start shipping features behind flags. Setup takes about a minute."
      footer={
        <span>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-foreground underline underline-offset-4 hover:text-highlight-foreground">
            Log in
          </Link>
        </span>
      }
    >
      <form onSubmit={handleRegister} className="grid gap-4" noValidate>
        {error && <InlineError message={error} onDismiss={() => setError(null)} />}
          <div className="grid gap-2">
            <Label htmlFor="register-name">Name</Label>
            <Input
              id="register-name"
              type="text"
              required
              autoComplete="name"
              placeholder="Ada Lovelace"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="register-email">Email</Label>
            <Input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="register-password">Password</Label>
            <Input
              id="register-password"
              type="password"
              required
              autoComplete="new-password"
              minLength={8}
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" size="lg" disabled={loading} className="mt-2 w-full">
            {loading ? 'Creating account…' : 'Create account'}
            <ArrowRight aria-hidden="true" />
          </Button>
        </form>
    </AuthShell>
  );
};

export default RegisterPage;
