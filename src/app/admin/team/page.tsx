'use client';

import React, { useEffect, useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import {
  assignEmployeeToProject,
  listClients,
  listProjectAssignments,
  listProjects,
  listTeamMembers,
  removeProjectAssignment,
  updateUserRole,
} from '@/lib/adminQueries';
import { Client, Profile, Project, Role } from '@/lib/types';
import { Badge, Button, Card } from '@/components/ui';

type AssignmentRow = {
  id: string;
  project_id: string;
  user_id: string;
  projects?: { id: string; name: string; clients?: { name: string } | null } | null;
  profiles?: { id: string; name: string; email: string; role: Role } | null;
};

export default function AdminTeamPage() {
  const [members, setMembers] = useState<Profile[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [assignProjectId, setAssignProjectId] = useState('');
  const [assignUserId, setAssignUserId] = useState('');
  const [assigning, setAssigning] = useState(false);

  async function load() {
    try {
      setLoading(true);
      const [mData, cData, pData, aData] = await Promise.all([
        listTeamMembers(),
        listClients(),
        listProjects(),
        listProjectAssignments(),
      ]);
      const mList = (mData ?? []) as Profile[];
      const pList = (pData ?? []) as Project[];
      setMembers(mList);
      setClients((cData ?? []) as Client[]);
      setProjects(pList);
      setAssignments((aData ?? []) as AssignmentRow[]);

      const staff = mList.filter((m) => m.role === 'ADMIN' || m.role === 'EMPLOYEE');
      if (!assignProjectId && pList.length > 0) setAssignProjectId(pList[0].id);
      if (!assignUserId && staff.length > 0) setAssignUserId(staff[0].id);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load team data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const staffMembers = members.filter((m) => m.role === 'ADMIN' || m.role === 'EMPLOYEE');

  async function handleRoleChange(user: Profile, role: Role, clientId: string | null) {
    try {
      await updateUserRole(user.id, {
        role,
        client_id: role === 'CLIENT' ? clientId || clients[0]?.id || null : null,
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role (Admin only)');
    }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!assignProjectId || !assignUserId) return;
    setAssigning(true);
    setError(null);
    try {
      await assignEmployeeToProject(assignProjectId, assignUserId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign employee');
    } finally {
      setAssigning(false);
    }
  }

  async function handleRemoveAssignment(id: string) {
    try {
      await removeProjectAssignment(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove assignment');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Team & Access</h1>
        <p className="text-sm text-slate-600">
          Manage user roles (Admin, Employee, Client) and assign staff to client projects.
        </p>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      <Card>
        <h2 className="mb-3 text-base font-semibold text-slate-900">Assign Staff to Project</h2>
        <form onSubmit={handleAssign} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-700">Employee / Admin</label>
            <select
              value={assignUserId}
              onChange={(e) => setAssignUserId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {staffMembers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name || s.email} ({s.role})
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[220px] flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-700">Project</label>
            <select
              value={assignProjectId}
              onChange={(e) => setAssignProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" disabled={assigning || staffMembers.length === 0} className="gap-2">
            <UserPlus className="h-4 w-4" />
            {assigning ? 'Assigning...' : 'Assign'}
          </Button>
        </form>

        <div className="mt-4 space-y-2">
          {assignments.length === 0 ? (
            <p className="text-xs text-slate-500">No project assignments yet.</p>
          ) : (
            assignments.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-medium text-slate-900">
                    {a.profiles?.name || a.profiles?.email}
                  </span>{' '}
                  <span className="text-slate-400">→</span>{' '}
                  <span className="text-slate-700">{a.projects?.name}</span>
                  {a.projects?.clients?.name && (
                    <span className="ml-1 text-xs text-slate-500">({a.projects.clients.name})</span>
                  )}
                </div>
                <button
                  onClick={() => handleRemoveAssignment(a.id)}
                  className="text-slate-400 hover:text-rose-600"
                  title="Remove assignment"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-slate-900">All Portal Users ({members.length})</h2>
        {loading ? (
          <p className="text-sm text-slate-500">Loading users...</p>
        ) : (
          <div className="space-y-3">
            {members.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 p-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{u.name || u.email}</p>
                    <Badge
                      tone={u.role === 'ADMIN' ? 'blue' : u.role === 'EMPLOYEE' ? 'green' : 'slate'}
                    >
                      {u.role}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    {u.email} {u.job_title ? `· ${u.job_title}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u, e.target.value as Role, u.client_id)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="EMPLOYEE">EMPLOYEE</option>
                    <option value="CLIENT">CLIENT</option>
                  </select>

                  {u.role === 'CLIENT' && (
                    <select
                      value={u.client_id ?? ''}
                      onChange={(e) => handleRoleChange(u, 'CLIENT', e.target.value || null)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    >
                      <option value="">Select Client...</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
