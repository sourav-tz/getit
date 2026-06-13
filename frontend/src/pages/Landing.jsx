import { Link } from 'react-router-dom';
import { MapPin, Star, MessageCircle, ShieldCheck, Search, Briefcase } from 'lucide-react';
import { SKILLS } from '../utils/constants';
import SkillIcon from '../components/SkillIcon';

const FEATURES = [
  { Icon: MapPin,       title: 'Nearby Workers',    desc: 'Find verified workers within 3–5 km of you instantly.' },
  { Icon: Star,         title: 'Trusted Reviews',   desc: 'Real ratings and work photos from past employers.' },
  { Icon: MessageCircle,title: 'Direct Chat',       desc: 'Message, send photos and voice notes — no middleman.' },
  { Icon: ShieldCheck,  title: 'No-Show Protection',desc: 'Flag system keeps everyone accountable.' },
];

export default function Landing() {
  const topSkills = SKILLS.slice(0, 8);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
        <span className="text-xl font-bold text-brand-600">Getit</span>
        <div className="flex gap-2">
          <Link to="/login"    className="btn-secondary btn-sm">Login</Link>
          <Link to="/register" className="btn-primary btn-sm">Sign Up</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-brand-600 text-white px-4 py-28 text-center">
        <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-3">
          Find Trusted Local Workers
        </h1>
        <p className="text-brand-100 text-base sm:text-lg mb-8 max-w-md mx-auto">
          Plumbers, electricians, cooks, maids and more — verified, rated, and near you.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/register?role=employer" className="btn bg-white text-brand-600 btn-lg font-bold shadow-lg">
            <Briefcase size={18} /> Hire a Worker
          </Link>
          <Link to="/register?role=worker" className="btn border-2 border-white text-white btn-lg">
            Join as Worker
          </Link>
        </div>
      </section>

      {/* Skills grid */}
      <section className="px-4 py-10">
        <h2 className="text-xl font-bold text-center text-gray-800 mb-6">What do you need?</h2>
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {topSkills.map((s) => (
            <Link
              key={s.value}
              to={`/search?skill=${s.value}`}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-brand-50 hover:bg-brand-100 transition-colors"
            >
              <SkillIcon name={s.icon} size={24} className="text-brand-600" />
              <span className="text-xs font-medium text-gray-700 text-center leading-tight">{s.label}</span>
            </Link>
          ))}
        </div>
        <div className="text-center mt-4">
          <Link to="/search" className="text-brand-600 text-sm font-medium hover:underline inline-flex items-center gap-1">
            <Search size={14} /> View all services
          </Link>
        </div>
      </section>

      <footer className="text-center py-20 text-xs text-gray-400">
        © {new Date().getFullYear()} Getit
      </footer>
    </div>
  );
}
