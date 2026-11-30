import { Link } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card, EmptyState } from '../components/ui';

export const PlaceholderPage = ({ title, description, phaseLabel = 'Upcoming Phase' }) => {
  return (
    <PageTransition>
      <Card className="p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="brand" dot>
              {phaseLabel}
            </Badge>
            <h2 className="mt-2 text-xl font-bold text-white">{title}</h2>
          </div>

          <Link to="/dashboard">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title={`${title} is scheduled for a future phase`}
          description={description}
        />
      </Card>
    </PageTransition>
  );
};
