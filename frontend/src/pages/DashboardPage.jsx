/**
 * Dashboard page with stats, charts, and recent tasks.
 */
import React, { useEffect, useState, useCallback } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { TaskStatusPieChart, WorkloadBarChart } from '../components/charts/DashboardCharts.jsx';
import { Spinner, StatusBadge, PriorityBadge } from '../components/common/index.jsx';
import { projectsAPI } from '../api/index.js';
import { useAuth } from '../contexts/AuthContext.jsx';

function StatCard({ icon, label, value, color, iconBg }) {
  return (
    <div className="tf-stat-card">
      <div className="tf-stat-icon" style={{ background: iconBg }}>
        <i className={`bi ${icon}`} style={{ color }} />
      </div>
      <div>
        <div className="text-muted" style={{ fontSize: '0.8rem' }}>{label}</div>
        <div className="fw-bold" style={{ fontSize: '1.6rem', lineHeight: 1.2 }}>{value}</div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await projectsAPI.dashboardSummary();
      setSummary(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return (
    <AppLayout title="Dashboard">
      <Spinner />
    </AppLayout>
  );

  return (
    <AppLayout title="Dashboard">
      {/* Greeting */}
      <div className="mb-4">
        <h4 className="fw-bold mb-1">
          Good day, {user?.first_name || user?.username}! 👋
        </h4>
        <p className="text-muted">Here's an overview of your workspace.</p>
      </div>

      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard icon="bi-folder2-open" label="Total Projects" value={summary?.total_projects ?? 0}
            color="#6C47FF" iconBg="#EDE9FE" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard icon="bi-list-task" label="Total Tasks" value={summary?.total_tasks ?? 0}
            color="#3B82F6" iconBg="#DBEAFE" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard icon="bi-check-circle" label="Completed" value={summary?.completed_tasks ?? 0}
            color="#10B981" iconBg="#D1FAE5" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard icon="bi-clock-history" label="In Progress" value={summary?.in_progress_tasks ?? 0}
            color="#F59E0B" iconBg="#FEF3C7" />
        </div>
      </div>

      {/* Charts */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-5">
          <div className="tf-card">
            <h6 className="fw-bold mb-3">Tasks by Status</h6>
            <TaskStatusPieChart tasksByStatus={summary?.tasks_by_status} />
          </div>
        </div>
        <div className="col-12 col-lg-7">
          <div className="tf-card">
            <h6 className="fw-bold mb-3">Team Workload</h6>
            <WorkloadBarChart workload={summary?.workload_per_user} />
          </div>
        </div>
      </div>

      {/* Recent Tasks */}
      <div className="tf-card">
        <h6 className="fw-bold mb-3">Recent Tasks</h6>
        {summary?.recent_tasks?.length ? (
          <div className="table-responsive">
            <table className="table tf-table align-middle mb-0">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Assigned To</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent_tasks.map((task) => (
                  <tr key={task.id}>
                    <td className="fw-semibold">{task.title}</td>
                    <td className="text-muted">{task.project?.name || '—'}</td>
                    <td><StatusBadge status={task.status} /></td>
                    <td><PriorityBadge priority={task.priority} /></td>
                    <td>{task.assigned_to?.full_name || task.assigned_to?.username || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted text-center py-3">No tasks yet.</p>
        )}
      </div>
    </AppLayout>
  );
}
