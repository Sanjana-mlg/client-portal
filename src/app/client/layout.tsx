'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { RoleGuard } from '@/components/layout/RoleGuard';
import { Sidebar, NavItem } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { Role } from '@/lib/types';

const CLIENT_ROLES: Role[] = ['CLIENT'];

const CLIENT_NAV: NavItem[] = [
  { label: 'Overview', href: '/client/dashboard' },
  { label: 'Daily Updates', href: '/client/updates' },
  { label: 'Search History', href: '/client/history' },
  { label: 'Reports', href: '/client/reports' },
  { label: 'SEO Tracking', href: '/client/seo' },
  { label: 'Marketing & Social', href: '/client/marketing' },
  { label: 'Development', href: '/client/development' },
  { label: 'Documents', href: '/client/documents' },
  { label: 'Approvals & Feedback', href: '/client/approvals' },
];

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === '/client/login') {
    return <>{children}</>;
  }

  return (
    <RoleGuard allowedRoles={CLIENT_ROLES}>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar brandSubtitle="Client Dashboard" items={CLIENT_NAV} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar title="Client Workspace" subtitle="Private view of your projects, reports & deliverables" />
          <main className="flex-1 overflow-y-auto p-6">{children}</main>
        </div>
      </div>
    </RoleGuard>
  );
}
