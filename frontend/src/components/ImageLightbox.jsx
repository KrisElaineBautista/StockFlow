import { useEffect } from 'react';
import { X } from 'lucide-react';

// Clickable thumbnail that opens a full-size preview modal.
// Usage: <ImageThumbnail src={product.imageUrl} alt={product.name} className="h-8 w-8" />
export function ImageThumbnail({ src, alt, className = 'h-8 w-8', onClick }) {
  if (!src) return <div className={`${className} rounded bg-slate-100 dark:bg-slate-800`} />;
  return (
    <img
      src={src}
      alt={alt}
      onClick={(e) => {
        e.stopPropagation();
        onClick(src, alt);
      }}
      className={`${className} cursor-zoom-in rounded object-cover transition hover:opacity-80`}
    />
  );
}

// The modal itself. Render once per page, control with { src, alt } state.
export function ImageLightbox({ image, onClose }) {
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onClose();
    }
    if (image) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
      onClick={onClose}
    >
      <div className="relative max-h-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 rounded-lg p-2 text-white hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
        <img src={image.src} alt={image.alt} className="max-h-[80vh] rounded-lg object-contain shadow-2xl" />
        <p className="mt-2 text-center text-sm text-white/80">{image.alt}</p>
      </div>
    </div>
  );
}
