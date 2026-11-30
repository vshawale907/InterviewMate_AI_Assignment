import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronDown, Lightbulb, MessageSquare, Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge, Button, Card } from '../ui';

const getScoreBadgeVariant = (score, skipped) => {
  if (skipped) return 'warning';
  if (score >= 7.5) return 'success';
  if (score >= 5) return 'brand';
  return 'danger';
};

export const QuestionEvaluationAccordion = ({ items = [] }) => {
  const [openIds, setOpenIds] = useState(() =>
    items.length > 0 ? new Set([items[0].question.id]) : new Set()
  );

  const toggleItem = (qId) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const allExpanded = items.length > 0 && openIds.size === items.length;

  const handleToggleAll = () => {
    if (allExpanded) {
      setOpenIds(new Set());
    } else {
      setOpenIds(new Set(items.map((item) => item.question.id)));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-white">
          Question-by-Question Breakdown ({items.length})
        </h3>
        <Button variant="ghost" size="sm" onClick={handleToggleAll}>
          {allExpanded ? 'Collapse All' : 'Expand All'}
        </Button>
      </div>

      <div className="space-y-3">
        {items.map(({ question, answer, evaluation }) => {
          const isOpen = openIds.has(question.id);
          const isSkipped = Boolean(answer?.skipped) || !answer?.answerText?.trim();
          const score = evaluation?.score ?? 0;

          return (
            <Card key={question.id} padding="p-0" className="overflow-hidden">
              <button
                type="button"
                onClick={() => toggleItem(question.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-850/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-brand-400">
                      Q{String(question.order).padStart(2, '0')}
                    </span>
                    <Badge variant="default">{question.topic}</Badge>
                    <Badge variant={getScoreBadgeVariant(score, isSkipped)}>
                      {isSkipped ? 'Skipped (0 / 10)' : `${score} / 10`}
                    </Badge>
                  </div>
                  <p className="truncate text-sm font-medium text-slate-100">{question.text}</p>
                </div>

                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200',
                    isOpen && 'rotate-180'
                  )}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="overflow-hidden border-t border-slate-800/80"
                  >
                    <div className="space-y-5 px-5 py-5">
                      {/* Full Question */}
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Question
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
                          {question.text}
                        </p>
                      </div>

                      {/* Candidate Answer */}
                      <div className="rounded-xl border border-slate-800 bg-surface-950/70 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                            <MessageSquare className="h-3.5 w-3.5 text-brand-400" />
                            Your Answer
                          </span>
                          {answer?.timeTaken ? (
                            <span className="font-mono text-[11px] text-slate-500">
                              {answer.timeTaken}s spent
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                          {isSkipped
                            ? 'Question was skipped — no answer submitted.'
                            : answer.answerText}
                        </p>
                      </div>

                      {/* Evaluation Criteria & Feedback */}
                      {evaluation ? (
                        <>
                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                            {[
                              ['Technical', evaluation.criteriaBreakdown?.technicalCorrectness],
                              ['Relevance', evaluation.criteriaBreakdown?.relevance],
                              ['Conceptual', evaluation.criteriaBreakdown?.conceptualUnderstanding],
                              ['Communication', evaluation.criteriaBreakdown?.communication],
                            ].map(([label, val]) => (
                              <div
                                key={label}
                                className="rounded-xl border border-slate-800 bg-surface-900/70 px-3 py-2 text-center"
                              >
                                <p className="text-[11px] text-slate-400">{label}</p>
                                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                                  {val ?? 0} / 10
                                </p>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                              AI Feedback
                            </p>
                            <p className="text-sm leading-relaxed text-slate-300">
                              {evaluation.feedback}
                            </p>
                          </div>

                          {(evaluation.strengths?.length > 0 ||
                            evaluation.improvements?.length > 0) ? (
                            <div className="grid gap-4 sm:grid-cols-2">
                              {evaluation.strengths?.length > 0 ? (
                                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5">
                                  <p className="text-xs font-semibold text-emerald-300">
                                    What Worked Well
                                  </p>
                                  <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                                    {evaluation.strengths.map((point, idx) => (
                                      <li key={idx} className="flex items-start gap-2">
                                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                        <span>{point}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}

                              {evaluation.improvements?.length > 0 ? (
                                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5">
                                  <p className="text-xs font-semibold text-amber-300">
                                    How to Improve
                                  </p>
                                  <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                                    {evaluation.improvements.map((point, idx) => (
                                      <li key={idx} className="flex items-start gap-2">
                                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                                        <span>{point}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}
                            </div>
                          ) : null}

                          <div className="rounded-xl border border-brand-500/25 bg-brand-500/10 p-4">
                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-300">
                              <Sparkles className="h-3.5 w-3.5" />
                              Ideal Answer Guide
                            </p>
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                              {evaluation.idealAnswer}
                            </p>
                          </div>
                        </>
                      ) : null}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
