/**
 * Projects list page with CRUD.
 */
import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { Spinner, Modal, EmptyState, ConfirmModal, Alert } from '../components/common/index.jsx';
import { projectsAPI, authAPI } from '../api/index.js';
import { useAuth } from '../contexts/AuthContext.jsx';

const STATUS_OPTS = ['active', 'completed', 'on_hold', 'cancelled'];

function ProjectForm({ initial = {}, onSave, loading, users }) {
  const [form, setForm] = useState({
    name: initial.name || '',
    description: initial.description || '',
    status: initial.status || 'active',
    deadline: initial.deadline || '',
    member_ids: initial.members?.map((m) => m.id) || [],
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const toggleMember = (id) => {
    setForm((f) => ({
      ...f,
      member_ids: f.member_ids.includes(id)
        ? f.member_ids.filter((m) => m !== id)
        : [...f.member_ids, id],
    }));
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
      <div className="mb-3">
        <label className="form-label fw-semibold">Project Name *</label>
        <input name="name" className="tf-input" value={form.name} onChange={handleChange} required placeholder="e.g. Website Redesign" />
      </div>

      <div className="mb-3">
        <label className="form-label fw-semibold">Description</label>
        <textarea name="description" className="tf-input" rows={3} value={form.description} onChange={handleChange} placeholder="What is this project about?" />
      </div>

      <div className="row g-3 mb-3">
        <div className="col-6">
          <label className="form-label fw-semibold">Status</label>
          <select name="status" className="tf-input" value={form.status} onChange={handleChange}>
            {STATUS_OPTS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="col-6">
          <label className="form-label fw-semibold">Deadline</label>
          <input type="date" name="deadline" className="tf-input" value={form.deadline} onChange={handleChange} />
        </div>
      </div>

      {users?.length > 0 && (
        <div className="mb-4">
          <label className="form-label fw-semibold">Team Members</label>
          <div style={{ maxHeight: 160, overflowY: 'auto', border: '1px solid var(--tf-border)', borderRadius: 8, padding: '0.5rem' }}>
            {users.map((u) => (
              <label key={u.id} className="d-flex align-items-center gap-2 py-1 px-2" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.member_ids.includes(u.id)}
                  onChange={() => toggleMember(u.id)}
                />
                <div className="tf-avatar" style={{ width: 28, height: 28, fontSize: '0.7rem' }}>{u.username[0].toUpperCase()}</div>
                <span style={{ fontSize: '0.9rem' }}>{u.full_name || u.username}</span>
                <span className={`role-badge role-${u.role} ms-auto`}>{u.role}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="d-flex gap-2 justify-content-end">
        <button type="submit" className="btn btn-tf-primary" disabled={loading}>
          {loading ? <span className="spinner-border spinner-border-sm me-1" /> : null}
          {initial.id ? 'Save Changes' : 'Create Project'}
        </button>
      </div>
    </form>
  );
}

export default function ProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const isAdminOrManager = ['admin', 'manager'].includes(user?.role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      const [projRes, userRes] = await Promise.all([
        projectsAPI.list(params),
        isAdminOrManager ? authAPI.listUsers() : Promise.resolve({ data: [] }),
      ]);
      setProjects(projRes.data.results || projRes.data);
      setUsers(userRes.data.results || userRes.data);
    } catch { setError('Failed to load projects.'); }
    finally { setLoading(false); }
  }, [statusFilter, search, isAdminOrManager]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (form) => {
    setSaving(true);
    setError('');
    try {
      if (editProject?.id) {
        await projectsAPI.update(editProject.id, form);
      } else {
        await projectsAPI.create(form);
      }
      setShowModal(false);
      setEditProject(null);
      await load();
    } catch (e) {
      const data = e.response?.data;
      setError(typeof data === 'object' ? Object.values(data).flat().join(' ') : 'Save failed.');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await projectsAPI.delete(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch { setError('Delete failed.'); }
    finally { setDeleting(false); }
  };

  const openEdit = (project) => { setEditProject(project); setShowModal(true); };
  const openCreate = () => { setEditProject(null); setShowModal(true); };

  const statusColor = {
    active: 'var(--tf-success)', completed: '#6C47FF',
    on_hold: 'var(--tf-warning)', cancelled: 'var(--tf-danger)',
  };

  return (
    <AppLayout title="Projects">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Projects</h4>
          <p className="text-muted mb-0">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        {isAdminOrManager && (
          <button className="btn btn-tf-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" /> New Project
          </button>
        )}
      </div>

      <Alert message={error} type="danger" onClose={() => setError('')} />

      {/* Filters */}
      <div className="tf-card mb-4">
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <div className="input-group">
              <span className="input-group-text"><i className="bi bi-search" /></span>
              <input
                className="tf-input"
                style={{ borderRadius: '0 8px 8px 0' }}
                placeholder="Search projects..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-3">
            <select className="tf-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              {STATUS_OPTS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? <Spinner /> : projects.length === 0 ? (
        <EmptyState
          icon="bi-folder2-open"
          title="No projects found"
          message={isAdminOrManager ? 'Create your first project to get started.' : 'You have not been added to any projects yet.'}
          action={isAdminOrManager && (
            <button className="btn btn-tf-primary mt-2" onClick={openCreate}>
              <i className="bi bi-plus-lg me-1" /> Create Project
            </button>
          )}
        />
      ) : (
        <div className="row g-3">
          {projects.map((project) => (
            <div key={project.id} className="col-12 col-md-6 col-xl-4">
              <div className="tf-card h-100">
                <div className="d-flex align-items-start justify-content-between mb-2">
                  <div style={{ flex: 1 }}>
                    <h6 className="fw-bold mb-1">{project.name}</h6>
                    <span
                      className="badge"
                      style={{
                        background: statusColor[project.status] + '22',
                        color: statusColor[project.status],
                        borderRadius: 6,
                        fontSize: '0.75rem',
                      }}
                    >
                      {project.status.replace('_', ' ')}
                    </span>
                  </div>
                  {isAdminOrManager && (
                    <div className="dropdown">
                      <button className="btn btn-sm" data-bs-toggle="dropdown">
                        <i className="bi bi-three-dots-vertical" />
                      </button>
                      <ul className="dropdown-menu dropdown-menu-end">
                        <li>
                          <button className="dropdown-item" onClick={() => openEdit(project)}>
                            <i className="bi bi-pencil me-2" />Edit
                          </button>
                        </li>
                        <li>
                          <button className="dropdown-item text-danger" onClick={() => setDeleteTarget(project)}>
                            <i className="bi bi-trash me-2" />Delete
                          </button>
                        </li>
                      </ul>
                    </div>
                  )}
                </div>

                {project.description && (
                  <p className="text-muted mb-3" style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>
                    {project.description.slice(0, 100)}{project.description.length > 100 ? '…' : ''}
                  </p>
                )}

                {/* Progress bar */}
                <div className="mb-3">
                  <div className="d-flex justify-content-between mb-1" style={{ fontSize: '0.8rem' }}>
                    <span className="text-muted">Progress</span>
                    <span className="fw-semibold">{project.completion_percentage}%</span>
                  </div>
                  <div className="progress" style={{ height: 6, borderRadius: 3 }}>
                    <div
                      className="progress-bar"
                      style={{
                        width: `${project.completion_percentage}%`,
                        background: 'var(--tf-primary)',
                        borderRadius: 3,
                      }}
                    />
                  </div>
                </div>

                <div className="d-flex gap-3 text-muted" style={{ fontSize: '0.8rem' }}>
                  <span><i className="bi bi-list-task me-1" />{project.task_count} tasks</span>
                  <span><i className="bi bi-people me-1" />{project.members?.length || 0} members</span>
                  {project.deadline && (
                    <span><i className="bi bi-calendar me-1" />{project.deadline}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        show={showModal}
        onClose={() => { setShowModal(false); setEditProject(null); }}
        title={editProject?.id ? 'Edit Project' : 'New Project'}
      >
        <ProjectForm
          initial={editProject || {}}
          onSave={handleSave}
          loading={saving}
          users={users}
        />
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        show={!!deleteTarget}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All tasks in this project will also be deleted.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </AppLayout>
  );
}
