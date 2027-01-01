'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card } from '@/components/ui';
import { signInClient } from '@/lib/clientQueries';
import { supabase } from '@/lib/supabaseClient';

export default function ClientLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checkingSession, setCheckingSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function redirectIfAuthenticated() {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id;

      if (!userId) {
        if (active) setCheckingSession(false);
        return;
      }

      const { data: profile, error: pErr } = await supabase
        .from('profiles')
        .select('id, role, is_active, client_id')
        .eq('id', userId)
        .single();

      if (!active) return;

      if (pErr || !profile || !profile.is_active) {
        await supabase.auth.signOut();
        setCheckingSession(false);
        return;
      }

      if (profile.role === 'CLIENT') {
        if (profile.client_id) {
          router.replace('/client/dashboard');
          return;
        }
        await supabase.auth.signOut();
        setCheckingSession(false);
        return;
      }

      // Redirect ADMIN or EMPLOYEE to their own portal
      router.replace('/admin/dashboard');
    }

    redirectIfAuthenticated();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const profile = await signInClient(email.trim(), password);
      const { data: userData, error: userErr } = await supabase.auth.getUser();

      if (
        userErr ||
        !userData.user ||
        profile.id !== userData.user.id ||
        profile.role !== 'CLIENT' ||
        !profile.is_active ||
        !profile.client_id
      ) {
        await supabase.auth.signOut();
        throw new Error('This account does not have active Client Portal access.');
      }

      router.replace('/client/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      if (message.toLowerCase().includes('invalid login credentials')) {
        setError('Invalid email or password. Please check your credentials and try again.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Checking session...
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-[#0F2C43]">WRNXT CLIENT PORTAL</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in to view your projects, reports &amp; deliverables.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="client-email" className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="client-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2C43] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="client-password" className="mb-1 block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="client-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2C43] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          )}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing in...' : 'Sign in to Client Portal'}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Client accounts are provisioned by your WRNXT account manager.
        </p>
      </Card>
    </main>
  );
}
