import { useState, useEffect } from 'react';
import ProductSearch from '../components/ProductSearch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function StockIn() {
  const { showToast } = useToast();
  const [product, setProduct] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierId, setSupplierId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [saving, setSaving] = useState(false);

  // Prefill unit cost from product's last known cost once selected
  useEffect(() => {
    if (product) setUnitCost(String(product.unitCost ?? ''));
  }, [product]);

  useEffect(() => {
    api.getSuppliers().then(setSuppliers).catch(() => setSuppliers([]));
  }, []);

  const canSave = product && supplierId && Number(quantity) > 0 && Number(unitCost) >= 0;

  async function handleSave() {
    setSaving(true);
    try {
      const result = await api.stockIn({
        productId: product.id,
        supplierId,
        quantity: Number(quantity),
        unitCost: Number(unitCost),
      });
      showToast(`Saved. New stock level: ${result.newQuantity}`);
      setProduct(null);
      setSupplierId('');
      setQuantity('');
      setUnitCost('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <h2 className="mb-5 text-lg font-semibold text-slate-900 dark:text-white">Stock In</h2>

      <div className="space-y-4">
        <ProductSearch selectedProduct={product} onSelect={setProduct} />

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1 dark:text-slate-300">Supplier</label>
          <select
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">Select a supplier</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1 dark:text-slate-300">Quantity</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="50"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1 dark:text-slate-300">Unit Cost</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">₱</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder="18.00"
                className="w-full rounded-lg border border-slate-300 py-2 pl-6 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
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
