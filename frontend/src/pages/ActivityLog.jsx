import { useState, useEffect } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const actionColors = {
  CREATE: 'bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400',
  UPDATE: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  DELETE: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
};

function exportActivityLogPDF(logs) {
  const doc = new jsPDF();
  doc.setFontSize(14);
  doc.text('StockFlow — Activity Log', 14, 15);

  autoTable(doc, {
    startY: 24,
    head: [['When', 'User', 'Action', 'Entity', 'Details']],
    body: logs.map((log) => [
      new Date(log.createdAt).toLocaleString(),
      log.user?.name ?? 'Unknown',
      log.action,
      log.entityType,
      log.details ?? '',
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [79, 70, 229] },
  });

  doc.save(`stockflow-activity-log-${Date.now()}.pdf`);
}

async function exportActivityLogExcel(logs) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Activity Log');

  sheet.columns = [
    { header: 'When', key: 'when', width: 20 },
    { header: 'User', key: 'user', width: 18 },
    { header: 'Action', key: 'action', width: 12 },
    { header: 'Entity', key: 'entity', width: 15 },
    { header: 'Details', key: 'details', width: 40 },
  ];
  sheet.getRow(1).font = { bold: true };

  logs.forEach((log) => {
    sheet.addRow({
      when: new Date(log.createdAt).toLocaleString(),
      user: log.user?.name ?? 'Unknown',
      action: log.action,
      entity: log.entityType,
      details: log.details ?? '',
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer]), `stockflow-activity-log-${Date.now()}.xlsx`);
}

export default function ActivityLog() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getActivityLogs().then((data) => setLogs(data.logs)).finally(() => setLoading(false));
  }, []);

  if (user?.role !== 'ADMIN') {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Only admins can view activity logs.</p>;
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Activity Log</h2>
        {logs.length > 0 && (
          <div className="flex gap-2">
            <button onClick={() => exportActivityLogPDF(logs)} className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              <FileDown className="h-4 w-4" /> PDF
            </button>
            <button onClick={() => exportActivityLogExcel(logs)} className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              <FileSpreadsheet className="h-4 w-4" /> Excel
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading...</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{log.user?.name ?? 'Unknown'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${actionColors[log.action] ?? 'bg-slate-100 text-slate-600'}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{log.entityType}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{log.details}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">No activity recorded yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
