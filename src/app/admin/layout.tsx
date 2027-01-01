'use client';

import React from 'react';
import { RoleGuard } from '@/components/layout/RoleGuard';
import { Sidebar, NavItem } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { Role } from '@/lib/types';

const ADMIN_ROLES: Role[] = ['ADMIN', 'EMPLOYEE'];

const ADMIN_NAV: NavItem[] = [
  { label: 'Overview', href: '/admin/dashboard' },
  { label: 'Clients', href: '/admin/clients' },
  { label: 'Projects', href: '/admin/projects' },
  { label: 'Daily Updates', href: '/admin/updates' },
  { label: 'Reports', href: '/admin/reports' },
  { label: 'Approvals', href: '/admin/approvals' },
  { label: 'Documents', href: '/admin/documents' },
  { label: 'Team', href: '/admin/team' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={ADMIN_ROLES}>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar brandSubtitle="Admin Dashboard" items={ADMIN_NAV} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar title="Agency Operations" subtitle="Manage clients, projects, updates & reports" />
          <main className="flex-1 overflow-y-auto p-6">{children}</main>
        </div>
      </div>
    </RoleGuard>
  );
}
