import { Link } from 'react-router-dom';
import { Flag, CheckCircle } from 'lucide-react';
import { SKILLS } from '../utils/constants';
import StarRating from './StarRating';
import AvailabilityBadge from './AvailabilityBadge';
import SkillIcon from './SkillIcon';

export default function WorkerCard({ worker }) {
  const workerUser = worker.user;
  const isFlagged = (workerUser?.flagCount || 0) >= 3;

  return (
    <Link to={`/worker/${worker._id}`} className="card p-4 flex gap-3 hover:shadow-md transition-shadow">
      <div className="relative shrink-0">
        <img
          src={workerUser?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(workerUser?.name || 'W')}&size=56&background=8b4513&color=fff`}
          alt={workerUser?.name}
          className="w-14 h-14 rounded-full object-cover"
        />
        {isFlagged && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
            <Flag size={10} className="text-white fill-white" />
          </span>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-gray-800 truncate">{workerUser?.name}</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {worker.skills.slice(0, 3).map((s) => {
                const skill = SKILLS.find((sk) => sk.value === s);
                return (
                  <span key={s} className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-md">
                    <SkillIcon name={skill?.icon} size={11} />
                    {skill?.label || s}
                  </span>
                );
              })}
              {worker.skills.length > 3 && (
                <span className="text-xs text-gray-400">+{worker.skills.length - 3}</span>
              )}
            </div>
          </div>
          <AvailabilityBadge availability={worker.availability} size="xs" />
        </div>

        <div className="flex items-center gap-3 mt-2">
          <StarRating value={worker.rating} size="xs" />
          <span className="text-xs text-gray-500">({worker.reviewCount})</span>
          {worker.completedJobs > 0 && (
            <span className="inline-flex items-center gap-0.5 text-xs text-gray-500">
              <CheckCircle size={11} className="text-green-500" />
              {worker.completedJobs}
            </span>
          )}
          {worker.dailyRate > 0 && (
            <span className="text-xs font-medium text-gray-700 ml-auto">₹{worker.dailyRate}/day</span>
          )}
        </div>

        {worker.city && (
          <p className="text-xs text-gray-400 mt-1 truncate">
            {worker.area ? `${worker.area}, ` : ''}{worker.city}
          </p>
        )}
      </div>
    </Link>
  );
}
