import { useState } from 'react';
import ProductSearch from '../components/ProductSearch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function StockOut() {
  const { showToast } = useToast();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const qtyExceedsStock = product && Number(quantity) > product.quantity;
  const canSave = product && Number(quantity) > 0 && !qtyExceedsStock;

  async function handleSave() {
    setSaving(true);
    try {
      const result = await api.stockOut({
        productId: product.id,
        quantity: Number(quantity),
        note,
      });
      showToast(`Saved. New stock level: ${result.newQuantity}`);
      setProduct(null);
      setQuantity('');
      setNote('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <h2 className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">Stock Out</h2>
      <p className="mb-5 text-xs text-slate-500 dark:text-slate-400">
        For damage, transfers, or adjustments. For customer sales, use Record Sale instead.
      </p>

      <div className="space-y-4">
        <ProductSearch selectedProduct={product} onSelect={setProduct} />

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1 dark:text-slate-300">Quantity</label>
          <input
            type="number"
            min="1"
            max={product?.quantity ?? undefined}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="5"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          {qtyExceedsStock && <p className="mt-1 text-xs text-red-600">Only {product.quantity} in stock</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1 dark:text-slate-300">Reason / Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Damaged in storage"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <button
          type="button"
          disabled={!canSave || saving}
          onClick={handleSave}
          className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </div>
  );
}
