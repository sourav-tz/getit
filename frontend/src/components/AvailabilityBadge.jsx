import { AVAILABILITY_LABELS } from '../utils/constants';

export default function AvailabilityBadge({ availability, size = 'sm' }) {
  const info = AVAILABILITY_LABELS[availability] || { label: availability, color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' };
  const textSize = size === 'xs' ? 'text-[10px] px-1.5 py-0.5 gap-1' : 'text-xs px-2 py-0.5 gap-1.5';
  const dotSize = size === 'xs' ? 'w-1.5 h-1.5' : 'w-2 h-2';

  return (
    <span className={`inline-flex items-center rounded-full font-medium ${info.color} ${textSize}`}>
      <span className={`rounded-full shrink-0 ${info.dot} ${dotSize}`} />
      {info.label}
    </span>
  );
}
