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
  Mic,
  MicOff,
  Pause,
  Play,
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
const WAVEFORM_BARS = 12;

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
  const [isPaused, setIsPaused] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);

  const [actionError, setActionError] = useState('');
  const [failedAction, setFailedAction] = useState(null);
  const [validationError, setValidationError] = useState('');

  // Optional real microphone & live Web Audio waveform state (inactive by default)
  const [micActive, setMicActive] = useState(false);
  const [micLevels, setMicLevels] = useState(() => Array(WAVEFORM_BARS).fill(0));
  const [micStatusText, setMicStatusText] = useState('Microphone off');

  const expiryTriggeredRef = useRef(false);
  const questionStartSecondsRef = useRef(120);
  const currentQuestionIdRef = useRef(null);

  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const animFrameRef = useRef(null);
  const recognitionRef = useRef(null);

  const currentQuestion = questions[currentIndex] || null;
  currentQuestionIdRef.current = currentQuestion?.id || null;

  const stopMicrophone = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
    setMicActive(false);
    setMicLevels(Array(WAVEFORM_BARS).fill(0));
    setMicStatusText('Microphone off');
  }, []);

  useEffect(() => () => stopMicrophone(), [stopMicrophone]);

  const startMicrophone = useCallback(async () => {
    if (!navigator?.mediaDevices?.getUserMedia) {
      toast.error('Microphone access is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);

        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const updateWaveform = () => {
          analyser.getByteFrequencyData(freqData);
          const nextBars = Array.from({ length: WAVEFORM_BARS }, (_, idx) => {
            const bin = freqData[Math.min(idx + 1, freqData.length - 1)] || 0;
            return Math.min(1, bin / 180);
          });
          setMicLevels(nextBars);
          animFrameRef.current = requestAnimationFrame(updateWaveform);
        };
        animFrameRef.current = requestAnimationFrame(updateWaveform);
      }

      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        const recognition = new SpeechRec();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        recognition.onresult = (event) => {
          let spoken = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            if (event.results[i].isFinal) {
              spoken += `${event.results[i][0].transcript} `;
            }
          }
          const cleaned = spoken.trim();
          const qId = currentQuestionIdRef.current;
          if (cleaned && qId) {
            setDrafts((prev) => {
              const existing = prev[qId] || '';
              const joined = existing ? `${existing.trimEnd()} ${cleaned}` : cleaned;
              const next = { ...prev, [qId]: joined.slice(0, MAX_ANSWER_LENGTH) };
              saveStoredDrafts(id, next);
              return next;
            });
            setValidationError('');
          }
        };
        recognition.onerror = () => {
          setMicStatusText('Voice active (dictation unavailable)');
        };
        recognition.onend = () => {
          if (micStreamRef.current && recognitionRef.current === recognition) {
            try {
              recognition.start();
            } catch {
              // Ignore restart failures
            }
          }
        };
        recognition.start();
        recognitionRef.current = recognition;
        setMicStatusText('Listening & transcribing');
      } else {
        setMicStatusText('Microphone live');
      }

      setMicActive(true);
    } catch {
      stopMicrophone();
      toast.error('Microphone permission was denied or unavailable.');
    }
  }, [id, stopMicrophone]);

  const toggleMicrophone = () => {
    if (micActive) {
      stopMicrophone();
    } else {
      startMicrophone();
    }
  };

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
      setIsPaused(false);
      expiryTriggeredRef.current = false;
      setSecondsLeft(interview.timePerQuestion);
      questionStartSecondsRef.current = interview.timePerQuestion;
    },
    [interview, questions.length]
  );

  const persistQuestionResponse = useCallback(
    async ({
      questionId,
      answerText,
      skipped,
      timeTaken,
      advanceOnSuccess = true,
      reason = 'manual',
    }) => {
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
          toast('Time is up. Your response has been saved.');
        } else if (skipped) {
          toast('Question skipped');
        } else {
          toast.success('Response saved');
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

  // Per-question countdown timer (respects Pause state)
  useEffect(() => {
    if (
      loading ||
      !interview ||
      interview.status !== 'in_progress' ||
      !currentQuestion ||
      isPaused ||
      isFinishModalOpen
    ) {
      return undefined;
    }

    if (secondsLeft <= 0) {
      return undefined;
    }

    const timerId = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timerId);
  }, [loading, interview, currentQuestion, secondsLeft, isPaused, isFinishModalOpen]);

  // Handle timer expiry once per question
  useEffect(() => {
    if (
      loading ||
      !interview ||
      interview.status !== 'in_progress' ||
      !currentQuestion ||
      submitting ||
      finishing ||
      isPaused ||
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
    isPaused,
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
      setValidationError('Please enter a response before submitting, or choose Skip.');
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
    stopMicrophone();

    try {
      await interviewApi.finishInterview(id);
      clearStoredDrafts(id);
      setInterview((prev) => (prev ? { ...prev, status: 'completed' } : prev));
      setIsFinishModalOpen(false);
      toast.success('Session completed');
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
          <Skeleton variant="rect" className="h-24" />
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
          icon={<AlertCircle className="h-6 w-6 text-status-error" />}
          title="Unable to start interview session"
          description={loadError || 'No questions were found for this interview.'}
          action={
            <div className="flex gap-3">
              <Link to="/dashboard">
                <Button variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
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
        {/* Distraction-Free Session Header */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            {/* Interviewer Identity + Question Counter */}
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-sand-strong bg-oat font-serif text-lg text-ink">
                M<span className="text-terracotta">.</span>
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-ink">Morrow Coach</span>
                  <span className="text-ink-muted">•</span>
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
                  <span className="text-xs text-ink-secondary">{interview.jobRole}</span>
                </div>

                <div className="flex items-center gap-3">
                  <h2 className="text-base font-semibold text-ink sm:text-lg">
                    Question {currentIndex + 1} of {questions.length}
                  </h2>
                  <span className="text-xs text-ink-secondary">
                    ({stats.answered} answered, {stats.skipped} skipped)
                  </span>
                </div>
              </div>
            </div>

            {/* Timer + Pause + End Session */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                aria-live="polite"
                className={cn(
                  'inline-flex items-center gap-2 rounded-[10px] border px-3 py-2 font-mono text-sm font-semibold transition-colors',
                  isPaused
                    ? 'border-sand bg-oat text-ink-secondary'
                    : isCriticalTime
                      ? 'border-status-error/45 bg-[#F9E3E0] text-status-error'
                      : isLowTime
                        ? 'border-gold/70 bg-gold-soft text-gold-deep'
                        : 'border-sand bg-cream text-ink'
                )}
              >
                <Clock className="h-4 w-4" />
                <span>{formatClock(secondsLeft)}</span>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsPaused((prev) => !prev)}
                leftIcon={isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              >
                {isPaused ? 'Resume' : 'Pause'}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsFinishModalOpen(true)}
                leftIcon={<Flag className="h-3.5 w-3.5" />}
              >
                End interview
              </Button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-oat">
              <div
                className="h-full rounded-full bg-terracotta transition-all duration-300"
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
            className="flex flex-col justify-between gap-3 rounded-[14px] border border-status-error/35 bg-[#F9E3E0] p-4 text-sm text-[#9E4237] sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-medium">Your typed response is safely preserved locally</p>
                <p className="text-xs opacity-90">{actionError}</p>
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
          {/* Active Question Focus Panel */}
          <div className="lg:col-span-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <Card className="p-6 sm:p-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-terracotta">
                        QUESTION {String(currentQuestion.order).padStart(2, '0')}
                      </span>
                      <Badge variant="default">{currentQuestion.topic}</Badge>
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

                  {/* Primary Question Focus */}
                  <h3 className="font-serif text-2xl leading-snug text-ink sm:text-[28px]">
                    {currentQuestion.text}
                  </h3>

                  {/* Optional Voice Controls & Real Audio Waveform */}
                  <div className="mt-6 flex flex-col justify-between gap-3 rounded-[12px] border border-sand bg-cream/70 px-4 py-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        size="sm"
                        variant={micActive ? 'primary' : 'secondary'}
                        onClick={toggleMicrophone}
                        leftIcon={
                          micActive ? (
                            <Mic className="h-3.5 w-3.5" />
                          ) : (
                            <MicOff className="h-3.5 w-3.5" />
                          )
                        }
                      >
                        {micActive ? 'Stop Mic' : 'Speak Answer'}
                      </Button>
                      <span
                        className={cn(
                          'text-xs font-medium',
                          micActive ? 'text-terracotta-hover' : 'text-ink-muted'
                        )}
                      >
                        {micStatusText}
                      </span>
                    </div>

                    {/* Audio Waveform (strictly reactive when mic is active; calm static baseline when off) */}
                    <div
                      aria-label={micActive ? 'Live microphone audio waveform' : 'Microphone inactive'}
                      className="flex h-6 items-center gap-1"
                    >
                      {micLevels.map((level, idx) => (
                        <span
                          key={idx}
                          className={cn(
                            'w-1 rounded-full transition-all duration-75',
                            micActive ? 'bg-terracotta' : 'bg-sand-strong'
                          )}
                          style={{
                            height: micActive ? `${Math.max(4, Math.round(level * 22))}px` : '3px',
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Response Textarea */}
                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="interview-answer-input"
                        className="text-[13px] font-medium text-ink"
                      >
                        Your Answer
                      </label>
                      <span className="font-mono text-xs text-ink-muted">
                        {currentDraft.length.toLocaleString()} /{' '}
                        {MAX_ANSWER_LENGTH.toLocaleString()} chars
                      </span>
                    </div>

                    <textarea
                      id="interview-answer-input"
                      rows={8}
                      value={currentDraft}
                      onChange={handleDraftChange}
                      disabled={submitting || finishing}
                      placeholder="Take a breath and structure your answer clearly. Walk through core concepts, trade-offs, and a concrete example..."
                      className={cn(
                        'w-full resize-y rounded-[14px] border bg-cream/65 p-4 text-[15px] leading-relaxed text-ink placeholder:text-ink-muted',
                        'transition-colors focus:bg-ivory focus:outline-none focus:ring-2',
                        validationError
                          ? 'border-status-error/80 focus:border-status-error focus:ring-status-error/15'
                          : 'border-sand hover:border-sand-strong focus:border-terracotta focus:ring-terracotta/15'
                      )}
                    />

                    {validationError ? (
                      <p className="text-xs text-status-error">{validationError}</p>
                    ) : null}
                  </div>

                  {/* Action Controls */}
                  <div className="mt-6 flex flex-col-reverse justify-between gap-3 border-t border-sand pt-5 sm:flex-row sm:items-center">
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
                        variant="secondary"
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
              <h3 className="text-sm font-semibold text-ink">Question Navigator</h3>
              <p className="mt-1 text-xs text-ink-secondary">
                Move between prompts or check your pacing.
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
                        'flex h-10 items-center justify-center rounded-[10px] border font-mono text-xs font-semibold transition-all',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta',
                        isCurrent
                          ? 'border-terracotta bg-terracotta-soft text-ink ring-2 ring-terracotta/25'
                          : isAnswered
                            ? 'border-sage/40 bg-sage-soft text-sage-deep hover:bg-sage-soft/80'
                            : isSkipped
                              ? 'border-gold/60 bg-gold-soft text-gold-deep'
                              : 'border-sand bg-cream/65 text-ink-secondary hover:border-sand-strong hover:text-ink'
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 space-y-2 border-t border-sand pt-4 text-xs text-ink-secondary">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-sage" />
                    Answered
                  </span>
                  <span className="font-medium text-ink">{stats.answered}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-gold" />
                    Skipped
                  </span>
                  <span className="font-medium text-ink">{stats.skipped}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-sand-strong" />
                    Remaining
                  </span>
                  <span className="font-medium text-ink">{stats.unanswered}</span>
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
        title="Ready to wrap up this session?"
        description="Once completed, your answers are finalized for coaching feedback and any remaining unanswered prompts are marked as skipped."
        footer={
          <>
            <Button
              variant="secondary"
              disabled={finishing}
              onClick={() => setIsFinishModalOpen(false)}
            >
              Keep practicing
            </Button>
            <Button
              loading={finishing}
              onClick={handleConfirmFinish}
              leftIcon={<Flag className="h-4 w-4" />}
            >
              {finishing ? 'Finishing...' : 'Finish & Review'}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-3 gap-3 rounded-[12px] border border-sand bg-cream/70 p-4 text-center">
          <div>
            <p className="font-serif text-2xl text-sage-deep">{stats.answered}</p>
            <p className="text-xs text-ink-secondary">Answered</p>
          </div>
          <div>
            <p className="font-serif text-2xl text-gold-deep">{stats.skipped}</p>
            <p className="text-xs text-ink-secondary">Skipped</p>
          </div>
          <div>
            <p className="font-serif text-2xl text-ink">{stats.unanswered}</p>
            <p className="text-xs text-ink-secondary">Unanswered</p>
          </div>
        </div>
      </Modal>
    </PageTransition>
  );
};
