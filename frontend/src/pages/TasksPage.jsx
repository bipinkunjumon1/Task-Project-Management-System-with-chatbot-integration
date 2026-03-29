/**
 * Tasks list page with CRUD and real-time WebSocket updates.
 */
import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { Spinner, Modal, EmptyState, StatusBadge, PriorityBadge, ConfirmModal, Alert } from '../components/common/index.jsx';
import { tasksAPI, projectsAPI, authAPI } from '../api/index.js';
import { useTaskWebSocket } from '../hooks/useWebSocket.js';
import { useAuth } from '../contexts/AuthContext.jsx';

const STATUS_OPTS = ['pending', 'in_progress', 'completed', 'cancelled'];
const PRIORITY_OPTS = ['low', 'medium', 'high', 'urgent'];

function TaskForm({ initial = {}, onSave, loading, projects, users }) {
  const [form, setForm] = useState({
    title: initial.title || '',
    description: initial.description || '',
    status: initial.status || 'pending',
    priority: initial.priority || 'medium',
    project_id: initial.project?.id || '',
    assigned_to_id: initial.assigned_to?.id || '',
    deadline: initial.deadline ? initial.deadline.slice(0, 16) : '',
  });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
      <div className="mb-3">
        <label className="form-label fw-semibold">Task Title *</label>
        <input name="title" className="tf-input" value={form.title} onChange={handleChange} required placeholder="What needs to be done?" />
      </div>

      <div className="mb-3">
        <label className="form-label fw-semibold">Description</label>
        <textarea name="description" className="tf-input" rows={3} value={form.description} onChange={handleChange} placeholder="Add details..." />
      </div>

      <div className="row g-3 mb-3">
        <div className="col-6">
          <label className="form-label fw-semibold">Status</label>
          <select name="status" className="tf-input" value={form.status} onChange={handleChange}>
            {STATUS_OPTS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="col-6">
          <label className="form-label fw-semibold">Priority</label>
          <select name="priority" className="tf-input" value={form.priority} onChange={handleChange}>
            {PRIORITY_OPTS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-6">
          <label className="form-label fw-semibold">Project</label>
          <select name="project_id" className="tf-input" value={form.project_id} onChange={handleChange}>
            <option value="">— No project —</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="col-6">
          <label className="form-label fw-semibold">Assign To</label>
          <select name="assigned_to_id" className="tf-input" value={form.assigned_to_id} onChange={handleChange}>
            <option value="">— Unassigned —</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.full_name || u.username}</option>)}
          </select>
        </div>
      </div>

      <div className="mb-4">
        <label className="form-label fw-semibold">Deadline</label>
        <input type="datetime-local" name="deadline" className="tf-input" value={form.deadline} onChange={handleChange} />
      </div>

      <div className="d-flex gap-2 justify-content-end">
        <button type="submit" className="btn btn-tf-primary" disabled={loading}>
          {loading && <span className="spinner-border spinner-border-sm me-1" />}
          {initial.id ? 'Save Changes' : 'Create Task'}
        </button>
      </div>
    </form>
  );
}

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '', priority: '', project: '', search: '' });
  const [wsToast, setWsToast] = useState('');

  const isAdminOrManager = ['admin', 'manager'].includes(user?.role);

  // WebSocket handler
  const handleWsUpdate = useCallback(({ event, task }) => {
    if (event === 'created') {
      setTasks((prev) => [task, ...prev]);
      setWsToast(`New task: "${task.title}"`);
    } else if (event === 'updated') {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
    } else if (event === 'deleted') {
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
    }
    setTimeout(() => setWsToast(''), 4000);
  }, []);

  const { connected } = useTaskWebSocket(handleWsUpdate);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.project) params.project = filters.project;
      if (filters.search) params.search = filters.search;

      const [taskRes, projRes, userRes] = await Promise.all([
        tasksAPI.list(params),
        projectsAPI.list(),
        isAdminOrManager ? authAPI.listUsers() : Promise.resolve({ data: [] }),
      ]);
      setTasks(taskRes.data.results || taskRes.data);
      setProjects(projRes.data.results || projRes.data);
      setUsers(userRes.data.results || userRes.data);
    } catch { setError('Failed to load tasks.'); }
    finally { setLoading(false); }
  }, [filters, isAdminOrManager]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (form) => {
    setSaving(true);
    setError('');
    try {
      if (editTask?.id) await tasksAPI.update(editTask.id, form);
      else await tasksAPI.create(form);
      setShowModal(false);
      setEditTask(null);
      await load();
    } catch (e) {
      const data = e.response?.data;
      setError(typeof data === 'object' ? Object.values(data).flat().join(' ') : 'Save failed.');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await tasksAPI.delete(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch { setError('Delete failed.'); }
    finally { setDeleting(false); }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await tasksAPI.updateStatus(id, status);
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    } catch { setError('Status update failed.'); }
  };

  return (
    <AppLayout title="Tasks">
      {/* WS Toast */}
      {wsToast && (
        <div
          className="position-fixed"
          style={{ top: 80, right: 24, zIndex: 9999, maxWidth: 320 }}
        >
          <div className="alert alert-info alert-dismissible mb-0" style={{ borderRadius: 10 }}>
            <i className="bi bi-wifi me-2" />{wsToast}
          </div>
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Tasks</h4>
          <div className="d-flex align-items-center gap-2">
            <p className="text-muted mb-0">{tasks.length} task{tasks.length !== 1 ? 's' : ''}</p>
            <span
              className="badge"
              style={{
                background: connected ? '#D1FAE5' : '#FEE2E2',
                color: connected ? '#065F46' : '#991B1B',
                fontSize: '0.7rem',
              }}
            >
              {connected ? '● Live' : '○ Offline'}
            </span>
          </div>
        </div>
        {isAdminOrManager && (
          <button className="btn btn-tf-primary" onClick={() => { setEditTask(null); setShowModal(true); }}>
            <i className="bi bi-plus-lg me-1" /> New Task
          </button>
        )}
      </div>

      <Alert message={error} type="danger" onClose={() => setError('')} />

      {/* Filters */}
      <div className="tf-card mb-4">
        <div className="row g-2">
          <div className="col-12 col-md-4">
            <input
              className="tf-input"
              placeholder="Search tasks..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-2">
            <select className="tf-input" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="">All statuses</option>
              {STATUS_OPTS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <select className="tf-input" value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
              <option value="">All priorities</option>
              {PRIORITY_OPTS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="col-12 col-md-3">
            <select className="tf-input" value={filters.project} onChange={(e) => setFilters({ ...filters, project: e.target.value })}>
              <option value="">All projects</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="col-12 col-md-1">
            <button
              className="btn btn-outline-secondary w-100"
              onClick={() => setFilters({ status: '', priority: '', project: '', search: '' })}
              title="Reset filters"
            >
              <i className="bi bi-arrow-counterclockwise" />
            </button>
          </div>
        </div>
      </div>

      {/* Task Table */}
      {loading ? <Spinner /> : tasks.length === 0 ? (
        <EmptyState
          icon="bi-check2-square"
          title="No tasks found"
          message="Create your first task to get started."
          action={isAdminOrManager && (
            <button className="btn btn-tf-primary mt-2" onClick={() => setShowModal(true)}>
              <i className="bi bi-plus-lg me-1" /> Create Task
            </button>
          )}
        />
      ) : (
        <div className="tf-card p-0">
          <div className="table-responsive">
            <table className="table tf-table align-middle mb-0">
              <thead>
                <tr>
                  <th className="ps-4">Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Project</th>
                  <th>Assigned To</th>
                  <th>Deadline</th>
                  <th className="pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id}>
                    <td className="ps-4">
                      <div className="fw-semibold">{task.title}</div>
                      {task.description && (
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                          {task.description.slice(0, 60)}{task.description.length > 60 ? '…' : ''}
                        </div>
                      )}
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm border-0"
                        style={{ width: 120, borderRadius: 6, background: 'transparent' }}
                        value={task.status}
                        onChange={(e) => handleStatusChange(task.id, e.target.value)}
                      >
                        {STATUS_OPTS.map((s) => (
                          <option key={s} value={s}>{s.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </td>
                    <td><PriorityBadge priority={task.priority} /></td>
                    <td className="text-muted">{task.project?.name || '—'}</td>
                    <td>
                      {task.assigned_to ? (
                        <div className="d-flex align-items-center gap-1">
                          <div className="tf-avatar" style={{ width: 28, height: 28, fontSize: '0.7rem' }}>
                            {task.assigned_to.username[0].toUpperCase()}
                          </div>
                          <span style={{ fontSize: '0.875rem' }}>
                            {task.assigned_to.full_name || task.assigned_to.username}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.85rem' }}>
                      {task.deadline
                        ? new Date(task.deadline).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="pe-4">
                      {isAdminOrManager && (
                        <div className="d-flex gap-1">
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => { setEditTask(task); setShowModal(true); }}
                          >
                            <i className="bi bi-pencil" />
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleteTarget(task)}
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        show={showModal}
        onClose={() => { setShowModal(false); setEditTask(null); }}
        title={editTask?.id ? 'Edit Task' : 'New Task'}
      >
        <TaskForm
          initial={editTask || {}}
          onSave={handleSave}
          loading={saving}
          projects={projects}
          users={users}
        />
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        show={!!deleteTarget}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </AppLayout>
  );
}
