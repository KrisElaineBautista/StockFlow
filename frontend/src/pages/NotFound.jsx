import { Link } from 'react-router-dom';
import { PackageX } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <PackageX className="mb-4 h-16 w-16 text-slate-300 dark:text-slate-700" />
      <h1 className="mb-2 text-3xl font-semibold text-slate-900 dark:text-white">404</h1>
      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        This page doesn't exist — it may have been moved or the link is incorrect.
      </p>
      <Link
        to="/"
        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
