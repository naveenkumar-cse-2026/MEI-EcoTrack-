import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-neutral-600">
        The route you requested does not exist in MEI EcoTrack.
      </p>
      <Link to="/" className="mt-6">
        <Button variant="primary" icon={<ArrowLeft className="h-4 w-4" />}>
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
