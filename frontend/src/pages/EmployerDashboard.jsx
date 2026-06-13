import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, MessageCircle, CheckCircle, Flag, LogOut, Inbox } from 'lucide-react';
import toast from 'react-hot-toast';
import { getJobs, cancelJob, completeJob, reportNoShow } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { JOB_STATUS_LABELS, getSkill } from '../utils/constants';
import { formatDistanceToNow } from 'date-fns';

export default function EmployerDashboard() {
  const { user, logout } = useAuth();
  const qc  = useQueryClient();
  const [tab, setTab] = useState('active');

  const { data: jobsData, isLoading } = useQuery({
    queryKey: ['myJobs', tab],
    queryFn: () => getJobs({ status: tab }),
  });

  const actionMutation = useMutation({
    mutationFn: ({ action, id, data }) => {
      if (action === 'cancel')  return cancelJob(id);
      if (action === 'complete') return completeJob(id);
      if (action === 'noshow')  return reportNoShow(id, data);
    },
    onSuccess: () => { qc.invalidateQueries(['myJobs']); toast.success('Updated!'); },
    onError:   (err) => toast.error(err.message || 'Failed'),
  });

  const jobs          = jobsData?.jobs || [];
  const activeStatuses = ['pending', 'accepted', 'in_progress'];
  const filtered      = tab === 'active' ? jobs.filter((j) => activeStatuses.includes(j.status)) : jobs;

  return (
    <div className="min-h-screen bg-gray-50 max-w-lg mx-auto">
      {/* Header */}
      <div className="bg-white px-4 pt-12 pb-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-brand-600">Getit</h1>
            <p className="text-sm text-gray-500">Hello, {user?.name?.split(' ')[0]}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/chats" className="btn-ghost btn-sm">
              <MessageCircle size={18} />
            </Link>
            <button onClick={logout} className="inline-flex items-center gap-1 text-sm text-gray-500">
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </div>

      {/* Find workers CTA */}
      <div className="px-4 py-4">
        <Link to="/search" className="btn-primary btn-lg w-full inline-flex items-center justify-center gap-2">
          <Search size={18} /> Find a Worker Near Me
        </Link>
      </div>

      {/* Jobs section */}
      <div className="px-4">
        <h2 className="font-bold text-gray-800 mb-3">My Job Requests</h2>

        <div className="flex gap-1 bg-gray-200 rounded-xl p-1 mb-4">
          {[
            { v: 'active',    l: 'Active' },
            { v: 'completed', l: 'Done' },
            { v: 'cancelled', l: 'Cancelled' },
          ].map(({ v, l }) => (
            <button
              key={v}
              onClick={() => setTab(v)}
              className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-all ${
                tab === v ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {isLoading && (
          <div className="space-y-3">
            {[1, 2].map((n) => <div key={n} className="card p-4 animate-pulse h-28" />)}
          </div>
        )}

        {!isLoading && filtered.length === 0 && (
          <div className="card p-8 text-center">
            <Inbox size={32} className="mx-auto mb-2 text-gray-300" />
            <p className="text-gray-500 text-sm">No jobs here yet</p>
            <Link to="/search" className="btn-primary btn-sm mt-3 inline-flex items-center gap-1">
              <Search size={14} /> Find a Worker
            </Link>
          </div>
        )}

        <div className="space-y-3 pb-8">
          {filtered.map((job) => {
            const statusInfo = JOB_STATUS_LABELS[job.status] || {};
            const canCancel  = ['pending', 'accepted'].includes(job.status);
            const canDone    = ['accepted', 'in_progress'].includes(job.status) && !job.employerMarkedDone;
            const canNoShow  = job.status === 'accepted';

            return (
              <div key={job._id} className="card p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{job.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <img
                        src={job.worker?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(job.worker?.name || 'W')}&size=20&background=8b4513&color=fff`}
                        className="w-5 h-5 rounded-full"
                        alt=""
                      />
                      <p className="text-xs text-gray-500">{job.worker?.name}</p>
                    </div>
                  </div>
                  <span className={`badge ml-2 shrink-0 ${statusInfo.color}`}>{statusInfo.label}</span>
                </div>

                <p className="text-xs text-gray-400 mb-3">
                  {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}
                </p>

                <div className="flex flex-wrap gap-2">
                  <Link to="/chats" className="btn-ghost btn-sm inline-flex items-center gap-1">
                    <MessageCircle size={13} /> Chat
                  </Link>
                  {canDone && (
                    <button
                      onClick={() => actionMutation.mutate({ action: 'complete', id: job._id })}
                      className="btn-primary btn-sm inline-flex items-center gap-1"
                    >
                      <CheckCircle size={13} /> Mark Done
                    </button>
                  )}
                  {job.status === 'completed' && !job.employerReviewed && (
                    <Link to={`/jobs/${job._id}/review`} className="btn-primary btn-sm">
                      Rate Worker
                    </Link>
                  )}
                  {canNoShow && (
                    <button
                      onClick={() => actionMutation.mutate({ action: 'noshow', id: job._id, data: { reason: "Didn't show up" } })}
                      className="btn-ghost btn-sm text-red-500 inline-flex items-center gap-1"
                    >
                      <Flag size={12} /> No-show
                    </button>
                  )}
                  {canCancel && (
                    <button
                      onClick={() => { if (confirm('Cancel this job request?')) actionMutation.mutate({ action: 'cancel', id: job._id }); }}
                      className="btn-ghost btn-sm text-gray-400"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
