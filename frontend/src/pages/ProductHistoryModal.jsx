import { useState, useEffect } from 'react';
import { X, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { api } from '../api/client';

export default function ProductHistoryModal({ product, onClose }) {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!product) return;
    setLoading(true);
    api.getStockHistory(product.id).then(setMovements).finally(() => setLoading(false));
  }, [product]);

  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 dark:bg-slate-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{product.name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Stock movement history</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Loading...</p>
        ) : movements.length === 0 ? (
          <p className="text-sm text-slate-400">No stock movements recorded yet.</p>
        ) : (
          <ul className="space-y-2">
            {movements.map((m) => (
              <li key={m.id} className="flex items-start gap-3 rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                {m.type === 'IN' ? (
                  <ArrowDownCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" />
                ) : (
                  <ArrowUpCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" />
                )}
                <div className="flex-1 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-900 dark:text-white">
                      {m.type === 'IN' ? '+' : '-'}{m.quantity} units
                    </span>
                    <span className="text-xs text-slate-400">{new Date(m.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {m.user?.name && `By ${m.user.name}`}
                    {m.supplier?.name && ` · Supplier: ${m.supplier.name}`}
                    {m.reference && ` · Ref: ${m.reference}`}
                    {m.note && ` · ${m.note}`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
