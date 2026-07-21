import { useState, useEffect } from 'react';
import { Plus, Trash2, Pencil, FileDown, FileSpreadsheet } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import ProductSearch from '../components/ProductSearch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

const statusStyles = {
  PENDING: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  RECEIVED: 'bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400',
  CANCELLED: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
};

function exportPurchaseOrdersPDF(orders) {
  const doc = new jsPDF();
  doc.setFontSize(14);
  doc.text('StockFlow — Purchase Orders', 14, 15);

  autoTable(doc, {
    startY: 24,
    head: [['PO Number', 'Supplier', 'Items', 'Status', 'Created', 'Received']],
    body: orders.map((o) => [
      o.poNumber,
      o.supplier?.name ?? '—',
      String(o.items.length),
      o.status,
      new Date(o.createdAt).toLocaleDateString(),
      o.receivedAt ? new Date(o.receivedAt).toLocaleDateString() : '—',
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [79, 70, 229] },
  });

  doc.save(`stockflow-purchase-orders-${Date.now()}.pdf`);
}

async function exportPurchaseOrdersExcel(orders) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Purchase Orders');

  sheet.columns = [
    { header: 'PO Number', key: 'poNumber', width: 15 },
    { header: 'Supplier', key: 'supplier', width: 25 },
    { header: 'Items', key: 'items', width: 10 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Created', key: 'created', width: 15 },
    { header: 'Received', key: 'received', width: 15 },
  ];
  sheet.getRow(1).font = { bold: true };

  orders.forEach((o) => {
    sheet.addRow({
      poNumber: o.poNumber,
      supplier: o.supplier?.name ?? '—',
      items: o.items.length,
      status: o.status,
      created: new Date(o.createdAt).toLocaleDateString(),
      received: o.receivedAt ? new Date(o.receivedAt).toLocaleDateString() : '—',
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer]), `stockflow-purchase-orders-${Date.now()}.xlsx`);
}

export default function PurchaseOrders() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierId, setSupplierId] = useState('');
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState([]); // { product, quantity, unitCost }
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  function loadAll() {
    api.getPurchaseOrders().then(setOrders).catch((err) => showToast(err.message, 'error'));
    api.getSuppliers().then(setSuppliers).catch(() => {});
  }

  useEffect(loadAll, []);

  function resetForm() {
    setSupplierId('');
    setNotes('');
    setLineItems([]);
    setEditingId(null);
    setShowForm(false);
  }

  function startCreate() {
    resetForm();
    setShowForm(true);
  }

  function startEdit(order) {
    setSupplierId(order.supplierId);
    setNotes(order.notes || '');
    setLineItems(
      order.items.map((i) => ({
        product: { id: i.productId, name: i.product.name, unitCost: i.unitCost },
        quantity: i.quantity,
        unitCost: Number(i.unitCost),
      }))
    );
    setEditingId(order.id);
    setShowForm(true);
  }

  function addLineItem(product) {
    if (!product) return;
    if (lineItems.some((li) => li.product.id === product.id)) return;
    setLineItems([...lineItems, { product, quantity: 1, unitCost: Number(product.unitCost) || 0 }]);
  }

  function updateLineItem(index, field, value) {
    setLineItems(lineItems.map((li, i) => (i === index ? { ...li, [field]: value } : li)));
  }

  function removeLineItem(index) {
    setLineItems(lineItems.filter((_, i) => i !== index));
  }

  const total = lineItems.reduce((sum, li) => sum + Number(li.quantity) * Number(li.unitCost), 0);
  const canSubmit = supplierId && lineItems.length > 0 && lineItems.every((li) => li.quantity > 0);

  async function handleSubmit() {
    const payload = {
      supplierId,
      notes,
      items: lineItems.map((li) => ({ productId: li.product.id, quantity: Number(li.quantity), unitCost: Number(li.unitCost) })),
    };
    try {
      if (editingId) {
        await api.updatePurchaseOrder(editingId, payload);
        showToast('Purchase order updated');
      } else {
        await api.createPurchaseOrder(payload);
        showToast('Purchase order created');
      }
      resetForm();
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleReceive(id) {
    if (!confirm('Mark this order as received? This will add the items to stock.')) return;
    try {
      await api.receivePurchaseOrder(id);
      showToast('Order received — stock updated');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleCancel(id) {
    if (!confirm('Cancel this purchase order?')) return;
    try {
      await api.cancelPurchaseOrder(id);
      showToast('Order cancelled');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Purchase Orders</h2>
        <div className="flex gap-2">
          {orders.length > 0 && (
            <>
              <button onClick={() => exportPurchaseOrdersPDF(orders)} className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                <FileDown className="h-4 w-4" /> PDF
              </button>
              <button onClick={() => exportPurchaseOrdersExcel(orders)} className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                <FileSpreadsheet className="h-4 w-4" /> Excel
              </button>
            </>
          )}
          <button
            onClick={() => (showForm ? resetForm() : startCreate())}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Purchase Order
          </button>
        </div>
      </div>

      {showForm && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
          <p className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">
            {editingId ? 'Edit Purchase Order' : 'New Purchase Order'}
          </p>
          <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white">
              <option value="">Select supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
          </div>

          <div className="mb-3">
            <ProductSearch selectedProduct={null} onSelect={addLineItem} placeholder="Add a product to this order..." />
          </div>

          {lineItems.length > 0 && (
            <table className="mb-3 w-full text-sm">
              <thead className="text-left text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-1">Product</th>
                  <th className="py-1">Qty</th>
                  <th className="py-1">Unit Cost</th>
                  <th className="py-1">Line Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((li, i) => (
                  <tr key={li.product.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-2">{li.product.name}</td>
                    <td className="py-2">
                      <input type="number" min="1" value={li.quantity} onChange={(e) => updateLineItem(i, 'quantity', e.target.value)} className="w-16 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
                    </td>
                    <td className="py-2">
                      <input type="number" step="0.01" value={li.unitCost} onChange={(e) => updateLineItem(i, 'unitCost', e.target.value)} className="w-20 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
                    </td>
                    <td className="py-2">₱{(li.quantity * li.unitCost).toFixed(2)}</td>
                    <td className="py-2 text-right">
                      <button onClick={() => removeLineItem(i)} className="text-slate-400 hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Total: ₱{total.toFixed(2)}</p>
            <button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              {editingId ? 'Save Changes' : 'Create Order'}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs font-medium uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">PO Number</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{o.poNumber}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{o.supplier?.name}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{o.items.length} item(s)</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[o.status]}`}>{o.status}</span>
                </td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{new Date(o.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right space-x-3">
                  {o.status === 'PENDING' && (
                    <>
                      <button onClick={() => startEdit(o)} className="mr-1 inline-flex items-center text-slate-400 hover:text-indigo-600">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleReceive(o.id)} className="text-xs font-medium text-green-600 hover:text-green-800">Mark Received</button>
                      <button onClick={() => handleCancel(o.id)} className="text-xs font-medium text-red-500 hover:text-red-700">Cancel</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">No purchase orders yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
