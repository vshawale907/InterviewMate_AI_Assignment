import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { interviewApi } from '../api/interview.api';
import { PageTransition } from '../components/common/PageTransition';
import { CriteriaRadarChart } from '../components/report/CriteriaRadarChart';
import { QuestionEvaluationAccordion } from '../components/report/QuestionEvaluationAccordion';
import { ScoreRing } from '../components/report/ScoreRing';
import { Badge, Button, Card, EmptyState, Skeleton, Spinner } from '../components/ui';
import { parseApiError } from '../utils/errorParser';

const EVALUATING_HINTS = [
  'Reviewing technical correctness and depth...',
  'Comparing responses against expected key points...',
  'Synthesizing personalized feedback and ideal answers...',
];

export const InterviewReportPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [reportPayload, setReportPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');
  const [hintIndex, setHintIndex] = useState(0);

  const autoTriggeredRef = useRef(false);
  const pollTimerRef = useRef(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const pollReportStatus = useCallback(async () => {
    try {
      const res = await interviewApi.getInterviewReport(id);
      const data = res.data;
      setReportPayload(data);

      if (data.report && data.evaluationStatus === 'completed') {
        setEvaluating(false);
        setError('');
        stopPolling();
        return;
      }

      if (data.evaluationStatus === 'failed') {
        setEvaluating(false);
        setError(data.evaluationError || 'AI evaluation failed. Please retry.');
        stopPolling();
        return;
      }

      if (data.evaluationStatus === 'evaluating') {
        setEvaluating(true);
        pollTimerRef.current = setTimeout(pollReportStatus, 2000);
      } else {
        setEvaluating(false);
      }
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to check evaluation status');
      setEvaluating(false);
      setError(message);
      stopPolling();
    }
  }, [id, stopPolling]);

  const runEvaluation = useCallback(async () => {
    setEvaluating(true);
    setError('');

    try {
      const res = await interviewApi.evaluateInterview(id);
      if (res.httpStatus === 202 || res.data?.inProgress) {
        pollTimerRef.current = setTimeout(pollReportStatus, 2000);
        return;
      }

      setReportPayload(res.data);
      setEvaluating(false);
      toast.success('Evaluation report ready!');
    } catch (err) {
      const { message } = parseApiError(
        err,
        'AI evaluation failed. Please try again.'
      );
      setEvaluating(false);
      setError(message);
      toast.error(message);
    }
  }, [id, pollReportStatus]);

  const loadInitialReport = useCallback(async () => {
    setLoading(true);
    setError('');
    stopPolling();

    try {
      const res = await interviewApi.getInterviewReport(id);
      const data = res.data;
      setReportPayload(data);

      if (data.interview?.status === 'created' || data.interview?.status === 'in_progress') {
        navigate(`/interview/${id}`, { replace: true });
        return;
      }

      if (data.report && data.evaluationStatus === 'completed') {
        setEvaluating(false);
        return;
      }

      if (data.evaluationStatus === 'evaluating') {
        setEvaluating(true);
        pollTimerRef.current = setTimeout(pollReportStatus, 2000);
        return;
      }

      if (data.evaluationStatus === 'failed') {
        setError(data.evaluationError || 'Evaluation failed previously. Click Retry.');
        return;
      }

      if (!autoTriggeredRef.current && data.interview?.status === 'completed') {
        autoTriggeredRef.current = true;
        runEvaluation();
      }
    } catch (err) {
      const { message } = parseApiError(err, 'Unable to load interview report');
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [id, navigate, pollReportStatus, runEvaluation, stopPolling]);

  useEffect(() => {
    autoTriggeredRef.current = false;
    loadInitialReport();
    return () => stopPolling();
  }, [loadInitialReport, stopPolling]);

  useEffect(() => {
    if (!evaluating) return undefined;
    const interval = setInterval(() => {
      setHintIndex((prev) => (prev + 1) % EVALUATING_HINTS.length);
    }, 2200);
    return () => clearInterval(interval);
  }, [evaluating]);

  const handleRetakeSimilar = () => {
    const interview = reportPayload?.interview;
    if (!interview) return;
    navigate('/interview/new', {
      state: {
        preset: {
          jobRole: interview.jobRole,
          category: interview.category,
          difficulty: interview.difficulty,
          totalQuestions: interview.totalQuestions,
          timePerQuestion: interview.timePerQuestion,
        },
      },
    });
  };

  if (loading) {
    return (
      <PageTransition>
        <div className="space-y-6">
          <Skeleton variant="card" className="h-44" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton variant="card" className="h-64" />
            <Skeleton variant="card" className="h-64" />
          </div>
        </div>
      </PageTransition>
    );
  }

  if (evaluating) {
    return (
      <PageTransition>
        <Card className="mx-auto max-w-xl p-10 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-500/40 bg-brand-500/15 text-brand-400">
            <Sparkles className="h-7 w-7 animate-pulse" />
          </div>
          <h2 className="text-2xl font-bold text-white">Evaluating your answers...</h2>
          <p className="mt-2 text-sm text-slate-400">{EVALUATING_HINTS[hintIndex]}</p>
          <div className="mt-6 flex justify-center">
            <Spinner size="lg" />
          </div>
        </Card>
      </PageTransition>
    );
  }

  if (error || !reportPayload?.report) {
    return (
      <PageTransition>
        <EmptyState
          icon={<AlertCircle className="h-6 w-6 text-rose-400" />}
          title="Could not generate evaluation report"
          description={error || 'The interview has not been evaluated yet.'}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/dashboard">
                <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back to Dashboard
                </Button>
              </Link>
              <Button onClick={runEvaluation} leftIcon={<RefreshCw className="h-4 w-4" />}>
                Retry Evaluation
              </Button>
            </div>
          }
        />
      </PageTransition>
    );
  }

  const { interview, report, items } = reportPayload;

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header & Overall Score */}
        <Card className="border-brand-500/25 p-6 sm:p-8">
          <div className="flex flex-col items-center justify-between gap-8 lg:flex-row">
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <ScoreRing score={report.overallScore} />

              <div className="space-y-2.5 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <Badge variant="brand">{interview.category}</Badge>
                  <Badge
                    variant={
                      interview.difficulty === 'Easy'
                        ? 'success'
                        : interview.difficulty === 'Hard'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {interview.difficulty}
                  </Badge>
                  <Badge variant="default">{interview.totalQuestions} Questions</Badge>
                </div>

                <h2 className="text-2xl font-bold text-white">{interview.jobRole}</h2>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                  {report.summary}
                </p>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row lg:flex-col">
              <Button
                onClick={handleRetakeSimilar}
                leftIcon={<RotateCcw className="h-4 w-4" />}
              >
                Retake Similar Interview
              </Button>
              <Link to="/dashboard">
                <Button
                  variant="outline"
                  fullWidth
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        {/* Criteria Radar Chart */}
        <Card>
          <div className="mb-5 flex items-center gap-2.5">
            <TrendingUp className="h-4 w-4 text-brand-400" />
            <h3 className="text-base font-semibold text-white">Performance Breakdown</h3>
          </div>
          <CriteriaRadarChart criteriaScores={report.criteriaScores} />
        </Card>

        {/* Strengths & Weaknesses */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-emerald-500/20">
            <h3 className="text-base font-semibold text-emerald-300">Key Strengths</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              {report.strengths.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="border-amber-500/20">
            <h3 className="text-base font-semibold text-amber-300">Areas to Improve</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              {report.weaknesses.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Recommended Topics */}
        {report.recommendedTopics?.length > 0 ? (
          <Card>
            <div className="mb-3 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-sky-400" />
              <h3 className="text-base font-semibold text-white">Recommended Study Topics</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {report.recommendedTopics.map((topic, idx) => (
                <Badge key={idx} variant="info">
                  {topic}
                </Badge>
              ))}
            </div>
          </Card>
        ) : null}

        {/* Question-Wise Accordion */}
        <QuestionEvaluationAccordion items={items} />
      </div>
    </PageTransition>
  );
};
