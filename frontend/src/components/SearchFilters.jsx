export default function SearchFilters({ filters, onChange, onClose }) {
  const update = (key, val) => onChange({ ...filters, [key]: val });

  const AVAIL = [
    { v: '',          l: 'All',     dot: 'bg-gray-400' },
    { v: 'immediate', l: 'Now',     dot: 'bg-green-500' },
    { v: 'today',     l: 'Today',   dot: 'bg-blue-500' },
    { v: 'tomorrow',  l: 'Tomorrow',dot: 'bg-yellow-500' },
  ];

  return (
    <div className="bg-white border-b border-gray-100 px-4 py-4 shadow-md">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-700">Filters</h3>
          <button
            className="text-sm text-brand-600 font-medium"
            onClick={() => {
              onChange({ skill: filters.skill, radius: 5, minRating: 0, availability: '' });
              onClose();
            }}
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">
              Radius: {filters.radius} km
            </label>
            <input
              type="range"
              min={1}
              max={50}
              step={1}
              value={filters.radius}
              onChange={(e) => update('radius', parseInt(e.target.value))}
              className="w-full accent-brand-500"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>1 km</span>
              <span>50 km</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">
              Min Rating: {filters.minRating > 0 ? `${filters.minRating}★` : 'Any'}
            </label>
            <div className="flex gap-1">
              {[0, 3, 4, 4.5].map((r) => (
                <button
                  key={r}
                  onClick={() => update('minRating', r)}
                  className={`flex-1 py-1 rounded text-xs font-medium transition-colors ${
                    filters.minRating === r
                      ? 'bg-brand-500 text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {r === 0 ? 'Any' : `${r}★`}
                </button>
              ))}
            </div>
          </div>

          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-600 mb-2">Availability</label>
            <div className="flex gap-2">
              {AVAIL.map(({ v, l, dot }) => (
                <button
                  key={v}
                  onClick={() => update('availability', v)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    filters.availability === v
                      ? 'bg-brand-500 text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${filters.availability === v ? 'bg-white' : dot}`} />
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button className="btn-primary btn-sm w-full mt-4" onClick={onClose}>
          Apply Filters
        </button>
      </div>
    </div>
  );
}
