/**
 * Dashboard chart components using Chart.js + react-chartjs-2.
 */
import React from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const COLORS = ['#6C47FF', '#3B82F6', '#10B981', '#F59E0B', '#EF4444'];

export function TaskStatusPieChart({ tasksByStatus }) {
  if (!tasksByStatus?.length) return <p className="text-muted text-center py-4">No data</p>;

  const data = {
    labels: tasksByStatus.map((t) => t.status.replace('_', ' ')),
    datasets: [{
      data: tasksByStatus.map((t) => t.count),
      backgroundColor: COLORS,
      borderWidth: 0,
      hoverOffset: 8,
    }],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { position: 'bottom', labels: { padding: 16, font: { size: 12 } } },
    },
  };

  return <Pie data={data} options={options} />;
}

export function WorkloadBarChart({ workload }) {
  if (!workload?.length) return <p className="text-muted text-center py-4">No data</p>;

  const data = {
    labels: workload.map((w) => w.full_name || w.user),
    datasets: [
      {
        label: 'Completed',
        data: workload.map((w) => w.completed),
        backgroundColor: '#10B981',
        borderRadius: 6,
      },
      {
        label: 'In Progress',
        data: workload.map((w) => w.in_progress),
        backgroundColor: '#3B82F6',
        borderRadius: 6,
      },
      {
        label: 'Pending',
        data: workload.map((w) => w.pending),
        backgroundColor: '#F59E0B',
        borderRadius: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { position: 'bottom' },
    },
    scales: {
      x: { stacked: true, grid: { display: false } },
      y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1 } },
    },
  };

  return <Bar data={data} options={options} />;
}
