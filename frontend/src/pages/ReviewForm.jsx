import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ArrowLeft, Star, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getJob, createReview } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { REVIEW_TAGS, getSkill } from '../utils/constants';

const RATING_LABELS = ['', 'Poor', 'Below Average', 'Average', 'Good', 'Excellent'];

export default function ReviewForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [rating,  setRating]  = useState(0);
  const [hover,   setHover]   = useState(0);
  const [comment, setComment] = useState('');
  const [tags,    setTags]    = useState([]);

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', id],
    queryFn: () => getJob(id),
  });

  const mutation = useMutation({
    mutationFn: () => createReview({ jobId: id, rating, comment, tags }),
    onSuccess: () => {
      toast.success('Review submitted!');
      navigate(user?.role === 'worker' ? '/dashboard/worker' : '/dashboard/employer');
    },
    onError: (err) => toast.error(err.message || 'Failed to submit review'),
  });

  const toggleTag = (v) => setTags((t) => t.includes(v) ? t.filter((x) => x !== v) : [...t, v]);

  if (isLoading) return null;
  if (!job) return <div className="p-8 text-center text-gray-500">Job not found</div>;

  const reviewee = user?._id === job.employer?._id ? job.worker : job.employer;
  const skill    = getSkill(job.skill);
  const display  = hover || rating;

  return (
    <div className="min-h-screen bg-gray-50 p-4 max-w-lg mx-auto">
      <button onClick={() => navigate(-1)} className="btn-ghost btn-sm mb-4 inline-flex items-center gap-1">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="card p-5 mb-4">
        <p className="text-sm text-gray-500 mb-1">{skill.label} — {job.title}</p>
        <div className="flex items-center gap-3">
          <img
            src={reviewee?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(reviewee?.name || '?')}&size=48&background=8b4513&color=fff`}
            className="w-12 h-12 rounded-full"
            alt=""
          />
          <div>
            <p className="font-semibold">{reviewee?.name}</p>
            <p className="text-xs text-gray-500">
              {user?._id === job.employer?._id ? 'Worker' : 'Employer'}
            </p>
          </div>
        </div>
      </div>

      <div className="card p-5 space-y-5">
        {/* Star picker */}
        <div>
          <p className="font-semibold text-gray-700 mb-3">Overall Rating</p>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                onMouseLeave={() => setHover(0)}
                className="transition-transform hover:scale-110 active:scale-95"
              >
                <Star
                  size={32}
                  className={n <= display ? 'text-yellow-400' : 'text-gray-200'}
                  fill={n <= display ? 'currentColor' : 'none'}
                />
              </button>
            ))}
          </div>
          {display > 0 && (
            <p className="text-sm text-gray-500 mt-1">{RATING_LABELS[display]}</p>
          )}
        </div>

        {/* Tags (employer reviewing worker only) */}
        {user?._id === job.employer?._id && (
          <div>
            <p className="font-semibold text-gray-700 mb-3">Quick Tags</p>
            <div className="flex flex-wrap gap-2">
              {REVIEW_TAGS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => toggleTag(value)}
                  className={`badge cursor-pointer transition-colors ${
                    tags.includes(value)
                      ? 'bg-brand-100 text-brand-700 ring-1 ring-brand-300'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Comment */}
        <div>
          <p className="font-semibold text-gray-700 mb-2">Comment (optional)</p>
          <textarea
            className="input resize-none"
            rows={4}
            maxLength={500}
            placeholder="Describe your experience…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <p className="text-xs text-gray-400 mt-1">{comment.length}/500</p>
        </div>

        <button
          className="btn-primary btn-lg w-full inline-flex items-center justify-center gap-2"
          disabled={rating === 0 || mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} fill="currentColor" />}
          {mutation.isPending ? 'Submitting…' : 'Submit Review'}
        </button>
      </div>
    </div>
  );
}
