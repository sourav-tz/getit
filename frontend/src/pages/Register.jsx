import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, Wrench, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { sendOTP, verifyOTP } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const prefillPhone = params.get('phone') || '';
  const prefillRole  = params.get('role')  || '';

  const [step, setStep]     = useState('details');
  const [loading, setLoading] = useState(false);
  const [form, setForm]     = useState({ phone: prefillPhone, name: '', role: prefillRole });
  const [otp, setOtp]       = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmitDetails = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(form.phone)) { toast.error('Enter a valid 10-digit Indian mobile number'); return; }
    if (form.name.trim().length < 2)       { toast.error('Enter your full name'); return; }
    if (!form.role)                        { toast.error('Select your role'); return; }

    setLoading(true);
    try {
      await sendOTP({ phone: form.phone, name: form.name.trim(), role: form.role });
      setStep('otp');
      toast.success('OTP sent!');
    } catch (err) {
      toast.error(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) { toast.error('Enter the 6-digit OTP'); return; }
    setLoading(true);
    try {
      const res = await verifyOTP({ phone: form.phone, otp, name: form.name.trim(), role: form.role });
      login(res.token, res.user);
      toast.success(`Welcome to Getit, ${res.user.name}!`);
      navigate(res.user.role === 'worker' ? '/profile/setup' : '/dashboard/employer');
    } catch (err) {
      toast.error(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="card p-6 w-full max-w-sm">
        <Link to="/" className="text-brand-500 font-bold text-2xl block mb-6">Getit</Link>
        <h1 className="text-xl font-bold text-gray-800 mb-1">Create your account</h1>
        <p className="text-sm text-gray-500 mb-6">Free — no credit card needed</p>

        {step === 'details' ? (
          <form onSubmit={handleSubmitDetails} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">I am a…</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { r: 'employer', Icon: Briefcase, top: 'Hiring', sub: 'Find workers' },
                  { r: 'worker',   Icon: Wrench,    top: 'Working', sub: 'Get hired' },
                ].map(({ r, Icon, top, sub }) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, role: r }))}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-sm font-semibold transition-colors ${
                      form.role === r
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-gray-200 text-gray-600'
                    }`}
                  >
                    <Icon size={22} />
                    {top}
                    <span className="text-xs font-normal text-gray-500">{sub}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input type="text" placeholder="Ramesh Kumar" className="input" value={form.name} onChange={set('name')} required />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
              <div className="flex">
                <span className="flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-100 text-gray-600 text-sm">+91</span>
                <input
                  type="tel" inputMode="numeric" maxLength={10} placeholder="9876543210"
                  className="input rounded-l-none"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '') }))}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary btn-lg w-full" disabled={loading}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : null}
              {loading ? 'Sending OTP…' : 'Get OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <p className="text-sm text-gray-600">
              OTP sent to <strong>+91 {form.phone}</strong>{' '}
              <button type="button" className="text-brand-500 underline" onClick={() => { setStep('details'); setOtp(''); }}>
                Change
              </button>
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Enter OTP</label>
              <input
                type="tel" inputMode="numeric" maxLength={6} placeholder="123456" autoFocus
                className="input text-center text-xl tracking-widest"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>
            <button type="submit" className="btn-primary btn-lg w-full" disabled={loading}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : null}
              {loading ? 'Verifying…' : 'Create Account'}
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-600 font-medium hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
