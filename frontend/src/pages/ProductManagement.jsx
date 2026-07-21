import { useState, useEffect } from 'react';
import { Plus, Pencil, X, Star, ImagePlus, Loader2, History, Upload } from 'lucide-react';
import Papa from 'papaparse';
import { api } from '../api/client';
import { ImageThumbnail, ImageLightbox } from '../components/ImageLightbox';
import ProductHistoryModal from './ProductHistoryModal';
import { useToast } from '../context/ToastContext';

const emptyForm = {
  name: '', sku: '', description: '', categoryId: '', supplierId: '',
  unitCost: '', unitPrice: '', reorderLevel: '10', imageUrl: '',
};

const PAGE_SIZE = 10;

export default function ProductManagement() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [historyProduct, setHistoryProduct] = useState(null);
  const [importing, setImporting] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeactivating, setBulkDeactivating] = useState(false);

  function handleCsvSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        setImporting(true);
        try {
          const summary = await api.importProducts(results.data);
          showToast(`Imported ${summary.created} product(s)${summary.skipped ? `, ${summary.skipped} skipped` : ''}`);
          if (summary.errors?.length) {
            console.warn('Import issues:', summary.errors);
          }
          loadProducts();
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          setImporting(false);
          e.target.value = '';
        }
      },
      error: (err) => showToast(`Could not read CSV: ${err.message}`, 'error'),
    });
  }

  function loadProducts() {
    setLoading(true);
    api.getProducts({
      page,
      limit: PAGE_SIZE,
      categoryId: filterCategory,
      supplierId: filterSupplier,
      lowStockOnly: lowStockOnly ? 'true' : '',
    })
      .then((p) => { setProducts(p.products); setTotal(p.total); })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }

  function loadFilters() {
    api.getCategories().then(setCategories).catch(() => {});
    api.getSuppliers().then(setSuppliers).catch(() => {});
  }

  useEffect(loadFilters, []);
  useEffect(loadProducts, [page, filterCategory, filterSupplier, lowStockOnly]);
  useEffect(() => { setSelectedIds([]); }, [products]);

  function toggleSelect(id) {
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  }

  function toggleSelectAll() {
    setSelectedIds((ids) => (ids.length === products.length ? [] : products.map((p) => p.id)));
  }

  async function handleBulkDeactivate() {
    if (!confirm(`Deactivate ${selectedIds.length} selected product(s)?`)) return;
    setBulkDeactivating(true);
    try {
      const result = await api.bulkDeactivateProducts(selectedIds);
      showToast(`Deactivated ${result.deactivated} product(s)`);
      setSelectedIds([]);
      loadProducts();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBulkDeactivating(false);
    }
  }

  // Reset to page 1 whenever a filter changes
  function updateFilter(setter) {
    return (value) => { setter(value); setPage(1); };
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function startCreate() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function startEdit(product) {
    setForm({
      name: product.name,
      sku: product.sku || '',
      description: product.description || '',
      categoryId: product.categoryId || '',
      supplierId: product.supplierId || '',
      unitCost: String(product.unitCost),
      unitPrice: String(product.unitPrice),
      reorderLevel: String(product.reorderLevel),
      imageUrl: product.imageUrl || '',
    });
    setEditingId(product.id);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      unitCost: Number(form.unitCost) || 0,
      unitPrice: Number(form.unitPrice) || 0,
      reorderLevel: Number(form.reorderLevel) || 10,
      categoryId: form.categoryId || null,
      supplierId: form.supplierId || null,
    };

    try {
      if (editingId) {
        await api.updateProduct(editingId, payload);
        showToast(`Updated "${form.name}"`);
      } else {
        await api.createProduct(payload);
        showToast(`Added "${form.name}"`);
      }
      setShowForm(false);
      loadProducts();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleImageSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { url } = await api.uploadImage(file);
      setForm((f) => ({ ...f, imageUrl: url }));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  }

  async function handleToggleFavorite(product) {
    try {
      await api.toggleFavorite(product.id);
      loadProducts();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeactivate(product) {
    if (!confirm(`Deactivate "${product.name}"? It will be hidden from search but history is kept.`)) return;
    try {
      await api.deleteProduct(product.id);
      loadProducts();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Product Management</h2>
        <div className="flex gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {importing ? 'Importing...' : 'Import CSV'}
            <input type="file" accept=".csv" onChange={handleCsvSelect} disabled={importing} className="hidden" />
          </label>
          <button
            onClick={startCreate}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      <p className="mb-3 text-xs text-slate-400">
        CSV columns: name, sku, category, supplier, unitCost, unitPrice, quantity, reorderLevel
      </p>

      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
        <select
          value={filterCategory}
          onChange={(e) => updateFilter(setFilterCategory)(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <select
          value={filterSupplier}
          onChange={(e) => updateFilter(setFilterSupplier)(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="">All suppliers</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>

        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => updateFilter(setLowStockOnly)(e.target.checked)}
            className="rounded border-slate-300"
          />
          Low stock only
        </label>

        {(filterCategory || filterSupplier || lowStockOnly) && (
          <button
            onClick={() => { setFilterCategory(''); setFilterSupplier(''); setLowStockOnly(false); setPage(1); }}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
          >
            Clear filters
          </button>
        )}
      </div>

      {showForm && (
        <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300">{editingId ? 'Edit Product' : 'New Product'}</h3>
            <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600 dark:text-slate-400">
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input required placeholder="Product name" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" />

            <input placeholder="SKU (optional)" value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" />

            <div className="col-span-2 flex items-center gap-3">
              {form.imageUrl ? (
                <img
                  src={form.imageUrl}
                  alt="Product preview"
                  onClick={() => setLightboxImage({ src: form.imageUrl, alt: form.name || 'Product preview' })}
                  className="h-16 w-16 cursor-zoom-in rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-300 dark:border-slate-700 dark:text-slate-600">
                  <ImagePlus className="h-6 w-6" />
                </div>
              )}

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                {uploading ? 'Uploading...' : form.imageUrl ? 'Change image' : 'Upload image'}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImageSelect} disabled={uploading} className="hidden" />
              </label>

              {form.imageUrl && (
                <button type="button" onClick={() => setForm({ ...form, imageUrl: '' })} className="text-xs font-medium text-red-500 hover:text-red-700">
                  Remove
                </button>
              )}
            </div>

            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white">
              <option value="">No category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>

            <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white">
              <option value="">No supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>

            <input required type="number" step="0.01" placeholder="Unit cost" value={form.unitCost}
              onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" />

            <input required type="number" step="0.01" placeholder="Unit price" value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" />

            <input type="number" placeholder="Reorder level" value={form.reorderLevel}
              onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" />

            <textarea placeholder="Description (optional)" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" rows={2} />

            <button type="submit" disabled={uploading} className="col-span-2 rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
              {editingId ? 'Save Changes' : 'Create Product'}
            </button>
          </form>
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-lg bg-indigo-50 px-4 py-2.5 text-sm dark:bg-indigo-500/10">
          <span className="font-medium text-indigo-700 dark:text-indigo-400">{selectedIds.length} selected</span>
          <button
            onClick={handleBulkDeactivate}
            disabled={bulkDeactivating}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {bulkDeactivating ? 'Deactivating...' : 'Deactivate Selected'}
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading...</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={products.length > 0 && selectedIds.length === products.length}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300"
                  />
                </th>
                <th className="px-4 py-3"></th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Cost</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {products.map((p) => (
                <tr key={p.id} className={p.quantity <= p.reorderLevel ? 'bg-amber-50/50 dark:bg-amber-500/5' : ''}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => toggleSelect(p.id)}
                      className="rounded border-slate-300"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => handleToggleFavorite(p)} className={p.isFavorite ? 'text-amber-400' : 'text-slate-300 hover:text-amber-400'}>
                      <Star className="h-4 w-4" fill={p.isFavorite ? 'currentColor' : 'none'} />
                    </button>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    <div className="flex items-center gap-2">
                      <ImageThumbnail src={p.imageUrl} alt={p.name} className="h-8 w-8" onClick={(src, alt) => setLightboxImage({ src, alt })} />
                      {p.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{p.sku || '—'}</td>
                  <td className="px-4 py-3">
                    {p.quantity}
                    {p.quantity <= p.reorderLevel && <span className="ml-1 text-xs text-amber-600">(low)</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">₱{Number(p.unitCost).toFixed(2)}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">₱{Number(p.unitPrice).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setHistoryProduct(p)} className="mr-3 text-slate-400 hover:text-indigo-600" title="View history">
                      <History className="h-4 w-4" />
                    </button>
                    <button onClick={() => startEdit(p)} className="mr-3 text-slate-400 hover:text-indigo-600">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDeactivate(p)} className="text-xs font-medium text-red-500 hover:text-red-700">
                      Deactivate
                    </button>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-6 text-center text-slate-400">No products yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="mt-3 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
          <span>Page {page} of {totalPages} ({total} products)</span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40 dark:border-slate-700"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40 dark:border-slate-700"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <ImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />
      <ProductHistoryModal product={historyProduct} onClose={() => setHistoryProduct(null)} />
    </div>
  );
}
