import { useAuthStore } from '@stores/authStore';
import { Info } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DemoBanner() {
  const user = useAuthStore((state) => state.user);

  if (!user?.isDemo) {
    return null;
  }

  return (
    <div className="border-b border-warning/25 bg-warning/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-2.5 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Info className="h-4 w-4 shrink-0 text-warning" />
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
              <p className="truncate text-sm font-medium text-warning">Demo Mode Active</p>
              <span className="hidden sm:inline text-warning text-warning">•</span>
              <p className="text-xs text-warning text-warning truncate">
                Some features are restricted
              </p>
            </div>
          </div>
          <Link
            to="/register"
            className="flex-shrink-0 text-xs font-semibold text-warning text-warning hover:text-warning hover:text-warning underline-offset-4 hover:underline transition-colors whitespace-nowrap"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
