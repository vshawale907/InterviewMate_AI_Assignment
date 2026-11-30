import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Binary,
  Boxes,
  Briefcase,
  Clock,
  Code2,
  Database,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { interviewApi } from '../api/interview.api';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card, Input, Spinner } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../utils/cn';
import { parseApiError } from '../utils/errorParser';

const PRESET_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Engineer',
  'Data Analyst',
  'DevOps Engineer',
  'Android Developer',
  'Cloud Architect',
  'QA Automation Engineer',
];

const CATEGORIES = [
  {
    id: 'Technical',
    title: 'Technical',
    description: 'Architecture, debugging, APIs, scalability & system trade-offs.',
    icon: Code2,
  },
  {
    id: 'DSA',
    title: 'DSA',
    description: 'Algorithms, data structures, complexity & edge-case analysis.',
    icon: Binary,
  },
  {
    id: 'DBMS',
    title: 'DBMS',
    description: 'SQL/NoSQL modeling, indexing, ACID transactions & query tuning.',
    icon: Database,
  },
  {
    id: 'OOPS',
    title: 'OOPS',
    description: 'SOLID principles, polymorphism, patterns & object modeling.',
    icon: Boxes,
  },
  {
    id: 'HR',
    title: 'HR',
    description: 'Behavioral STAR scenarios, teamwork, ownership & leadership.',
    icon: Users,
  },
];

const DIFFICULTIES = [
  {
    id: 'Easy',
    label: 'Easy',
    hint: 'Foundations',
    activeClass: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
  },
  {
    id: 'Medium',
    label: 'Medium',
    hint: 'Applied depth',
    activeClass: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
  },
  {
    id: 'Hard',
    label: 'Hard',
    hint: 'Senior rigor',
    activeClass: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
  },
];

const TIME_OPTIONS = [60, 90, 120, 180, 300];
const QUESTION_PRESETS = [3, 5, 10, 15, 20];

