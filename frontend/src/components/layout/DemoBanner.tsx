import { useAuthStore } from '@stores/authStore';
import { AlertCircle, Info } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DemoBanner() {
  const user = useAuthStore((state) => state.user);

  if (!user?.isDemo) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-yellow-500/10 via-amber-500/10 to-orange-500/10 border-b border-yellow-500/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-2.5 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Info className="h-4 w-4 text-yellow-600 dark:text-yellow-400 flex-shrink-0" />
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200 truncate">
                Demo Mode Active
              </p>
              <span className="hidden sm:inline text-yellow-600 dark:text-yellow-400">•</span>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 truncate">
                Some features are restricted
              </p>
            </div>
          </div>
          <Link
            to="/register"
            className="flex-shrink-0 text-xs font-semibold text-yellow-800 dark:text-yellow-200 hover:text-yellow-900 dark:hover:text-yellow-100 underline-offset-4 hover:underline transition-colors whitespace-nowrap"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
