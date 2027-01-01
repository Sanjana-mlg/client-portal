'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Plus } from 'lucide-react';
import {
  createMilestone,
  createTask,
  getProjectDetail,
  updateMilestone,
  updateProject,
  updateTask,
} from '@/lib/adminQueries';
import { Milestone, Project, Task } from '@/lib/types';
import { Badge, Button, Card } from '@/components/ui';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

type ProjectDetail = Project & { clients?: { id: string; name: string; company_code: string } | null };

export default function AdminProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'ONGOING' | 'ON_HOLD' | 'COMPLETED'>('ONGOING');
  const [savingProj, setSavingProj] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [taskPct, setTaskPct] = useState(0);
  const [addingTask, setAddingTask] = useState(false);

  const [msTitle, setMsTitle] = useState('');
  const [msDue, setMsDue] = useState('');
  const [addingMs, setAddingMs] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getProjectDetail(projectId);
      const p = data.project as ProjectDetail;
      setProject(p);
      setProgress(p.progress_percent);
      setStatus(p.status);
      setTasks((data.tasks ?? []) as Task[]);
      setMilestones((data.milestones ?? []) as Milestone[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load project');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleUpdateProject() {
    if (!project) return;
    setSavingProj(true);
    try {
      await updateProject(project.id, { status, progress_percent: progress });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update project');
    } finally {
      setSavingProj(false);
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!project || !taskTitle.trim()) return;
    setAddingTask(true);
    try {
      await createTask({
        client_id: project.client_id,
        project_id: project.id,
        title: taskTitle.trim(),
        priority: taskPriority,
        completion_percent: taskPct,
        status: taskPct === 100 ? 'DONE' : taskPct > 0 ? 'IN_PROGRESS' : 'TODO',
      });
      setTaskTitle('');
      setTaskPct(0);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add task');
    } finally {
      setAddingTask(false);
    }
  }

  async function handleTaskStatus(task: Task, nextStatus: Task['status']) {
    try {
      await updateTask(task.id, {
        status: nextStatus,
        completion_percent: nextStatus === 'DONE' ? 100 : task.completion_percent,
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update task');
    }
  }

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!project || !msTitle.trim()) return;
    setAddingMs(true);
    try {
      await createMilestone({
        client_id: project.client_id,
        project_id: project.id,
        title: msTitle.trim(),
        due_date: msDue || undefined,
      });
      setMsTitle('');
      setMsDue('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add milestone');
    } finally {
      setAddingMs(false);
    }
  }

  async function toggleMilestone(ms: Milestone) {
    const next = ms.status === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';
    try {
      await updateMilestone(ms.id, {
        status: next,
        completed_at: next === 'COMPLETED' ? new Date().toISOString() : null,
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update milestone');
    }
  }

  if (loading) return <p className="text-sm text-slate-500">Loading project workspace...</p>;
  if (!project) {
    return (
      <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">
        {error || 'Project not found.'}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/projects"
          className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Projects
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{project.name}</h1>
            <p className="text-sm text-slate-600">
              {project.clients?.name} · {SERVICE_LABELS[project.service_category]}
            </p>
          </div>
          <Badge tone={project.status === 'COMPLETED' ? 'green' : project.status === 'ON_HOLD' ? 'amber' : 'blue'}>
            {project.status} ({project.progress_percent}%)
          </Badge>
        </div>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      <Card>
        <h2 className="mb-3 text-base font-semibold text-slate-900">Project Progress & Status</h2>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Project['status'])}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="ONGOING">ONGOING</option>
              <option value="ON_HOLD">ON_HOLD</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
          <div className="min-w-[220px] flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Completion: {progress}%
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-[#0F2C43]"
            />
          </div>
          <Button onClick={handleUpdateProject} disabled={savingProj}>
            {savingProj ? 'Saving...' : 'Save Progress'}
          </Button>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900">Tasks ({tasks.length})</h2>
          <form onSubmit={handleAddTask} className="mb-4 flex flex-wrap gap-2">
            <input
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="New task title..."
              className="min-w-[180px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as Task['priority'])}
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
            </select>
            <input
              type="number"
              min={0}
              max={100}
              value={taskPct}
              onChange={(e) => setTaskPct(Number(e.target.value))}
              className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
              title="Completion %"
            />
            <Button type="submit" disabled={addingTask} className="gap-1 px-3 py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </form>

          <div className="space-y-2">
            {tasks.length === 0 ? (
              <p className="text-sm text-slate-500">No tasks added yet.</p>
            ) : (
              tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      Priority: {t.priority} · {t.completion_percent}%
                    </p>
                  </div>
                  <select
                    value={t.status}
                    onChange={(e) => handleTaskStatus(t, e.target.value as Task['status'])}
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                  >
                    <option value="TODO">TODO</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="IN_REVIEW">IN_REVIEW</option>
                    <option value="DONE">DONE</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900">
            Timeline Milestones ({milestones.length})
          </h2>
          <form onSubmit={handleAddMilestone} className="mb-4 flex flex-wrap gap-2">
            <input
              required
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder="Milestone title..."
              className="min-w-[180px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="date"
              value={msDue}
              onChange={(e) => setMsDue(e.target.value)}
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
            />
            <Button type="submit" disabled={addingMs} className="gap-1 px-3 py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </form>

          <div className="space-y-2">
            {milestones.length === 0 ? (
              <p className="text-sm text-slate-500">No milestones added yet.</p>
            ) : (
              milestones.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{m.title}</p>
                    <p className="text-xs text-slate-500">Due: {formatDate(m.due_date)}</p>
                  </div>
                  <button
                    onClick={() => toggleMilestone(m)}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        m.status === 'COMPLETED' ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    />
                    {m.status}
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
