import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';

export const NotFoundPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center animate-fade-in-up">
        <p className="text-6xl font-bold text-[var(--ui-primary)]">404</p>
        <h1 className="mt-4 text-3xl font-bold text-[var(--ui-text)]">Page not found</h1>
        <p className="mt-2 text-[var(--ui-muted)]">
          Sorry, we couldn't find the page you're looking for.
        </p>
        <div className="mt-6">
          <Link to="/">
            <Button>Go back home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
