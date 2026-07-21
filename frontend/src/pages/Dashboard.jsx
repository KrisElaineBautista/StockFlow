import { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Package, AlertTriangle, Truck, Tags, DollarSign } from 'lucide-react';
import { api } from '../api/client';

function KpiCard({ icon: Icon, label, value, tint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
      <div className={`mb-2 inline-flex rounded-lg p-2 ${tint}`}>
        <Icon className="h-4 w-4" />
      </div>
      <p className="text-2xl font-semibold text-slate-900 dark:text-white">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getDashboardStats().then(setStats).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!stats) return <p className="text-sm text-slate-400">Loading dashboard...</p>;

  // Format dates like "Jul 19" for the chart x-axis
  const trendData = stats.salesTrend.map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));

  return (
    <div>
      <h2 className="mb-5 text-xl font-semibold text-slate-900 dark:text-white">Dashboard</h2>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-5">
        <KpiCard icon={Package} label="Total Products" value={stats.totalProducts} tint="bg-indigo-50 text-indigo-600" />
        <KpiCard icon={AlertTriangle} label="Low Stock Items" value={stats.lowStockCount} tint="bg-amber-50 text-amber-600" />
        <KpiCard icon={Truck} label="Suppliers" value={stats.totalSuppliers} tint="bg-blue-50 text-blue-600" />
        <KpiCard icon={Tags} label="Categories" value={stats.totalCategories} tint="bg-purple-50 text-purple-600" />
        <KpiCard icon={DollarSign} label="Revenue (7 days)" value={`₱${stats.totalRevenue7d.toFixed(2)}`} tint="bg-green-50 text-green-600" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
          <h3 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Revenue — last 7 days</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => `₱${v.toFixed(2)}`} />
              <Line type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
          <h3 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Top products by stock level</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.topProducts}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="quantity" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {stats.lowStockCount > 0 && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          {stats.lowStockCount} product{stats.lowStockCount > 1 ? 's are' : ' is'} at or below its reorder level.
        </div>
      )}
    </div>
  );
}
