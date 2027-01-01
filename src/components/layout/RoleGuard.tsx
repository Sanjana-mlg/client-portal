'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { Profile, Role } from '@/lib/types';

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: Role[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    async function check() {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id;
      if (!userId) {
        router.replace('/login');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (!active) return;

      if (error || !data || !data.is_active) {
        await supabase.auth.signOut();
        router.replace('/login');
        return;
      }

      if (!allowedRoles.includes(data.role as Role)) {
        router.replace(data.role === 'CLIENT' ? '/client/dashboard' : '/admin/dashboard');
        return;
      }

      setProfile(data as Profile);
      setChecking(false);
    }

    check();
    return () => {
      active = false;
    };
  }, [allowedRoles, router]);

  if (checking || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Verifying session...
      </div>
    );
  }

  return <>{children}</>;
}
