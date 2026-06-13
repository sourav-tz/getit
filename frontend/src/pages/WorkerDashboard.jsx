import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, MessageCircle, Eye, LogOut, Inbox } from 'lucide-react';
import toast from 'react-hot-toast';
import { getJobs, getMyWorkerProfile, updateMyProfile, acceptJob, declineJob, startJob, completeJob } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { JOB_STATUS_LABELS, getSkill } from '../utils/constants';
import StarRating from '../components/StarRating';
import AvailabilityBadge from '../components/AvailabilityBadge';

const AVAIL_OPTIONS = [
  { v: 'immediate', l: 'Available Now', dot: 'bg-green-500' },
  { v: 'today',     l: 'Today',         dot: 'bg-blue-500' },
  { v: 'tomorrow',  l: 'Tomorrow',      dot: 'bg-yellow-500' },
  { v: 'busy',      l: 'Busy',          dot: 'bg-red-500' },
];

export default function WorkerDashboard() {
  const { user, logout } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState('pending');

  const { data: profile } = useQuery({ queryKey: ['myProfile'], queryFn: getMyWorkerProfile });

  const { data: jobsData, isLoading } = useQuery({
    queryKey: ['myJobs', tab],
    queryFn: () => getJobs({ status: tab }),
  });

  const availMutation = useMutation({
    mutationFn: (availability) => updateMyProfile({ availability }),
    onSuccess: () => { qc.invalidateQueries(['myProfile']); toast.success('Availability updated'); },
  });

  const actionMutation = useMutation({
    mutationFn: ({ action, id }) => {
      if (action === 'accept')   return acceptJob(id);
      if (action === 'decline')  return declineJob(id);
      if (action === 'start')    return startJob(id);
      if (action === 'complete') return completeJob(id);
    },
    onSuccess: () => { qc.invalidateQueries(['myJobs']); toast.success('Updated!'); },
    onError:   (err) => toast.error(err.message || 'Failed'),
  });

  const jobs  = jobsData?.jobs || [];
  const avail = profile?.availability || 'immediate';

  return (
    <div className="min-h-screen bg-gray-50 max-w-lg mx-auto">
      {/* Header */}
      <div className="bg-brand-600 text-white px-4 pt-12 pb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <img
              src={user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'W')}&background=fff&color=8b4513&size=80`}
              className="w-12 h-12 rounded-full border-2 border-white/50"
              alt={user?.name}
            />
            <div>
              <p className="text-sm text-brand-200">Welcome back,</p>
              <h1 className="font-bold text-lg">{user?.name}</h1>
            </div>
          </div>
          <button onClick={logout} className="inline-flex items-center gap-1 text-brand-200 text-sm">
            <LogOut size={14} /> Logout
          </button>
        </div>

        {profile && (
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="bg-white/10 rounded-xl p-3 text-center">
              <StarRating value={profile.rating} size="xs" />
              <p className="text-xs text-brand-200 mt-1">{profile.reviewCount} reviews</p>
            </div>
            <div className="bg-white/10 rounded-xl p-3 text-center">
              <p className="text-lg font-bold">{profile.completedJobs}</p>
              <p className="text-xs text-brand-200">Jobs Done</p>
            </div>
            <div className="bg-white/10 rounded-xl p-3 text-center">
              <p className="text-lg font-bold">{profile.noShowCount}</p>
              <p className="text-xs text-brand-200">No-shows</p>
            </div>
          </div>
        )}

        {/* Availability */}
        <div>
          <p className="text-xs text-brand-200 mb-2">Your Availability</p>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {AVAIL_OPTIONS.map(({ v, l, dot }) => (
              <button
                key={v}
                onClick={() => availMutation.mutate(v)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  avail === v ? 'bg-white text-brand-700' : 'bg-white/10 text-white'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${avail === v ? dot : 'bg-white/50'}`} />
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-3 px-4 py-4">
        {[
          { to: '/profile/setup', Icon: Pencil,        label: 'Edit Profile' },
          { to: '/chats',         Icon: MessageCircle,  label: 'Messages' },
          { to: `/worker/${profile?._id}`, Icon: Eye,  label: 'My Page' },
        ].map(({ to, Icon, label }) => (
          <Link key={to} to={to} className="card p-3 flex flex-col items-center gap-1.5">
            <Icon size={20} className="text-brand-500" />
            <p className="text-xs font-medium text-gray-600">{label}</p>
          </Link>
        ))}
      </div>

      {/* Jobs */}
      <div className="px-4">
        <h2 className="font-bold text-gray-800 mb-3">Job Requests</h2>

        <div className="flex gap-1 bg-gray-200 rounded-xl p-1 mb-4">
          {[
            { v: 'pending',   l: 'New' },
            { v: 'accepted',  l: 'Accepted' },
            { v: 'completed', l: 'Done' },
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
            {[1, 2].map((n) => <div key={n} className="card p-4 animate-pulse h-24" />)}
          </div>
        )}

        {!isLoading && jobs.length === 0 && (
          <div className="card p-8 text-center">
            <Inbox size={32} className="mx-auto mb-2 text-gray-300" />
            <p className="text-gray-500 text-sm">No {tab} jobs</p>
          </div>
        )}

        <div className="space-y-3 pb-8">
          {jobs.map((job) => {
            const skill      = getSkill(job.skill);
            const statusInfo = JOB_STATUS_LABELS[job.status] || {};
            return (
              <div key={job._id} className="card p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-sm font-semibold">{job.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">From: {job.employer?.name}</p>
                  </div>
                  <span className={`badge ${statusInfo.color}`}>{statusInfo.label}</span>
                </div>
                {job.address && <p className="text-xs text-gray-500 mb-3">{job.address}</p>}

                <div className="flex gap-2">
                  <Link to="/chats" className="btn-ghost btn-sm flex-1 text-center inline-flex items-center justify-center gap-1">
                    <MessageCircle size={13} /> Chat
                  </Link>
                  {job.status === 'pending' && (
                    <>
                      <button onClick={() => actionMutation.mutate({ action: 'accept',  id: job._id })} className="btn-primary btn-sm flex-1">Accept</button>
                      <button onClick={() => actionMutation.mutate({ action: 'decline', id: job._id })} className="btn-secondary btn-sm flex-1">Decline</button>
                    </>
                  )}
                  {job.status === 'accepted' && (
                    <button onClick={() => actionMutation.mutate({ action: 'start', id: job._id })} className="btn-primary btn-sm flex-1">Start Job</button>
                  )}
                  {job.status === 'in_progress' && !job.workerMarkedDone && (
                    <button onClick={() => actionMutation.mutate({ action: 'complete', id: job._id })} className="btn-primary btn-sm flex-1">Mark Done</button>
                  )}
                  {job.status === 'completed' && !job.workerReviewed && (
                    <Link to={`/jobs/${job._id}/review`} className="btn-primary btn-sm flex-1 text-center">Leave Review</Link>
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
