'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RotateCcw, Home } from 'lucide-react';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Unhandled app error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 shadow-xl p-8 flex flex-col items-center gap-6">
        <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center text-red-500">
          <AlertCircle className="w-9 h-9" />
        </div>

        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Something went wrong!</h1>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            An unexpected error occurred while loading this page. Our team has been notified.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full">
          <button
            onClick={() => reset()}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-brand hover:bg-blue-700 text-white font-bold text-sm transition"
          >
            <RotateCcw className="w-4 h-4" />
            Try again
          </button>
          
          <Link
            href="/"
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold text-sm transition"
          >
            <Home className="w-4 h-4" />
            Go back home
          </Link>
        </div>
      </div>
    </div>
  );
}
