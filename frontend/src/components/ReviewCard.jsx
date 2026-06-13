import { formatDistanceToNow } from 'date-fns';
import StarRating from './StarRating';

export default function ReviewCard({ review }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-3 mb-2">
        <img
          src={review.reviewer?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(review.reviewer?.name || '?')}&size=36&background=e5e7eb&color=374151`}
          className="w-9 h-9 rounded-full object-cover"
          alt=""
        />
        <div className="flex-1">
          <p className="font-medium text-sm text-gray-800">{review.reviewer?.name}</p>
          <p className="text-[10px] text-gray-400">
            {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
            {review.job?.skill && ` · ${review.job.skill}`}
          </p>
        </div>
        <StarRating value={review.rating} size="xs" />
      </div>

      {review.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {review.tags.map((t) => (
            <span key={t} className="badge bg-brand-50 text-brand-600 text-[10px]">
              {t.replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      )}

      {review.comment && (
        <p className="text-sm text-gray-600 leading-relaxed">{review.comment}</p>
      )}
    </div>
  );
}
