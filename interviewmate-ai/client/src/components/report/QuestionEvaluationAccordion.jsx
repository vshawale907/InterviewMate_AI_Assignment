import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, CheckCircle2, ChevronDown, Lightbulb, MessageSquare } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge, Button, Card } from '../ui';

const getScoreBadgeVariant = (score, skipped) => {
  if (skipped) return 'warning';
  if (score >= 7.5) return 'success';
  if (score >= 5) return 'default';
  return 'brand';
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
        <h3 className="font-serif text-2xl text-ink">
          Question-by-Question Review ({items.length})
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
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-cream/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-terracotta">
                      Q{String(question.order).padStart(2, '0')}
                    </span>
                    <Badge variant="default">{question.topic}</Badge>
                    <Badge variant={getScoreBadgeVariant(score, isSkipped)}>
                      {isSkipped ? 'Skipped (0 / 10)' : `${score} / 10`}
                    </Badge>
                  </div>
                  <p className="truncate text-sm font-medium text-ink">{question.text}</p>
                </div>

                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200',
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
                    className="overflow-hidden border-t border-sand"
                  >
                    <div className="space-y-5 px-5 py-5">
                      {/* Full Question */}
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                          Question
                        </p>
                        <p className="mt-1.5 text-[15px] leading-relaxed text-ink">
                          {question.text}
                        </p>
                      </div>

                      {/* Candidate Answer */}
                      <div className="rounded-[12px] border border-sand bg-cream/70 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                            <MessageSquare className="h-3.5 w-3.5 text-terracotta" />
                            Your Response
                          </span>
                          {answer?.timeTaken ? (
                            <span className="font-mono text-[11px] text-ink-muted">
                              {answer.timeTaken}s spent
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary">
                          {isSkipped
                            ? 'This question was skipped — review the suggested guide below to practice it next time.'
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
                                className="rounded-[10px] border border-sand bg-oat/45 px-3 py-2.5 text-center"
                              >
                                <p className="text-[11px] text-ink-secondary">{label}</p>
                                <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                                  {val ?? 0} / 10
                                </p>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                              Coaching Notes
                            </p>
                            <p className="text-sm leading-relaxed text-ink-secondary">
                              {evaluation.feedback}
                            </p>
                          </div>

                          {evaluation.strengths?.length > 0 ||
                          evaluation.improvements?.length > 0 ? (
                            <div className="grid gap-4 sm:grid-cols-2">
                              {evaluation.strengths?.length > 0 ? (
                                <div className="rounded-[12px] border border-sage/30 bg-sage-soft/60 p-3.5">
                                  <p className="text-xs font-semibold text-sage-deep">
                                    What Worked Well
                                  </p>
                                  <ul className="mt-2 space-y-1.5 text-xs text-ink">
                                    {evaluation.strengths.map((point, idx) => (
                                      <li key={idx} className="flex items-start gap-2">
                                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage-deep" />
                                        <span>{point}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}

                              {evaluation.improvements?.length > 0 ? (
                                <div className="rounded-[12px] border border-terracotta/25 bg-terracotta-soft/45 p-3.5">
                                  <p className="text-xs font-semibold text-terracotta-hover">
                                    How to Make It Stronger
                                  </p>
                                  <ul className="mt-2 space-y-1.5 text-xs text-ink">
                                    {evaluation.improvements.map((point, idx) => (
                                      <li key={idx} className="flex items-start gap-2">
                                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
                                        <span>{point}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}
                            </div>
                          ) : null}

                          <div className="rounded-[12px] border border-sand-strong bg-oat/55 p-4">
                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-terracotta-hover">
                              <BookOpen className="h-3.5 w-3.5" />
                              Suggested Stronger Answer
                            </p>
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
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
