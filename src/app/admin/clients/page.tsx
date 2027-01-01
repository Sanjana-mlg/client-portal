'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Building2, Plus, Search } from 'lucide-react';
import { createClient, listClients, updateClient } from '@/lib/adminQueries';
import { Client } from '@/lib/types';
import { Badge, Button, Card } from '@/components/ui';
import { formatDate } from '@/lib/utils';

export default function AdminClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  const [industry, setIndustry] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      setLoading(true);
      const data = await listClients();
      setClients((data ?? []) as Client[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load clients');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.company_code.toLowerCase().includes(q) ||
        (c.industry ?? '').toLowerCase().includes(q) ||
        (c.contact_email ?? '').toLowerCase().includes(q)
      );
    });
  }, [clients, search, statusFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createClient({
        name: name.trim(),
        company_code: companyCode.trim(),
        industry: industry.trim() || undefined,
        contact_email: contactEmail.trim() || undefined,
        contact_phone: contactPhone.trim() || undefined,
      });
      setName('');
      setCompanyCode('');
      setIndustry('');
      setContactEmail('');
      setContactPhone('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create client');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(client: Client) {
    const next = client.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await updateClient(client.id, { status: next });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update client status');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Clients</h1>
          <p className="text-sm text-slate-600">Create and manage client companies and portal tenants.</p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)} className="gap-2">
          <Plus className="h-4 w-4" />
          {showForm ? 'Cancel' : 'New Client'}
        </Button>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {showForm && (
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Add New Client</h2>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Client Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Retail Pvt Ltd"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2C43] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Company Code *</label>
              <input
                required
                value={companyCode}
                onChange={(e) => setCompanyCode(e.target.value)}
                placeholder="CLI-D"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-[#0F2C43] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Industry</label>
              <input
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="E-Commerce, SaaS, Healthcare..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2C43] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Contact Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="director@client.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2C43] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Contact Phone</label>
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91-9876543210"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2C43] focus:outline-none"
              />
            </div>
            <div className="flex items-end justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Creating...' : 'Create Client'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by client name, code, industry, or email..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-[#0F2C43] focus:outline-none"
            />
          </div>
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-md px-3 py-1.5 transition ${
                  statusFilter === s ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {loading ? (
        <p className="text-sm text-slate-500">Loading clients...</p>
      ) : filtered.length === 0 ? (
        <Card className="text-center text-sm text-slate-500">No clients match your filter.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F2C43]/10 text-[#0F2C43]">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div>
                      <Link
                        href={`/admin/clients/${c.id}`}
                        className="text-base font-semibold text-slate-900 hover:text-[#0F2C43] hover:underline"
                      >
                        {c.name}
                      </Link>
                      <p className="text-xs text-slate-500">{c.company_code}</p>
                    </div>
                  </div>
                  <Badge tone={c.status === 'ACTIVE' ? 'green' : 'slate'}>{c.status}</Badge>
                </div>

                <dl className="mt-4 space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Industry</dt>
                    <dd>{c.industry || '—'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Email</dt>
                    <dd className="truncate max-w-[180px]">{c.contact_email || '—'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Created</dt>
                    <dd>{formatDate(c.created_at)}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <Link
                  href={`/admin/clients/${c.id}`}
                  className="text-xs font-medium text-[#0F2C43] hover:underline"
                >
                  View Projects & Users →
                </Link>
                <button
                  onClick={() => toggleStatus(c)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  {c.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
