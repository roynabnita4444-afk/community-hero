import Link from 'next/link';
import { Home, HelpCircle } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 shadow-xl p-8 flex flex-col items-center gap-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-500">
          <HelpCircle className="w-9 h-9" />
        </div>

        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Issue not found</h1>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            The page or civic issue report you are looking for does not exist or has been deleted.
          </p>
        </div>

        <Link
          href="/"
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-brand hover:bg-blue-700 text-white font-bold text-sm transition"
        >
          <Home className="w-4 h-4" />
          Back to home
        </Link>
      </div>
    </div>
  );
}
