import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { sendOTP, verifyOTP } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [phone,   setPhone]   = useState('');
  const [otp,     setOtp]     = useState('');
  const [step,    setStep]    = useState('phone');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone)) { toast.error('Enter a valid 10-digit Indian mobile number'); return; }
    setLoading(true);
    try {
      const res = await sendOTP({ phone });
      if (res.isNewUser) {
        toast.success('New number! Please register first.');
        navigate(`/register?phone=${phone}`);
        return;
      }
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
      const res = await verifyOTP({ phone, otp });
      login(res.token, res.user);
      toast.success(`Welcome back, ${res.user.name}!`);
      navigate(res.user.role === 'worker' ? '/dashboard/worker' : '/dashboard/employer');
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
        <h1 className="text-xl font-bold text-gray-800 mb-1">Welcome back</h1>
        <p className="text-sm text-gray-500 mb-6">Log in with your mobile number</p>

        {step === 'phone' ? (
          <form onSubmit={handleSendOTP} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
              <div className="flex">
                <span className="flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-100 text-gray-600 text-sm">+91</span>
                <input
                  type="tel" inputMode="numeric" maxLength={10} placeholder="9876543210"
                  className="input rounded-l-none"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn-primary btn-lg w-full" disabled={loading}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : null}
              {loading ? 'Sending…' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <p className="text-sm text-gray-600">
              OTP sent to <strong>+91 {phone}</strong>{' '}
              <button type="button" className="text-brand-500 underline" onClick={() => { setStep('phone'); setOtp(''); }}>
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
              {loading ? 'Verifying…' : 'Verify & Login'}
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-sm text-gray-500">
          New here?{' '}
          <Link to="/register" className="text-brand-600 font-medium hover:underline">Create account</Link>
        </p>
      </div>
    </div>
  );
}
