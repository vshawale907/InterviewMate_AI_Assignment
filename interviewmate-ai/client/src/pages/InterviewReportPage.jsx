import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Layers, PlusCircle, Sparkles } from 'lucide-react';
import { interviewApi } from '../api/interview.api';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { parseApiError } from '../utils/errorParser';

export const InterviewReportPage = () => {
  const { id } = useParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await interviewApi.getSession(id);
      setSession(res.data);
    } catch (err) {
      const { message } = parseApiError(err, 'Unable to load interview report');
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  if (loading) {
    return (
      <PageTransition>
        <div className="space-y-5">
          <Skeleton variant="card" />
          <Skeleton variant="rect" />
        </div>
      </PageTransition>
    );
  }

  if (error || !session) {
    return (
      <PageTransition>
        <EmptyState
          icon={<AlertCircle className="h-6 w-6 text-rose-400" />}
          title="Unable to load report"
          description={error || 'Interview details could not be loaded.'}
          action={
            <Link to="/dashboard">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to Dashboard
              </Button>
            </Link>
          }
        />
      </PageTransition>
    );
  }

  const { interview, progress } = session;

  return (
    <PageTransition>
      <div className="space-y-6">
        <Card className="border-emerald-500/25">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success" dot>
                  Session {interview.status}
                </Badge>
                <Badge variant="brand">{interview.category}</Badge>
                <Badge variant="default">{interview.difficulty}</Badge>
              </div>
              <h2 className="text-2xl font-bold text-white">{interview.jobRole}</h2>
              <p className="text-sm text-slate-400">
                Completed {progress.answeredCount} answered and {progress.skippedCount} skipped out
                of {progress.totalQuestions} questions.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/dashboard">
                <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Dashboard
                </Button>
              </Link>
              <Link to="/interview/new">
                <Button leftIcon={<PlusCircle className="h-4 w-4" />}>New Interview</Button>
              </Link>
            </div>
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <p className="text-xs text-slate-400">Total Questions</p>
            <p className="mt-1 text-2xl font-bold text-white">{progress.totalQuestions}</p>
          </Card>
          <Card>
            <p className="text-xs text-slate-400">Answered</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
              {progress.answeredCount}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-slate-400">Skipped</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-amber-400">
              <Layers className="h-5 w-5" />
              {progress.skippedCount}
            </p>
          </Card>
        </div>

        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="AI Evaluation Report Coming in Phase 6"
          description="Your answers are safely saved in MongoDB. Detailed Gemini rubric scoring, strengths, improvement areas, and ideal answer guides will appear on this report page in Phase 6."
        />
      </div>
    </PageTransition>
  );
};
