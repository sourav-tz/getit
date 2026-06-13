import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin, CheckCircle, Flag, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { getWorkerProfile, getWorkerReviews } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { SKILLS } from '../utils/constants';
import StarRating from '../components/StarRating';
import AvailabilityBadge from '../components/AvailabilityBadge';
import ReviewCard from '../components/ReviewCard';
import PhotoGallery from '../components/PhotoGallery';
import RequestJobModal from '../components/RequestJobModal';
import SkillIcon from '../components/SkillIcon';

export default function WorkerPublicProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab]           = useState('about');
  const [showJobModal, setShow] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['worker', id],
    queryFn: () => getWorkerProfile(id),
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['reviews', id],
    queryFn: () => getWorkerReviews(profile?.user?._id),
    enabled: !!profile?.user?._id,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4 max-w-lg mx-auto animate-pulse">
        <div className="card p-6">
          <div className="flex gap-4">
            <div className="w-20 h-20 bg-gray-200 rounded-full" />
            <div className="flex-1 space-y-3">
              <div className="h-5 bg-gray-200 rounded w-2/3" />
              <div className="h-4 bg-gray-200 rounded w-1/2" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) return <div className="min-h-screen flex items-center justify-center text-gray-500">Worker not found</div>;

  const workerUser = profile.user;
  const reviews    = reviewsData?.reviews || [];
  const isFlagged  = (workerUser?.flagCount || 0) >= 3;

  const handleHire = () => {
    if (!user) { toast.error('Please login to hire workers'); navigate('/login'); return; }
    if (user.role !== 'employer') { toast.error('Only employers can send job requests'); return; }
    setShow(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 max-w-lg mx-auto">
      {/* Header card */}
      <div className="bg-white px-4 pt-12 pb-6 relative">
        <button onClick={() => navigate(-1)} className="absolute top-4 left-4 btn-ghost btn-sm inline-flex items-center gap-1">
          <ArrowLeft size={16} /> Back
        </button>

        <div className="flex gap-4">
          <div className="relative shrink-0">
            <img
              src={workerUser?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(workerUser?.name || 'W')}&background=8b4513&color=fff&size=80`}
              alt={workerUser?.name}
              className="w-20 h-20 rounded-full object-cover border-4 border-white shadow"
            />
            {isFlagged && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                <Flag size={10} className="text-white fill-white" />
              </span>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-gray-900 truncate">{workerUser?.name}</h1>
            <div className="flex flex-wrap gap-1 mt-1">
              {profile.skills.map((s) => {
                const skill = SKILLS.find((sk) => sk.value === s);
                return (
                  <span key={s} className="badge bg-brand-100 text-brand-700 inline-flex items-center gap-1">
                    <SkillIcon name={skill?.icon} size={11} />
                    {skill?.label || s}
                  </span>
                );
              })}
            </div>
            <div className="flex items-center gap-3 mt-2">
              <StarRating value={profile.rating} size="sm" />
              <span className="text-sm text-gray-500">({profile.reviewCount} reviews)</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-4">
          <AvailabilityBadge availability={profile.availability} />
          {profile.city && (
            <span className="inline-flex items-center gap-1 text-sm text-gray-500">
              <MapPin size={13} /> {profile.area ? `${profile.area}, ` : ''}{profile.city}
            </span>
          )}
          {profile.completedJobs > 0 && (
            <span className="inline-flex items-center gap-1 text-sm text-gray-500">
              <CheckCircle size={13} className="text-green-500" /> {profile.completedJobs} jobs done
            </span>
          )}
        </div>

        {isFlagged && (
          <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-lg inline-flex items-center gap-2 text-xs text-red-700">
            <AlertTriangle size={13} />
            This worker has {workerUser.flagCount} reliability flags
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            { val: `${profile.experience}yr`, sub: 'Experience' },
            { val: profile.dailyRate > 0 ? `₹${profile.dailyRate}` : '—', sub: 'Per Day' },
            { val: profile.completedJobs, sub: 'Jobs Done' },
          ].map(({ val, sub }) => (
            <div key={sub} className="bg-brand-50 rounded-xl p-3">
              <p className="text-lg font-bold text-brand-700">{val}</p>
              <p className="text-xs text-gray-500">{sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Hire button */}
      {user?.role !== 'worker' && (
        <div className="px-4 py-3 bg-white border-t border-gray-100 sticky top-0 z-10">
          <button
            className="btn-primary btn-lg w-full"
            onClick={handleHire}
            disabled={profile.availability === 'busy'}
          >
            {profile.availability === 'busy' ? 'Currently Busy' : `Hire ${workerUser?.name?.split(' ')[0]}`}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-100 bg-white sticky top-[60px] z-10">
        {['about', 'reviews', 'photos'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-3 text-sm font-medium capitalize transition-colors ${
              tab === t ? 'border-b-2 border-brand-500 text-brand-600' : 'text-gray-500'
            }`}
          >
            {t}
            {t === 'reviews' && reviewsData?.total > 0 && <span className="ml-1 text-xs">({reviewsData.total})</span>}
            {t === 'photos'  && profile.workPhotos?.length > 0 && <span className="ml-1 text-xs">({profile.workPhotos.length})</span>}
          </button>
        ))}
      </div>

      <div className="px-4 py-4">
        {tab === 'about' && (
          <div className="space-y-4">
            {profile.bio && (
              <div className="card p-4">
                <h3 className="font-semibold text-gray-700 mb-2">About</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{profile.bio}</p>
              </div>
            )}
            <div className="card p-4">
              <h3 className="font-semibold text-gray-700 mb-3">Languages</h3>
              <div className="flex flex-wrap gap-2">
                {(profile.languages || []).map((l) => (
                  <span key={l} className="badge bg-gray-100 text-gray-700">{l}</span>
                ))}
              </div>
            </div>
            {profile.noShowCount > 0 && (
              <div className="card p-4 border-l-4 border-yellow-400 inline-flex items-center gap-2">
                <AlertTriangle size={16} className="text-yellow-500 shrink-0" />
                <p className="text-sm text-yellow-700">
                  {profile.noShowCount} no-show report{profile.noShowCount > 1 ? 's' : ''}
                </p>
              </div>
            )}
          </div>
        )}
        {tab === 'reviews' && (
          <div className="space-y-3">
            {reviews.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <StarRating value={0} size="lg" />
                <p className="mt-2">No reviews yet</p>
              </div>
            ) : (
              reviews.map((r) => <ReviewCard key={r._id} review={r} />)
            )}
          </div>
        )}
        {tab === 'photos' && <PhotoGallery photos={profile.workPhotos || []} />}
      </div>

      {showJobModal && (
        <RequestJobModal worker={workerUser} workerProfile={profile} onClose={() => setShow(false)} />
      )}
    </div>
  );
}
