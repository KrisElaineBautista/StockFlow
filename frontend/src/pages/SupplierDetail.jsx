import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ArrowDownCircle } from 'lucide-react';
import { api } from '../api/client';

const statusStyles = {
  PENDING: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  RECEIVED: 'bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400',
  CANCELLED: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
};

export default function SupplierDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getSupplierDetail(id)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="text-sm text-slate-400">Loading...</p>;
  if (error) return <p className="text-sm text-red-600">{error}</p>;

  const { supplier, purchaseOrders, stockMovements } = data;

  return (
    <div>
      <Link to="/categories-suppliers" className="mb-4 inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800">
        <ArrowLeft className="h-4 w-4" /> Back to Categories & Suppliers
      </Link>

      <h2 className="mb-1 text-xl font-semibold text-slate-900 dark:text-white">{supplier.name}</h2>
      <p className="mb-5 text-sm text-slate-500 dark:text-slate-400">
        {supplier.contactPerson && `${supplier.contactPerson} · `}
        {supplier.phone && `${supplier.phone} · `}
        {supplier.email}
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Purchase Orders */}
        <div>
          <h3 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Purchase Orders</h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">PO Number</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {purchaseOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{o.poNumber}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{o.items.length}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[o.status]}`}>{o.status}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{new Date(o.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
                {purchaseOrders.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No purchase orders from this supplier yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stock-in history */}
        <div>
          <h3 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Stock Received</h3>
          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
            {stockMovements.length === 0 ? (
              <p className="p-3 text-sm text-slate-400">No stock received from this supplier yet</p>
            ) : (
              <ul className="space-y-2">
                {stockMovements.map((m) => (
                  <li key={m.id} className="flex items-start gap-3 rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                    <ArrowDownCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" />
                    <div className="flex-1 text-sm">
                      <div className="flex justify-between">
                        <span className="font-medium text-slate-900 dark:text-white">+{m.quantity} {m.product?.name}</span>
                        <span className="text-xs text-slate-400">{new Date(m.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {m.user?.name && `By ${m.user.name}`}
                        {m.reference && ` · Ref: ${m.reference}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
