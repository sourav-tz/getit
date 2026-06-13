import { useState } from 'react';
import { Camera, X } from 'lucide-react';

export default function PhotoGallery({ photos = [] }) {
  const [selected, setSelected] = useState(null);

  if (photos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-gray-400">
        <Camera size={32} className="mb-2 opacity-40" />
        <p className="text-sm">No work photos yet</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-1">
        {photos.map((photo, i) => (
          <button
            key={photo._id || i}
            onClick={() => setSelected(photo)}
            className="aspect-square overflow-hidden rounded-lg bg-gray-100 hover:opacity-90 transition-opacity"
          >
            <img
              src={photo.url}
              alt={photo.caption || 'Work photo'}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </button>
        ))}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <img
            src={selected.url}
            alt={selected.caption || 'Work photo'}
            className="max-w-full max-h-[80vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          {selected.caption && (
            <p className="text-white/80 text-sm mt-3 text-center">{selected.caption}</p>
          )}
          <button className="mt-4 text-white/60" onClick={() => setSelected(null)}>
            <X size={24} />
          </button>
        </div>
      )}
    </>
  );
}
