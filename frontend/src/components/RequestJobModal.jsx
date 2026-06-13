import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { X, MapPin, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { createJob } from '../utils/api';
import { useGeolocation } from '../hooks/useGeolocation';
import { getSkill } from '../utils/constants';
import SkillIcon from './SkillIcon';

export default function RequestJobModal({ worker, workerProfile, onClose }) {
  const navigate = useNavigate();
  const { coords, getCurrentPosition, loading: geoLoading } = useGeolocation();

  const [form, setForm] = useState({
    title: '',
    description: '',
    address: '',
    skill: workerProfile?.skills?.[0] || '',
    scheduledAt: '',
  });

  const mutation = useMutation({
    mutationFn: () =>
      createJob({
        workerId: worker._id,
        ...form,
        location: coords ? { type: 'Point', coordinates: [coords.lng, coords.lat] } : undefined,
      }),
    onSuccess: () => {
      toast.success('Job request sent!');
      onClose();
      navigate('/dashboard/employer');
    },
    onError: (err) => toast.error(err.message || 'Failed to send request'),
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Send Job Request</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
          </div>

          <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-xl">
            <img
              src={worker?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(worker?.name || 'W')}&size=40&background=8b4513&color=fff`}
              className="w-10 h-10 rounded-full"
              alt=""
            />
            <div>
              <p className="font-semibold text-sm">{worker?.name}</p>
              <p className="text-xs text-gray-500">
                {workerProfile?.skills?.map((s) => getSkill(s).label).join(', ')}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Skill Needed *</label>
              <select className="input" value={form.skill} onChange={set('skill')}>
                {workerProfile?.skills?.map((s) => {
                  const skill = getSkill(s);
                  return <option key={s} value={s}>{skill.label}</option>;
                })}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job Title *</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. Fix leaking kitchen tap"
                maxLength={120}
                value={form.title}
                onChange={set('title')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
              <textarea
                className="input resize-none"
                rows={3}
                maxLength={500}
                placeholder="Describe the problem or what needs to be done…"
                value={form.description}
                onChange={set('description')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your Address *</label>
              <input
                type="text"
                className="input"
                placeholder="House no, Street, Area, City"
                value={form.address}
                onChange={set('address')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Date/Time (optional)</label>
              <input
                type="datetime-local"
                className="input"
                value={form.scheduledAt}
                onChange={set('scheduledAt')}
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>

            {!coords ? (
              <button
                type="button"
                className="btn-secondary btn-sm w-full"
                onClick={getCurrentPosition}
                disabled={geoLoading}
              >
                <MapPin size={14} />
                {geoLoading ? 'Getting location…' : 'Add My Location (recommended)'}
              </button>
            ) : (
              <p className="text-xs text-green-600 flex items-center justify-center gap-1">
                <MapPin size={12} /> Location added
              </p>
            )}
          </div>

          <button
            className="btn-primary btn-lg w-full mt-5"
            disabled={!form.title.trim() || !form.address.trim() || !form.skill || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : null}
            {mutation.isPending ? 'Sending…' : 'Send Job Request'}
          </button>
          <p className="text-xs text-gray-400 text-center mt-2">
            Payment handled directly — cash / UPI offline
          </p>
        </div>
      </div>
    </div>
  );
}
