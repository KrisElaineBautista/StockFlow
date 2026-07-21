import { useState, useMemo } from 'react';
import ProductSearch from '../components/ProductSearch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function RecordSale() {
  const { showToast } = useToast();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState('1');
  const [saving, setSaving] = useState(false);

  const price = product ? Number(product.unitPrice) : 0;
  const total = useMemo(() => {
    const qty = Number(quantity) || 0;
    return (qty * price).toFixed(2);
  }, [quantity, price]);

  const qtyExceedsStock = product && Number(quantity) > product.quantity;
  const canSave = product && Number(quantity) > 0 && !qtyExceedsStock;

  async function handleSave() {
    setSaving(true);
    try {
      const result = await api.recordSale({
        productId: product.id,
        quantity: Number(quantity),
      });
      showToast(`Sale complete. Remaining stock: ${result.newQuantity}`);
      setProduct(null);
      setQuantity('1');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <h2 className="mb-5 text-lg font-semibold text-slate-900 dark:text-white">Record Sale</h2>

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
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          {qtyExceedsStock && (
            <p className="mt-1 text-xs text-red-600">Only {product.quantity} in stock</p>
          )}
        </div>

        {product && (
          <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800">
            <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
              <span>Price</span>
              <span>₱{price.toFixed(2)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900 dark:text-white">
              <span>Total</span>
              <span>₱{total}</span>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={!canSave || saving}
          onClick={handleSave}
          className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? 'Processing...' : 'Complete Sale'}
        </button>
      </div>
    </div>
  );
}
