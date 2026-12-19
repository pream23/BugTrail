import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

const NotFoundPage = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 text-center">
    <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
      <Compass className="w-7 h-7" />
    </div>
    <h1 className="text-3xl font-bold text-slate-900">404 — Page not found</h1>
    <p className="text-sm text-slate-500 mt-2 max-w-sm">
      The page you are looking for doesn&apos;t exist or may have been moved.
    </p>
    <Link
      to="/"
      className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors"
    >
      Back to Dashboard
    </Link>
  </div>
);

export default NotFoundPage;
