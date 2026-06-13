import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { updateMyProfile } from '../utils/api';
import { SKILLS } from '../utils/constants';
import { useGeolocation } from '../hooks/useGeolocation';
import SkillIcon from '../components/SkillIcon';

const LANGUAGES = ['Hindi', 'English', 'Bengali', 'Telugu', 'Marathi', 'Tamil', 'Gujarati', 'Kannada', 'Odia', 'Punjabi'];

const AVAIL_OPTIONS = [
  { v: 'immediate', l: 'Available Now', dot: 'bg-green-500' },
  { v: 'today',     l: 'Today',         dot: 'bg-blue-500' },
  { v: 'tomorrow',  l: 'Tomorrow',      dot: 'bg-yellow-500' },
  { v: 'busy',      l: 'Busy',          dot: 'bg-red-500' },
];

export default function WorkerProfileSetup() {
  const navigate = useNavigate();
  const { coords, loading: geoLoading, error: geoError, getCurrentPosition } = useGeolocation();

  const [step, setSaving_step] = useState(1);
  const [saving, setSaving]    = useState(false);
  const [form, setForm]        = useState({
    skills: [], bio: '', experience: 0, dailyRate: '',
    availability: 'immediate', city: '', area: '', languages: ['Hindi'],
  });

  const toggleSkill = (val) =>
    setForm((f) => ({
      ...f,
      skills: f.skills.includes(val)
        ? f.skills.filter((s) => s !== val)
        : f.skills.length < 5 ? [...f.skills, val] : f.skills,
    }));

  const toggleLang = (l) =>
    setForm((f) => ({
      ...f,
      languages: f.languages.includes(l) ? f.languages.filter((x) => x !== l) : [...f.languages, l],
    }));

  const handleSave = async () => {
    if (form.skills.length === 0) { toast.error('Select at least one skill'); return; }
    if (!coords)                  { toast.error('Please share your location'); return; }
    setSaving(true);
    try {
      await updateMyProfile({
        ...form,
        dailyRate: form.dailyRate ? parseInt(form.dailyRate) : 0,
        location: { type: 'Point', coordinates: [coords.lng, coords.lat] },
        isProfileComplete: true,
      });
      toast.success('Profile saved!');
      navigate('/dashboard/worker');
    } catch (err) {
      toast.error(err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <span className="text-brand-500 font-bold text-2xl">Getit</span>
        <span className="text-gray-400">›</span>
        <span className="text-gray-700 font-medium">Setup Profile</span>
      </div>

      {/* Progress */}
      <div className="flex gap-2 mb-6">
        {[1, 2, 3].map((n) => (
          <div key={n} className={`h-1.5 flex-1 rounded-full transition-colors ${n <= step ? 'bg-brand-500' : 'bg-gray-200'}`} />
        ))}
      </div>

      {step === 1 && (
        <div>
          <h2 className="text-lg font-bold mb-1">Your Skills</h2>
          <p className="text-sm text-gray-500 mb-4">Select up to 5 skills you offer</p>
          <div className="grid grid-cols-3 gap-2">
            {SKILLS.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => toggleSkill(s.value)}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-xs font-medium transition-all ${
                  form.skills.includes(s.value)
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-gray-200 text-gray-600'
                }`}
              >
                <SkillIcon name={s.icon} size={22} className={form.skills.includes(s.value) ? 'text-brand-600' : 'text-gray-500'} />
                {s.label}
              </button>
            ))}
          </div>
          <button
            className="btn-primary btn-lg w-full mt-6"
            disabled={form.skills.length === 0}
            onClick={() => setSaving_step(2)}
          >
            Next ({form.skills.length} selected)
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold">About You</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bio (optional)</label>
            <textarea
              className="input resize-none" rows={3} maxLength={300}
              placeholder="Briefly describe your experience and work style…"
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            />
            <p className="text-xs text-gray-400 mt-1">{form.bio.length}/300</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Experience (years)</label>
              <input
                type="number" inputMode="numeric" min={0} max={50} className="input"
                value={form.experience}
                onChange={(e) => setForm((f) => ({ ...f, experience: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Daily Rate (₹)</label>
              <input
                type="number" inputMode="numeric" min={0} className="input" placeholder="e.g. 800"
                value={form.dailyRate}
                onChange={(e) => setForm((f) => ({ ...f, dailyRate: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Languages</label>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l} type="button" onClick={() => toggleLang(l)}
                  className={`badge cursor-pointer transition-colors ${
                    form.languages.includes(l) ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button className="btn-secondary btn-lg flex-1" onClick={() => setSaving_step(1)}>Back</button>
            <button className="btn-primary btn-lg flex-1"  onClick={() => setSaving_step(3)}>Next</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold">Location & Availability</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Availability</label>
            <div className="grid grid-cols-2 gap-2">
              {AVAIL_OPTIONS.map(({ v, l, dot }) => (
                <button
                  key={v} type="button"
                  onClick={() => setForm((f) => ({ ...f, availability: v }))}
                  className={`inline-flex items-center justify-center gap-2 p-3 rounded-xl border-2 text-sm font-medium transition-colors ${
                    form.availability === v ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 text-gray-600'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${dot}`} />
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <input type="text" className="input" placeholder="Delhi"
                value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Area</label>
              <input type="text" className="input" placeholder="Lajpat Nagar"
                value={form.area} onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))} />
            </div>
          </div>

          <div className="p-4 rounded-xl border-2 border-dashed border-gray-300">
            {coords ? (
              <div className="flex items-center gap-2 text-green-700">
                <MapPin size={18} className="shrink-0" />
                <div>
                  <p className="font-medium text-sm">Location captured</p>
                  <p className="text-xs text-gray-500">{coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</p>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-3">Share your location so employers can find you</p>
                <button type="button" className="btn-secondary btn-md" onClick={getCurrentPosition} disabled={geoLoading}>
                  <MapPin size={14} />
                  {geoLoading ? 'Getting location…' : 'Use My Location'}
                </button>
                {geoError && <p className="text-xs text-red-500 mt-2">{geoError}</p>}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button className="btn-secondary btn-lg flex-1" onClick={() => setSaving_step(2)}>Back</button>
            <button className="btn-primary btn-lg flex-1" disabled={saving || !coords} onClick={handleSave}>
              {saving ? <Loader2 size={16} className="animate-spin" /> : null}
              {saving ? 'Saving…' : 'Finish Setup'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
