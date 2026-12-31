import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function BackToLogin() {
  return (
    <div className="text-center">
      <Link
        to="/login"
        className="inline-flex min-h-[44px] items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
        Back to login
      </Link>
    </div>
  );
}
