import { Link } from 'react-router-dom';
import { AppLayout } from '@/layouts';
import { Card, Button } from '@/components/ui';

export const UnauthorizedPage = () => {
  return (
    <AppLayout breadcrumbs={[{ label: 'Unauthorized' }]}>
      <div className="max-w-xl mx-auto pt-12">
        <Card className="text-center space-y-4 animate-fade-in-up">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ui-warning-soft)] text-[var(--ui-warning)]">
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01M5.25 20h13.5a1.25 1.25 0 001.1-1.85l-6.75-13.5a1.25 1.25 0 00-2.2 0l-6.75 13.5A1.25 1.25 0 005.25 20z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[var(--ui-text)]">You don't have access</h1>
          <p className="text-[var(--ui-muted)]">
            Your account doesn't have permission to view this page. If you think this is a mistake,
            please contact an administrator.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/">
              <Button variant="outline">Go to Dashboard</Button>
            </Link>
            <Link to="/tickets">
              <Button>View Tickets</Button>
            </Link>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
};
