import { Star } from 'lucide-react';

export default function StarRating({ value = 0, size = 'sm' }) {
  const px = { xs: 12, sm: 14, md: 16, lg: 20 }[size] || 14;

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={px}
          className={n <= Math.round(value) ? 'text-yellow-400' : 'text-gray-200'}
          fill={n <= Math.round(value) ? 'currentColor' : 'none'}
        />
      ))}
      {value > 0 && (
        <span className="ml-1 text-gray-600 font-medium text-xs">{value.toFixed(1)}</span>
      )}
    </div>
  );
}
