import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, MapPin, SlidersHorizontal } from 'lucide-react';
import { searchWorkers } from '../utils/api';
import { useGeolocation } from '../hooks/useGeolocation';
import { SKILLS } from '../utils/constants';
import WorkerCard from '../components/WorkerCard';
import SearchFilters from '../components/SearchFilters';

export default function SearchWorkers() {
  const [urlParams] = useSearchParams();
  const { coords, loading: geoLoading, getCurrentPosition } = useGeolocation();

  const [filters, setFilters] = useState({
    skill: urlParams.get('skill') || '',
    radius: 5,
    minRating: 0,
    availability: '',
  });
  const [page, setPage]             = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => { getCurrentPosition(); }, []);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['workers', coords, filters, page],
    queryFn: () => searchWorkers({ lat: coords.lat, lng: coords.lng, ...filters, page }),
    enabled: !!coords,
    keepPreviousData: true,
  });

  const workers = data?.workers || [];
  const total   = data?.total   || 0;
  const pages   = data?.pages   || 1;

  const hasActiveFilters = filters.minRating > 0 || filters.availability || filters.radius !== 5;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="sticky top-0 z-20 bg-white border-b border-gray-100 px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Link to="/" className="text-brand-500 font-bold text-lg shrink-0">Getit</Link>
          <div className="flex-1 relative">
            <select
              className="input text-sm pr-8 appearance-none"
              value={filters.skill}
              onChange={(e) => { setFilters((f) => ({ ...f, skill: e.target.value })); setPage(1); }}
            >
              <option value="">All Skills</option>
              {SKILLS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <button
            className="btn-ghost btn-sm relative inline-flex items-center gap-1"
            onClick={() => setShowFilters((x) => !x)}
          >
            <SlidersHorizontal size={15} />
            Filter
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-brand-500 rounded-full" />
            )}
          </button>
        </div>
      </div>

      {showFilters && (
        <SearchFilters
          filters={filters}
          onChange={(f) => { setFilters(f); setPage(1); }}
          onClose={() => setShowFilters(false)}
        />
      )}

      <div className="max-w-2xl mx-auto px-4 py-4">
        {/* Location status */}
        {!coords && (
          <div className="card p-4 mb-4 text-center">
            {geoLoading ? (
              <p className="text-sm text-gray-500">Getting your location…</p>
            ) : (
              <div>
                <p className="text-sm text-gray-600 mb-2">Allow location to find workers near you</p>
                <button className="btn-primary btn-sm inline-flex items-center gap-1" onClick={getCurrentPosition}>
                  <MapPin size={14} /> Enable Location
                </button>
              </div>
            )}
          </div>
        )}

        {/* Results header */}
        {coords && (
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-gray-600">
              {isLoading ? 'Searching…' : `${total} workers found`}
              {filters.skill && (
                <span className="ml-1 text-brand-600 font-medium">
                  · {SKILLS.find((s) => s.value === filters.skill)?.label}
                </span>
              )}
            </p>
            <p className="text-xs text-gray-400">within {filters.radius} km</p>
          </div>
        )}

        {/* Skeleton */}
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card p-4 animate-pulse">
                <div className="flex gap-3">
                  <div className="w-14 h-14 bg-gray-200 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/2" />
                    <div className="h-3 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && isError && (
          <div className="card p-6 text-center text-gray-500">Failed to load workers. Please try again.</div>
        )}

        {!isLoading && !isError && workers.length === 0 && coords && (
          <div className="card p-8 text-center">
            <Search size={36} className="mx-auto mb-3 text-gray-300" />
            <p className="font-semibold text-gray-700">No workers found nearby</p>
            <p className="text-sm text-gray-500 mt-1">Try increasing the radius or removing filters</p>
            <button
              className="btn-secondary btn-sm mt-4"
              onClick={() => { setFilters((f) => ({ ...f, radius: 20 })); setPage(1); }}
            >
              Expand to 20 km
            </button>
          </div>
        )}

        <div className="space-y-3">
          {workers.map((worker) => <WorkerCard key={worker._id} worker={worker} />)}
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <button className="btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              ← Prev
            </button>
            <span className="text-sm text-gray-600 py-2">{page} / {pages}</span>
            <button className="btn-secondary btn-sm" disabled={page === pages} onClick={() => setPage((p) => p + 1)}>
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
