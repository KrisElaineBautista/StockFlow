import { useState } from 'react';
import { FileDown, FileSpreadsheet, AlertCircle } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { api } from '../api/client';

const PAGE_SIZE = 15;

export default function Reports() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sales, setSales] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function runReport() {
    setLoading(true);
    setError('');
    setPage(1);
    try {
      const data = await api.getSales({ from, to });
      setSales(data.sales);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const totalRevenue = sales.reduce((sum, s) => sum + Number(s.total), 0);
  const totalUnits = sales.reduce((sum, s) => sum + s.quantity, 0);
  const totalPages = Math.max(1, Math.ceil(sales.length / PAGE_SIZE));
  const pagedSales = sales.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function exportPDF() {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('StockFlow — Sales Report', 14, 15);
    doc.setFontSize(10);
    doc.text(`Range: ${from || 'All time'} to ${to || 'today'}`, 14, 22);
    doc.text(`Total Revenue: PHP ${totalRevenue.toFixed(2)}  |  Units Sold: ${totalUnits}`, 14, 28);

    autoTable(doc, {
      startY: 34,
      head: [['Date', 'Product', 'Qty', 'Price', 'Total', 'Sold By']],
      body: sales.map((s) => [
        new Date(s.createdAt).toLocaleDateString(),
        s.product?.name ?? '—',
        s.quantity,
        `PHP ${Number(s.price).toFixed(2)}`,
        `PHP ${Number(s.total).toFixed(2)}`,
        s.user?.name ?? '—',
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [79, 70, 229] },
    });

    doc.save(`stockflow-sales-report-${Date.now()}.pdf`);
  }

  async function exportExcel() {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Sales Report');

    sheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Product', key: 'product', width: 25 },
      { header: 'Quantity', key: 'quantity', width: 10 },
      { header: 'Price', key: 'price', width: 12 },
      { header: 'Total', key: 'total', width: 12 },
      { header: 'Sold By', key: 'soldBy', width: 18 },
    ];
    sheet.getRow(1).font = { bold: true };

    sales.forEach((s) => {
      sheet.addRow({
        date: new Date(s.createdAt).toLocaleDateString(),
        product: s.product?.name ?? '—',
        quantity: s.quantity,
        price: Number(s.price),
        total: Number(s.total),
        soldBy: s.user?.name ?? '—',
      });
    });

    sheet.addRow({});
    const totalRow = sheet.addRow({ product: 'TOTAL', total: totalRevenue, quantity: totalUnits });
    totalRow.font = { bold: true };

    const buffer = await workbook.xlsx.writeBuffer();
    saveAs(new Blob([buffer]), `stockflow-sales-report-${Date.now()}.xlsx`);
  }

  return (
    <div>
      <h2 className="mb-5 text-xl font-semibold text-slate-900 dark:text-white">Reports & Analytics</h2>

      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
        </div>
        <button onClick={runReport} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          Run Report
        </button>

        {sales.length > 0 && (
          <div className="ml-auto flex gap-2">
            <button onClick={exportPDF} className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white font-medium text-slate-700 hover:bg-slate-50">
              <FileDown className="h-4 w-4" /> PDF
            </button>
            <button onClick={exportExcel} className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white font-medium text-slate-700 hover:bg-slate-50">
              <FileSpreadsheet className="h-4 w-4" /> Excel
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      {loading && <p className="text-sm text-slate-400">Loading...</p>}

      {!loading && sales.length > 0 && (
        <>
          <div className="mb-4 flex gap-4">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Revenue</p>
              <p className="text-lg font-semibold text-slate-900 dark:text-white">₱{totalRevenue.toFixed(2)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs text-slate-500 dark:text-slate-400">Units Sold</p>
              <p className="text-lg font-semibold text-slate-900 dark:text-white">{totalUnits}</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Sold By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pagedSales.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{new Date(s.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{s.product?.name}</td>
                    <td className="px-4 py-3">{s.quantity}</td>
                    <td className="px-4 py-3">₱{Number(s.total).toFixed(2)}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{s.user?.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {sales.length > PAGE_SIZE && (
            <div className="mt-3 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>Page {page} of {totalPages} ({sales.length} sales)</span>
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
        </>
      )}
    </div>
  );
}
