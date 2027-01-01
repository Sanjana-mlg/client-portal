'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Plus } from 'lucide-react';
import { createProject, getClientDetail, updateClient } from '@/lib/adminQueries';
import { Client, Profile, Project, ServiceCategory } from '@/lib/types';
import { Badge, Button, Card } from '@/components/ui';
import { SERVICE_LABELS } from '@/lib/utils';

const SERVICE_OPTIONS: ServiceCategory[] = [
  'SEO',
  'DIGITAL_MARKETING',
  'SOCIAL_MEDIA',
  'WEBSITE_DEVELOPMENT',
  'CUSTOM_SOFTWARE',
];

export default function AdminClientDetailPage() {
  const params = useParams<{ id: string }>();
  const clientId = params.id;

  const [client, setClient] = useState<Client | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editIndustry, setEditIndustry] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [savingClient, setSavingClient] = useState(false);

  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projName, setProjName] = useState('');
  const [projService, setProjService] = useState<ServiceCategory>('SEO');
  const [projDesc, setProjDesc] = useState('');
  const [savingProject, setSavingProject] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getClientDetail(clientId);
      setClient(data.client as Client);
      setProjects((data.projects ?? []) as Project[]);
      setUsers((data.users ?? []) as Profile[]);
      setEditName(data.client.name);
      setEditIndustry(data.client.industry ?? '');
      setEditEmail(data.client.contact_email ?? '');
      setEditPhone(data.client.contact_phone ?? '');
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load client');
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSaveClient(e: React.FormEvent) {
    e.preventDefault();
    setSavingClient(true);
    try {
      await updateClient(clientId, {
        name: editName.trim(),
        industry: editIndustry.trim() || null,
        contact_email: editEmail.trim() || null,
        contact_phone: editPhone.trim() || null,
      });
      setEditing(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update client');
    } finally {
      setSavingClient(false);
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setSavingProject(true);
    try {
      await createProject({
        client_id: clientId,
        name: projName.trim(),
        service_category: projService,
        description: projDesc.trim() || undefined,
      });
      setProjName('');
      setProjDesc('');
      setShowProjectForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setSavingProject(false);
    }
  }

  if (loading) return <p className="text-sm text-slate-500">Loading client...</p>;
  if (!client) {
    return (
      <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">
        {error || 'Client not found.'}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/clients"
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Clients
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900">{client.name}</h1>
            <Badge tone={client.status === 'ACTIVE' ? 'green' : 'slate'}>{client.status}</Badge>
          </div>
          <p className="text-sm text-slate-500">
            Code: {client.company_code} · {client.industry || 'No industry set'}
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setEditing((v) => !v)}>
            {editing ? 'Cancel Edit' : 'Edit Client'}
          </Button>
          <Button onClick={() => setShowProjectForm((v) => !v)} className="gap-2">
            <Plus className="h-4 w-4" /> Add Project
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {editing && (
        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900">Edit Client Details</h2>
          <form onSubmit={handleSaveClient} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Name</label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Industry</label>
              <input
                value={editIndustry}
                onChange={(e) => setEditIndustry(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Contact Email</label>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Contact Phone</label>
              <input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="submit" disabled={savingClient}>
                {savingClient ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {showProjectForm && (
        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900">New Project for {client.name}</h2>
          <form onSubmit={handleCreateProject} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Project Name *</label>
              <input
                required
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="Website SEO"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Service Category *</label>
              <select
                value={projService}
                onChange={(e) => setProjService(e.target.value as ServiceCategory)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {SERVICE_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {SERVICE_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
              <textarea
                rows={2}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => setShowProjectForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingProject}>
                {savingProject ? 'Creating...' : 'Create Project'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Projects ({projects.length})</h2>
          {projects.length === 0 ? (
            <p className="text-sm text-slate-500">No projects yet for this client.</p>
          ) : (
            <div className="space-y-3">
              {projects.map((p) => (
                <Link
                  key={p.id}
                  href={`/admin/projects/${p.id}`}
                  className="block rounded-lg border border-slate-200 p-4 transition hover:border-[#0F2C43]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        {SERVICE_LABELS[p.service_category]}
                      </p>
                    </div>
                    <Badge tone={p.status === 'COMPLETED' ? 'green' : p.status === 'ON_HOLD' ? 'amber' : 'blue'}>
                      {p.status}
                    </Badge>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0F2C43]"
                      style={{ width: `${p.progress_percent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-right text-xs text-slate-500">{p.progress_percent}% complete</p>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Client Portal Users ({users.length})</h2>
          {users.length === 0 ? (
            <p className="text-sm text-slate-500">
              No portal logins linked to this client yet. Assign `client_id` in Team or Supabase.
            </p>
          ) : (
            <div className="space-y-3">
              {users.map((u) => (
                <div key={u.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{u.name || u.email}</p>
                    <Badge tone={u.is_active ? 'green' : 'slate'}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">{u.email}</p>
                  {u.job_title && <p className="mt-0.5 text-xs text-slate-400">{u.job_title}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
