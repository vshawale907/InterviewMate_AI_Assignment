import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  RefreshCw,
  SkipForward,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { interviewApi } from '../api/interview.api';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card, EmptyState, Modal, Skeleton } from '../components/ui';
import { cn } from '../utils/cn';
import { parseApiError } from '../utils/errorParser';

const MAX_ANSWER_LENGTH = 10000;

const formatClock = (totalSeconds) => {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const getDraftStorageKey = (interviewId) => `interviewmate_drafts_${interviewId}`;

const loadStoredDrafts = (interviewId) => {
  try {
    const raw = sessionStorage.getItem(getDraftStorageKey(interviewId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveStoredDrafts = (interviewId, drafts) => {
  try {
    sessionStorage.setItem(getDraftStorageKey(interviewId), JSON.stringify(drafts));
  } catch {
    // Ignore storage quota errors
  }
};

const clearStoredDrafts = (interviewId) => {
  try {
    sessionStorage.removeItem(getDraftStorageKey(interviewId));
  } catch {
    // Ignore
  }
};

export const InterviewSessionPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [interview, setInterview] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answersMap, setAnswersMap] = useState({});
  const [drafts, setDrafts] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(120);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);

  const [actionError, setActionError] = useState('');
  const [failedAction, setFailedAction] = useState(null);
  const [validationError, setValidationError] = useState('');

  const expiryTriggeredRef = useRef(false);
  const questionStartSecondsRef = useRef(120);

  const currentQuestion = questions[currentIndex] || null;

  // Load or resume session on mount
  const initSession = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      let sessionRes = await interviewApi.getSession(id);
      let sessionData = sessionRes.data;

      if (
        sessionData.interview.status === 'completed' ||
        sessionData.interview.status === 'evaluated'
      ) {
        clearStoredDrafts(id);
        navigate(`/interview/${id}/report`, { replace: true });
        return;
      }

      if (sessionData.interview.status === 'created') {
        await interviewApi.startInterview(id);
        sessionRes = await interviewApi.getSession(id);
        sessionData = sessionRes.data;
      }

      const nextAnswersMap = {};
      for (const ans of sessionData.answers || []) {
        nextAnswersMap[ans.question] = ans;
      }

      const storedDrafts = loadStoredDrafts(id);
      const mergedDrafts = {};
      for (const q of sessionData.questions || []) {
        if (storedDrafts[q.id] !== undefined) {
          mergedDrafts[q.id] = storedDrafts[q.id];
        } else if (nextAnswersMap[q.id] && !nextAnswersMap[q.id].skipped) {
          mergedDrafts[q.id] = nextAnswersMap[q.id].answerText || '';
        } else {
          mergedDrafts[q.id] = '';
        }
      }

      const resumeIndex = sessionData.progress?.currentQuestionIndex ?? 0;
      const initialRemaining =
        typeof sessionData.remainingTime === 'number'
          ? sessionData.remainingTime
          : sessionData.interview.timePerQuestion;

      setInterview(sessionData.interview);
      setQuestions(sessionData.questions || []);
      setAnswersMap(nextAnswersMap);
      setDrafts(mergedDrafts);
      setCurrentIndex(resumeIndex);
      setSecondsLeft(initialRemaining);
      questionStartSecondsRef.current = sessionData.interview.timePerQuestion;
      expiryTriggeredRef.current = initialRemaining <= 0;
    } catch (error) {
      const { message } = parseApiError(error, 'Failed to load interview session');
      setLoadError(message);
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    initSession();
  }, [initSession]);

  // Accidental tab-close warning while session is active
  useEffect(() => {
    if (!interview || interview.status !== 'in_progress' || finishing) {
      return undefined;
    }

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [interview, finishing]);

  const moveToQuestion = useCallback(
    (targetIndex) => {
      if (!interview || targetIndex < 0 || targetIndex >= questions.length) return;
      setCurrentIndex(targetIndex);
      setValidationError('');
      setActionError('');
      setFailedAction(null);
      expiryTriggeredRef.current = false;
      setSecondsLeft(interview.timePerQuestion);
      questionStartSecondsRef.current = interview.timePerQuestion;
    },
    [interview, questions.length]
  );

  const persistQuestionResponse = useCallback(
    async ({ questionId, answerText, skipped, timeTaken, advanceOnSuccess = true, reason = 'manual' }) => {
      setSubmitting(true);
      setActionError('');
      setFailedAction(null);

      try {
        const res = await interviewApi.saveAnswer(id, {
          questionId,
          answerText,
          skipped,
          timeTaken,
        });

        const saved = res.data.answer;
        setAnswersMap((prev) => ({
          ...prev,
          [questionId]: saved,
        }));

        if (skipped) {
          setDrafts((prev) => {
            const next = { ...prev, [questionId]: '' };
            saveStoredDrafts(id, next);
            return next;
          });
        }

        if (reason === 'timeout') {
          toast('Time is up! Response auto-saved.', { icon: '⏱️' });
        } else if (skipped) {
          toast('Question skipped');
        } else {
          toast.success('Answer saved');
        }

        if (advanceOnSuccess) {
          if (currentIndex + 1 < questions.length) {
            moveToQuestion(currentIndex + 1);
          } else {
            setIsFinishModalOpen(true);
          }
        }
      } catch (error) {
        const { message } = parseApiError(error, 'Failed to save your response. Please retry.');
        setActionError(message);
        setFailedAction({
          type: 'save',
          payload: { questionId, answerText, skipped, timeTaken, advanceOnSuccess, reason },
        });
        toast.error(message);
      } finally {
        setSubmitting(false);
      }
    },
    [currentIndex, id, moveToQuestion, questions.length]
  );

  // Per-question countdown timer
  useEffect(() => {
    if (loading || !interview || interview.status !== 'in_progress' || !currentQuestion) {
      return undefined;
    }

    if (secondsLeft <= 0) {
      return undefined;
    }

    const timerId = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timerId);
  }, [loading, interview, currentQuestion, secondsLeft]);

  // Handle timer expiry once per question
  useEffect(() => {
    if (
      loading ||
      !interview ||
      interview.status !== 'in_progress' ||
      !currentQuestion ||
      submitting ||
      finishing ||
      isFinishModalOpen
    ) {
      return;
    }

    if (secondsLeft === 0 && !expiryTriggeredRef.current) {
      expiryTriggeredRef.current = true;
      const typed = (drafts[currentQuestion.id] || '').trim();
      const shouldSkip = typed.length === 0;

      persistQuestionResponse({
        questionId: currentQuestion.id,
        answerText: shouldSkip ? '' : typed,
        skipped: shouldSkip,
        timeTaken: interview.timePerQuestion,
        advanceOnSuccess: true,
        reason: 'timeout',
      });
    }
  }, [
    loading,
    interview,
    currentQuestion,
    secondsLeft,
    submitting,
    finishing,
    isFinishModalOpen,
    drafts,
    persistQuestionResponse,
  ]);

  const handleDraftChange = (e) => {
    if (!currentQuestion) return;
    const value = e.target.value.slice(0, MAX_ANSWER_LENGTH);
    setDrafts((prev) => {
      const next = { ...prev, [currentQuestion.id]: value };
      saveStoredDrafts(id, next);
      return next;
    });
    if (validationError) setValidationError('');
    if (actionError) setActionError('');
  };

  const computeElapsedForQuestion = () => {
    if (!interview) return 0;
    const elapsed = interview.timePerQuestion - secondsLeft;
    return Math.max(1, Math.min(interview.timePerQuestion, elapsed));
  };

  const handleSubmitAndNext = async () => {
    if (!currentQuestion) return;
    const text = (drafts[currentQuestion.id] || '').trim();

    if (!text) {
      setValidationError('Please enter an answer before submitting, or click Skip.');
      return;
    }

    await persistQuestionResponse({
      questionId: currentQuestion.id,
      answerText: text,
      skipped: false,
      timeTaken: computeElapsedForQuestion(),
      advanceOnSuccess: true,
      reason: 'manual',
    });
  };

  const handleSkipQuestion = async () => {
    if (!currentQuestion) return;

    await persistQuestionResponse({
      questionId: currentQuestion.id,
      answerText: '',
      skipped: true,
      timeTaken: computeElapsedForQuestion(),
      advanceOnSuccess: true,
      reason: 'skip',
    });
  };

  const handleConfirmFinish = async () => {
    setFinishing(true);
    setActionError('');
    setFailedAction(null);

    try {
      await interviewApi.finishInterview(id);
      clearStoredDrafts(id);
      setInterview((prev) => (prev ? { ...prev, status: 'completed' } : prev));
      setIsFinishModalOpen(false);
      toast.success('Interview finished!');
      navigate(`/interview/${id}/report`, { replace: true });
    } catch (error) {
      const { message } = parseApiError(error, 'Could not finish interview. Please retry.');
      setActionError(message);
      setFailedAction({ type: 'finish' });
      toast.error(message);
    } finally {
      setFinishing(false);
    }
  };

  const handleRetryFailedAction = async () => {
    if (!failedAction) return;
    if (failedAction.type === 'save') {
      await persistQuestionResponse(failedAction.payload);
    } else if (failedAction.type === 'finish') {
      await handleConfirmFinish();
    }
  };

  const stats = useMemo(() => {
    let answered = 0;
    let skipped = 0;
    for (const q of questions) {
      const ans = answersMap[q.id];
      if (!ans) continue;
      if (ans.skipped) skipped += 1;
      else if (ans.answerText?.trim()) answered += 1;
    }
    const unanswered = Math.max(0, questions.length - answered - skipped);
    const completionPct =
      questions.length > 0 ? Math.round(((answered + skipped) / questions.length) * 100) : 0;
    return { answered, skipped, unanswered, completionPct };
  }, [questions, answersMap]);

  if (loading) {
    return (
      <PageTransition>
        <div className="space-y-6">
          <Skeleton variant="rect" className="h-20" />
          <div className="grid gap-6 lg:grid-cols-4">
            <Skeleton variant="card" className="h-96 lg:col-span-3" />
            <Skeleton variant="card" className="h-64" />
          </div>
        </div>
      </PageTransition>
    );
  }

  if (loadError || !interview || questions.length === 0) {
    return (
      <PageTransition>
        <EmptyState
          icon={<AlertCircle className="h-6 w-6 text-rose-400" />}
          title="Unable to start interview session"
          description={loadError || 'No questions were found for this interview.'}
          action={
            <div className="flex gap-3">
              <Link to="/dashboard">
                <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Dashboard
                </Button>
              </Link>
              <Button onClick={initSession} leftIcon={<RefreshCw className="h-4 w-4" />}>
                Retry
              </Button>
            </div>
          }
        />
      </PageTransition>
    );
  }

  const currentDraft = drafts[currentQuestion.id] || '';
  const timerRatio = interview.timePerQuestion > 0 ? secondsLeft / interview.timePerQuestion : 0;
  const isCriticalTime = secondsLeft <= 15;
  const isLowTime = !isCriticalTime && (secondsLeft <= 30 || timerRatio <= 0.25);

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Top Session Progress Bar */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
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
                <span className="text-xs font-medium text-slate-400">
                  {interview.jobRole}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold text-white">
                  Question {currentIndex + 1} of {questions.length}
                </h2>
                <span className="text-xs text-slate-400">
                  ({stats.answered} answered, {stats.skipped} skipped)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Countdown Timer */}
              <div
                aria-live="polite"
                className={cn(
                  'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-semibold transition-colors',
                  isCriticalTime
                    ? 'animate-pulse border-rose-500/50 bg-rose-500/15 text-rose-300'
                    : isLowTime
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      : 'border-slate-700 bg-surface-950 text-slate-100'
                )}
              >
                <Clock className="h-4 w-4" />
                <span>{formatClock(secondsLeft)}</span>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsFinishModalOpen(true)}
                leftIcon={<Flag className="h-4 w-4" />}
              >
                Finish
              </Button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-indigo-400 transition-all duration-300"
                style={{
                  width: `${Math.max(
                    Math.round(((currentIndex + 1) / questions.length) * 100),
                    stats.completionPct
                  )}%`,
                }}
              />
            </div>
          </div>
        </Card>

        {/* Action Failure Retry Banner */}
        {actionError ? (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <p className="font-medium">Your typed answer is preserved locally</p>
                <p className="text-xs text-rose-300/90">{actionError}</p>
              </div>
            </div>
            {failedAction ? (
              <Button
                variant="danger"
                size="sm"
                onClick={handleRetryFailedAction}
                loading={submitting || finishing}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Retry
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-4">
          {/* Active Question Panel */}
          <div className="lg:col-span-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <Card className="p-6 sm:p-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-brand-400">
                        QUESTION {String(currentQuestion.order).padStart(2, '0')}
                      </span>
                      <Badge variant="info">{currentQuestion.topic}</Badge>
                    </div>

                    {answersMap[currentQuestion.id] ? (
                      answersMap[currentQuestion.id].skipped ? (
                        <Badge variant="warning">Previously Skipped</Badge>
                      ) : (
                        <Badge variant="success" dot>
                          Saved
                        </Badge>
                      )
                    ) : null}
                  </div>

                  <h3 className="text-xl font-semibold leading-relaxed text-white sm:text-2xl">
                    {currentQuestion.text}
                  </h3>

                  <div className="mt-6 space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="interview-answer-input"
                        className="text-sm font-medium text-slate-300"
                      >
                        Your Response
                      </label>
                      <span className="font-mono text-xs text-slate-400">
                        {currentDraft.length.toLocaleString()} / {MAX_ANSWER_LENGTH.toLocaleString()} chars
                      </span>
                    </div>

                    <textarea
                      id="interview-answer-input"
                      rows={8}
                      value={currentDraft}
                      onChange={handleDraftChange}
                      disabled={submitting || finishing}
                      placeholder="Structure your thoughts clearly. Mention key concepts, trade-offs, and examples..."
                      className={cn(
                        'w-full resize-y rounded-2xl border bg-surface-950/90 p-4 text-base leading-relaxed text-slate-100 placeholder:text-slate-500',
                        'transition-colors focus:outline-none focus:ring-2',
                        validationError
                          ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
                          : 'border-slate-700/80 hover:border-slate-600 focus:border-brand-500 focus:ring-brand-500/25'
                      )}
                    />

                    {validationError ? (
                      <p className="text-xs text-rose-400">{validationError}</p>
                    ) : null}
                  </div>

                  {/* Controls */}
                  <div className="mt-6 flex flex-col-reverse justify-between gap-3 border-t border-slate-800/80 pt-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        disabled={currentIndex === 0 || submitting || finishing}
                        onClick={() => moveToQuestion(currentIndex - 1)}
                        leftIcon={<ArrowLeft className="h-4 w-4" />}
                      >
                        Previous
                      </Button>

                      <Button
                        variant="outline"
                        disabled={submitting || finishing}
                        onClick={handleSkipQuestion}
                        leftIcon={<SkipForward className="h-4 w-4" />}
                      >
                        Skip
                      </Button>
                    </div>

                    <Button
                      size="lg"
                      loading={submitting}
                      disabled={finishing}
                      onClick={handleSubmitAndNext}
                      rightIcon={
                        currentIndex + 1 < questions.length ? (
                          <ArrowRight className="h-4 w-4" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )
                      }
                    >
                      {currentIndex + 1 < questions.length
                        ? 'Submit & Next'
                        : 'Save & Review Finish'}
                    </Button>
                  </div>
                </Card>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Question Navigator Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24 p-5">
              <h3 className="text-sm font-semibold text-white">Question Navigator</h3>
              <p className="mt-1 text-xs text-slate-400">
                Jump between questions or check completion status.
              </p>

              <div className="mt-4 grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const ans = answersMap[q.id];
                  const isCurrent = idx === currentIndex;
                  const isSkipped = Boolean(ans?.skipped);
                  const isAnswered = Boolean(ans && !ans.skipped && ans.answerText?.trim());

                  return (
                    <button
                      key={q.id}
                      type="button"
                      disabled={submitting || finishing}
                      onClick={() => moveToQuestion(idx)}
                      className={cn(
                        'flex h-10 items-center justify-center rounded-xl border font-mono text-xs font-semibold transition-all',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
                        isCurrent
                          ? 'border-brand-400 bg-brand-600/25 text-white ring-2 ring-brand-500/40'
                          : isAnswered
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                            : isSkipped
                              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                              : 'border-slate-800 bg-surface-950/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    Answered
                  </span>
                  <span className="font-medium text-slate-200">{stats.answered}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Skipped
                  </span>
                  <span className="font-medium text-slate-200">{stats.skipped}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                    Remaining
                  </span>
                  <span className="font-medium text-slate-200">{stats.unanswered}</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Confirm Finish Modal */}
      <Modal
        isOpen={isFinishModalOpen}
        onClose={() => {
          if (!finishing) setIsFinishModalOpen(false);
        }}
        title="Finish Interview Session?"
        description="Once completed, answers are locked and any remaining unanswered questions will be marked as skipped."
        footer={
          <>
            <Button
              variant="outline"
              disabled={finishing}
              onClick={() => setIsFinishModalOpen(false)}
            >
              Keep Practicing
            </Button>
            <Button
              loading={finishing}
              onClick={handleConfirmFinish}
              leftIcon={<Flag className="h-4 w-4" />}
            >
              {finishing ? 'Finishing...' : 'Confirm & Finish'}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-800 bg-surface-950/70 p-4 text-center">
          <div>
            <p className="text-xl font-bold text-emerald-400">{stats.answered}</p>
            <p className="text-xs text-slate-400">Answered</p>
          </div>
          <div>
            <p className="text-xl font-bold text-amber-400">{stats.skipped}</p>
            <p className="text-xs text-slate-400">Skipped</p>
          </div>
          <div>
            <p className="text-xl font-bold text-slate-300">{stats.unanswered}</p>
            <p className="text-xs text-slate-400">Unanswered</p>
          </div>
        </div>
      </Modal>
    </PageTransition>
  );
};