export const NewInterviewPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const preset = location.state?.preset || null;

  const [selectedPresetRole, setSelectedPresetRole] = useState('Full Stack Engineer');
  const [useCustomRole, setUseCustomRole] = useState(false);
  const [customRole, setCustomRole] = useState('');
  const [category, setCategory] = useState(preset?.category || 'Technical');
  const [difficulty, setDifficulty] = useState(preset?.difficulty || 'Medium');
  const [totalQuestions, setTotalQuestions] = useState(preset?.totalQuestions || 5);
  const [timePerQuestion, setTimePerQuestion] = useState(preset?.timePerQuestion || 120);

  const [roleError, setRoleError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    const preferredRole = preset?.jobRole || user?.targetRole;
    if (preferredRole) {
      const matched = PRESET_ROLES.find(
        (role) => role.toLowerCase() === preferredRole.trim().toLowerCase()
      );
      if (matched) {
        setSelectedPresetRole(matched);
        setUseCustomRole(false);
      } else {
        setUseCustomRole(true);
        setCustomRole(preferredRole.trim());
      }
    }
  }, [preset?.jobRole, user?.targetRole]);

  const activeJobRole = useCustomRole ? customRole.trim() : selectedPresetRole;
  const estimatedMinutes = Math.max(1, Math.round((totalQuestions * timePerQuestion) / 60));

  const handleSelectPresetRole = (role) => {
    setUseCustomRole(false);
    setSelectedPresetRole(role);
    setRoleError('');
    setServerError('');
  };

  const handleStartInterview = async () => {
    if (!activeJobRole || activeJobRole.length < 2) {
      setRoleError('Please select a role or enter a custom job role (min 2 characters).');
      return;
    }

    setRoleError('');
    setServerError('');
    setGenerating(true);

    try {
      const res = await interviewApi.createInterview({
        jobRole: activeJobRole,
        category,
        difficulty,
        totalQuestions,
        timePerQuestion,
      });

      const createdId = res?.data?.interview?.id;
      toast.success(`Generated ${totalQuestions} ${category} questions!`);
      if (createdId) {
        navigate(`/interview/${createdId}`);
      }
    } catch (error) {
      const { message, fieldErrors } = parseApiError(
        error,
        'Failed to generate interview questions. Please retry.'
      );
      setServerError(message);
      if (fieldErrors.jobRole) {
        setRoleError(fieldErrors.jobRole);
      }
      toast.error(message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <Badge variant="brand" dot>
              AI Question Generator
            </Badge>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Configure Mock Interview
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Choose your target role, focus category, difficulty, and question count. Gemini AI
              will craft a unique question set for your session.
            </p>
          </div>
        </div>

        {/* Error Banner with Retry */}
        {serverError ? (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <p className="font-medium text-rose-200">Could not generate interview questions</p>
                <p className="mt-0.5 text-rose-300/90">{serverError}</p>
              </div>
            </div>

            <Button
              variant="danger"
              size="sm"
              onClick={handleStartInterview}
              loading={generating}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Retry
            </Button>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Configuration Column */}
          <div className="space-y-6 lg:col-span-2">
            {/* 1. Job Role Selector */}
            <Card>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Briefcase className="h-4 w-4 text-brand-400" />
                  <h3 className="text-base font-semibold text-white">1. Target Job Role</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomRole((prev) => !prev);
                    setRoleError('');
                  }}
                  className="text-xs font-medium text-brand-400 hover:text-brand-300"
                >
                  {useCustomRole ? 'Choose preset role' : 'Enter custom role'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {PRESET_ROLES.map((role) => {
                  const isActive = !useCustomRole && selectedPresetRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      disabled={generating}
                      onClick={() => handleSelectPresetRole(role)}
                      className={cn(
                        'rounded-xl border px-3.5 py-2 text-xs font-medium transition-all duration-150',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
                        isActive
                          ? 'border-brand-500/60 bg-brand-600/20 text-brand-200 shadow-sm'
                          : 'border-slate-800 bg-surface-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
                      )}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>

              {useCustomRole ? (
                <div className="mt-4">
                  <Input
                    label="Custom job role"
                    placeholder="e.g. Machine Learning Engineer, Staff SRE"
                    value={customRole}
                    disabled={generating}
                    onChange={(e) => {
                      setCustomRole(e.target.value);
                      if (roleError) setRoleError('');
                    }}
                    error={roleError}
                  />
                </div>
              ) : roleError ? (
                <p className="mt-3 text-xs text-rose-400">{roleError}</p>
              ) : null}
            </Card>

            {/* 2. Category Cards */}
            <Card>
              <div className="mb-4 flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-brand-400" />
                <h3 className="text-base font-semibold text-white">2. Interview Category</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {CATEGORIES.map((item) => {
                  const Icon = item.icon;
                  const isSelected = category === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      disabled={generating}
                      whileTap={generating ? undefined : { scale: 0.98 }}
                      onClick={() => setCategory(item.id)}
                      className={cn(
                        'flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-150',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
                        isSelected
                          ? 'border-brand-500/60 bg-brand-600/15 shadow-glow'
                          : 'border-slate-800 bg-surface-950/50 hover:border-slate-700 hover:bg-surface-850/70'
                      )}
                    >
                      <div
                        className={cn(
                          'mb-3 flex h-9 w-9 items-center justify-center rounded-xl border',
                          isSelected
                            ? 'border-brand-500/40 bg-brand-500/20 text-brand-300'
                            : 'border-slate-800 bg-surface-900 text-slate-400'
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-sm font-semibold text-white">{item.title}</span>
                      <span className="mt-1 text-xs leading-relaxed text-slate-400">
                        {item.description}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </Card>

            {/* 3. Difficulty & Question Count */}
            <Card>
              <div className="mb-5 flex items-center gap-2.5">
                <SlidersHorizontal className="h-4 w-4 text-brand-400" />
                <h3 className="text-base font-semibold text-white">
                  3. Difficulty, Volume & Pacing
                </h3>
              </div>

              <div className="space-y-6">
                {/* Difficulty Toggle */}
                <div>
                  <label className="mb-2.5 block text-sm font-medium text-slate-300">
                    Difficulty Level
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {DIFFICULTIES.map((level) => {
                      const isSelected = difficulty === level.id;
                      return (
                        <button
                          key={level.id}
                          type="button"
                          disabled={generating}
                          onClick={() => setDifficulty(level.id)}
                          className={cn(
                            'rounded-xl border px-3 py-2.5 text-center transition-all duration-150',
                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
                            isSelected
                              ? level.activeClass
                              : 'border-slate-800 bg-surface-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                          )}
                        >
                          <div className="text-sm font-semibold">{level.label}</div>
                          <div className="text-[11px] opacity-80">{level.hint}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Question Count Slider */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="question-count-slider"
                      className="text-sm font-medium text-slate-300"
                    >
                      Number of Questions
                    </label>
                    <Badge variant="brand">{totalQuestions} questions</Badge>
                  </div>

                  <input
                    id="question-count-slider"
                    type="range"
                    min={3}
                    max={20}
                    step={1}
                    disabled={generating}
                    value={totalQuestions}
                    onChange={(e) => setTotalQuestions(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-surface-800 accent-brand-500"
                  />

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="flex flex-wrap gap-1.5">
                      {QUESTION_PRESETS.map((count) => (
                        <button
                          key={count}
                          type="button"
                          disabled={generating}
                          onClick={() => setTotalQuestions(count)}
                          className={cn(
                            'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                            totalQuestions === count
                              ? 'border-brand-500/50 bg-brand-600/20 text-brand-200'
                              : 'border-slate-800 bg-surface-950 text-slate-400 hover:text-slate-200'
                          )}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                    <span className="text-xs text-slate-500">Range: 3 – 20</span>
                  </div>
                </div>

                {/* Time Per Question */}
                <div>
                  <label className="mb-2.5 flex items-center gap-1.5 text-sm font-medium text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    Time Per Question
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {TIME_OPTIONS.map((seconds) => (
                      <button
                        key={seconds}
                        type="button"
                        disabled={generating}
                        onClick={() => setTimePerQuestion(seconds)}
                        className={cn(
                          'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors',
                          timePerQuestion === seconds
                            ? 'border-brand-500/50 bg-brand-600/20 text-brand-200'
                            : 'border-slate-800 bg-surface-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        )}
                      >
                        {seconds >= 60 ? `${seconds / 60} min` : `${seconds}s`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Summary Panel */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24 border-brand-500/25">
              <h3 className="text-base font-semibold text-white">Session Summary</h3>
              <p className="mt-1 text-xs text-slate-400">
                Review your configuration before generating AI questions.
              </p>

              <dl className="mt-5 space-y-3.5 border-y border-slate-800/80 py-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Role</dt>
                  <dd className="max-w-[180px] truncate font-medium text-white">
                    {activeJobRole || 'Not selected'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Category</dt>
                  <dd>
                    <Badge variant="brand">{category}</Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Difficulty</dt>
                  <dd>
                    <Badge
                      variant={
                        difficulty === 'Easy'
                          ? 'success'
                          : difficulty === 'Hard'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {difficulty}
                    </Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Questions</dt>
                  <dd className="font-medium text-white">{totalQuestions}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Time / Question</dt>
                  <dd className="font-medium text-white">{timePerQuestion}s</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">Est. Duration</dt>
                  <dd className="font-medium text-brand-300">~{estimatedMinutes} min</dd>
                </div>
              </dl>

              {generating ? (
                <div className="mt-5 rounded-xl border border-brand-500/30 bg-brand-500/10 p-4 text-center">
                  <Spinner size="md" />
                  <p className="mt-2.5 text-sm font-medium text-brand-200">
                    Generating {totalQuestions} {category} questions...
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Tailoring prompts for {activeJobRole} ({difficulty})
                  </p>
                </div>
              ) : null}

              <Button
                fullWidth
                size="lg"
                loading={generating}
                onClick={handleStartInterview}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="mt-5"
              >
                {generating ? 'Generating Questions...' : 'Start Interview'}
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
