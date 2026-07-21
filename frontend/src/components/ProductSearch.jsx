import { useState, useEffect, useRef } from 'react';
import { Search, Package } from 'lucide-react';
import { api } from '../api/client';
import { ImageLightbox } from './ImageLightbox';

// Controlled component: parent owns the selected product via onSelect.
// Handles its own debounce + dropdown state internally.
export default function ProductSearch({ onSelect, selectedProduct, placeholder = 'Search by product name or SKU...' }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);
  const containerRef = useRef(null);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const products = await api.searchProducts(query);
        setResults(products);
        setIsOpen(true);
      } catch (err) {
        console.error(err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function handleSelect(product) {
    onSelect(product);
    setQuery('');
    setIsOpen(false);
  }

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-sm font-medium text-slate-700 mb-1">Search Product</label>

      {selectedProduct ? (
        <div className="flex items-center justify-between rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2">
            {selectedProduct.imageUrl ? (
              <img
                src={selectedProduct.imageUrl}
                alt={selectedProduct.name}
                onClick={(e) => { e.stopPropagation(); setLightboxImage({ src: selectedProduct.imageUrl, alt: selectedProduct.name }); }}
                className="h-8 w-8 cursor-zoom-in rounded object-cover"
              />
            ) : (
              <Package className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            )}
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">{selectedProduct.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedProduct.sku ? `SKU: ${selectedProduct.sku} · ` : ''}
                In stock: {selectedProduct.quantity}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setIsOpen(true)}
            placeholder={placeholder}
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />

          {isOpen && (
            <div className="absolute z-10 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
              {loading && <div className="px-3 py-2 text-sm text-slate-400">Searching...</div>}

              {!loading && results.length === 0 && query.trim() && (
                <div className="px-3 py-2 text-sm text-slate-400">No products found</div>
              )}

              {!loading &&
                results.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleSelect(product)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                  >
                    <span className="flex items-center gap-2">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} className="h-6 w-6 rounded object-cover" />
                      ) : (
                        <span className="h-6 w-6 rounded bg-slate-100 dark:bg-slate-700" />
                      )}
                      <span className="font-medium text-slate-900 dark:text-white">{product.name}</span>
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Stock: {product.quantity}</span>
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
      <ImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />
    </div>
  );
}
