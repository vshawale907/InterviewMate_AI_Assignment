import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { PageTransition } from '../components/common/PageTransition';
import { Button, EmptyState } from '../components/ui';

export const NotFoundPage = () => {
  return (
    <PageTransition>
      <div className="flex min-h-screen items-center justify-center bg-surface-950 px-4">
        <div className="w-full max-w-md">
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="Page not found"
            description="The page you requested does not exist or has been moved."
            action={
              <Link to="/">
                <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>Back to Home</Button>
              </Link>
            }
          />
        </div>
      </div>
    </PageTransition>
  );
};
