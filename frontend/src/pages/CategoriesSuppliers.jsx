import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Pencil, Check, X } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function CategoriesSuppliers() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [supplierForm, setSupplierForm] = useState({ name: '', contactPerson: '', email: '', phone: '' });

  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [editingSupplierId, setEditingSupplierId] = useState(null);
  const [editingSupplier, setEditingSupplier] = useState({});

  function loadAll() {
    api.getCategories().then(setCategories).catch((err) => showToast(err.message, 'error'));
    api.getSuppliers().then(setSuppliers).catch((err) => showToast(err.message, 'error'));
  }

  useEffect(loadAll, []);

  async function handleAddCategory(e) {
    e.preventDefault();
    if (!categoryName.trim()) return;
    try {
      await api.createCategory({ name: categoryName.trim() });
      showToast('Category added');
      setCategoryName('');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function startEditCategory(c) {
    setEditingCategoryId(c.id);
    setEditingCategoryName(c.name);
  }

  async function saveEditCategory(id) {
    if (!editingCategoryName.trim()) return;
    try {
      await api.updateCategory(id, { name: editingCategoryName.trim() });
      showToast('Category renamed');
      setEditingCategoryId(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeleteCategory(id) {
    if (!confirm('Delete this category? Products in it will keep their data but lose this category tag.')) return;
    try {
      await api.deleteCategory(id);
      showToast('Category deleted');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAddSupplier(e) {
    e.preventDefault();
    if (!supplierForm.name.trim()) return;
    try {
      await api.createSupplier(supplierForm);
      showToast('Supplier added');
      setSupplierForm({ name: '', contactPerson: '', email: '', phone: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function startEditSupplier(s) {
    setEditingSupplierId(s.id);
    setEditingSupplier({ name: s.name, contactPerson: s.contactPerson || '', email: s.email || '', phone: s.phone || '' });
  }

  async function saveEditSupplier(id) {
    if (!editingSupplier.name?.trim()) return;
    try {
      await api.updateSupplier(id, editingSupplier);
      showToast('Supplier updated');
      setEditingSupplierId(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div>
      <h2 className="mb-5 text-xl font-semibold text-slate-900 dark:text-white">Categories & Suppliers</h2>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Categories */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
          <h3 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Categories</h3>

          <form onSubmit={handleAddCategory} className="mb-3 flex gap-2">
            <input
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="New category name"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button type="submit" className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> Add
            </button>
          </form>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2 text-sm">
                {editingCategoryId === c.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      autoFocus
                      value={editingCategoryName}
                      onChange={(e) => setEditingCategoryName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveEditCategory(c.id)}
                      className="flex-1 rounded border border-slate-300 px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button onClick={() => saveEditCategory(c.id)} className="text-green-600 hover:text-green-800">
                      <Check className="h-4 w-4" />
                    </button>
                    <button onClick={() => setEditingCategoryId(null)} className="text-slate-400 hover:text-slate-600">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <span className="font-medium text-slate-900 dark:text-white">{c.name}</span>
                      <span className="ml-2 text-xs text-slate-400">{c._count?.products ?? 0} products</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => startEditCategory(c)} className="text-slate-400 hover:text-indigo-600">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDeleteCategory(c.id)} className="text-slate-400 hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
            {categories.length === 0 && <li className="py-2 text-sm text-slate-400">No categories yet</li>}
          </ul>
        </div>

        {/* Suppliers */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
          <h3 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Suppliers</h3>

          <form onSubmit={handleAddSupplier} className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              value={supplierForm.name}
              onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
              placeholder="Supplier name"
              className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              value={supplierForm.contactPerson}
              onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })}
              placeholder="Contact person"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              value={supplierForm.phone}
              onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
              placeholder="Phone"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              value={supplierForm.email}
              onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
              placeholder="Email"
              className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button type="submit" className="col-span-2 flex items-center justify-center gap-1 rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> Add Supplier
            </button>
          </form>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {suppliers.map((s) => (
              <li key={s.id} className="py-2 text-sm">
                {editingSupplierId === s.id ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        autoFocus
                        value={editingSupplier.name}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, name: e.target.value })}
                        placeholder="Supplier name"
                        className="col-span-2 rounded border border-slate-300 px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        value={editingSupplier.contactPerson}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, contactPerson: e.target.value })}
                        placeholder="Contact person"
                        className="rounded border border-slate-300 px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        value={editingSupplier.phone}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, phone: e.target.value })}
                        placeholder="Phone"
                        className="rounded border border-slate-300 px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        value={editingSupplier.email}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, email: e.target.value })}
                        placeholder="Email"
                        className="col-span-2 rounded border border-slate-300 px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => saveEditSupplier(s.id)} className="flex items-center gap-1 rounded bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700">
                        <Check className="h-3.5 w-3.5" /> Save
                      </button>
                      <button onClick={() => setEditingSupplierId(null)} className="flex items-center gap-1 rounded border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
                        <X className="h-3.5 w-3.5" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">
                        <Link to={`/suppliers/${s.id}`} className="hover:text-indigo-600 hover:underline">
                          {s.name}
                        </Link>
                      </p>
                      <p className="text-xs text-slate-400">{s.contactPerson} {s.phone && `· ${s.phone}`}</p>
                    </div>
                    <button onClick={() => startEditSupplier(s)} className="text-slate-400 hover:text-indigo-600">
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </li>
            ))}
            {suppliers.length === 0 && <li className="py-2 text-sm text-slate-400">No suppliers yet</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
