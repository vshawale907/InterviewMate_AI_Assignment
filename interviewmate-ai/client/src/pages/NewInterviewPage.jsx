import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Binary,
  Boxes,
  Briefcase,
  Check,
  Clock,
  Code2,
  Database,
  Layers,
  RefreshCw,
  SlidersHorizontal,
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
    activeClass: 'border-[#788269] bg-[#DCE2D6] text-[#57604B] shadow-card',
  },
  {
    id: 'Medium',
    label: 'Medium',
    hint: 'Applied depth',
    activeClass: 'border-[#C39443] bg-[#F7EED6] text-[#8B6B22] shadow-card',
  },
  {
    id: 'Hard',
    label: 'Hard',
    hint: 'Senior rigor',
    activeClass: 'border-[#C66C48] bg-[#F2DFD4] text-[#B65D3C] shadow-card',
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
      toast.success(`Prepared ${totalQuestions} ${category} questions`);
      if (createdId) {
        navigate(`/interview/${createdId}`);
      }
    } catch (error) {
      const { message, fieldErrors } = parseApiError(
        error,
        'Could not prepare your interview questions. Please retry.'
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
              Session Setup
            </Badge>
            <h2 className="mt-2 font-serif text-3xl tracking-tight text-ink">
              Prepare your mock interview
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Choose your target role, focus category, difficulty, and pacing. Morrow will craft a
              fresh set of questions tailored to your session.
            </p>
          </div>
        </div>

        {/* Error Banner with Retry */}
        {serverError ? (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-[14px] border border-status-error/35 bg-[#F9E3E0] p-4 text-sm text-[#9E4237] sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-medium">Unable to prepare questions right now</p>
                <p className="mt-0.5 opacity-90">{serverError}</p>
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
                  <Briefcase className="h-4 w-4 text-terracotta" />
                  <h3 className="text-base font-semibold text-ink">1. Target Job Role</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomRole((prev) => !prev);
                    setRoleError('');
                  }}
                  className="text-xs font-medium text-terracotta hover:text-terracotta-hover"
                >
                  {useCustomRole ? 'Choose preset role' : 'Enter custom role'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {PRESET_ROLES.map((role) => {
                  const isActive = !useCustomRole && selectedPresetRole === role;
                  return (
                    <motion.button
                      key={role}
                      type="button"
                      disabled={generating}
                      whileHover={generating ? undefined : { y: -2 }}
                      whileTap={generating ? undefined : { scale: 0.98 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                      onClick={() => handleSelectPresetRole(role)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-[10px] border px-3.5 py-2 text-xs font-medium transition-all duration-150',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C66C48]',
                        isActive
                          ? 'border-[#C66C48] bg-[#F2DFD4] text-[#282722] shadow-card'
                          : 'border-[#E5DED3] bg-[#F5F0E7]/75 text-[#77736B] hover:border-[#D4C9BA] hover:bg-[#FFFCF7] hover:text-[#282722] hover:shadow-card'
                      )}
                    >
                      {isActive ? <Check className="h-3.5 w-3.5 shrink-0 text-[#C66C48]" /> : null}
                      <span>{role}</span>
                    </motion.button>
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
                <p className="mt-3 text-xs text-status-error">{roleError}</p>
              ) : null}
            </Card>

            {/* 2. Category Cards */}
            <Card>
              <div className="mb-4 flex items-center gap-2.5">
                <Layers className="h-4 w-4 text-terracotta" />
                <h3 className="text-base font-semibold text-ink">2. Interview Type & Topic</h3>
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
                      whileHover={generating ? undefined : { y: -3 }}
                      whileTap={generating ? undefined : { scale: 0.98 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      onClick={() => setCategory(item.id)}
                      className={cn(
                        'relative flex flex-col items-start rounded-[14px] border p-4 text-left transition-all duration-150',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C66C48]',
                        isSelected
                          ? 'border-[#C66C48] bg-[#F2DFD4]/55 shadow-lift'
                          : 'border-[#E5DED3] bg-[#F5F0E7]/65 hover:border-[#D4C9BA] hover:bg-[#FFFCF7] hover:shadow-card'
                      )}
                    >
                      <div className="mb-3 flex w-full items-center justify-between">
                        <div
                          className={cn(
                            'flex h-9 w-9 items-center justify-center rounded-[10px] border transition-colors',
                            isSelected
                              ? 'border-[#C66C48] bg-[#C66C48] text-white'
                              : 'border-[#E5DED3] bg-[#FFFCF7] text-[#77736B]'
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>

                        {isSelected ? (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#C66C48] text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        ) : null}
                      </div>
                      <span className="text-sm font-semibold text-[#282722]">{item.title}</span>
                      <span className="mt-1 text-xs leading-relaxed text-[#77736B]">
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
                <SlidersHorizontal className="h-4 w-4 text-terracotta" />
                <h3 className="text-base font-semibold text-ink">
                  3. Difficulty, Volume & Pacing
                </h3>
              </div>

              <div className="space-y-6">
                {/* Difficulty Toggle */}
                <div>
                  <label className="mb-2.5 block text-[13px] font-medium text-ink">
                    Difficulty Level
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {DIFFICULTIES.map((level) => {
                      const isSelected = difficulty === level.id;
                      return (
                        <motion.button
                          key={level.id}
                          type="button"
                          disabled={generating}
                          whileHover={generating ? undefined : { y: -2 }}
                          whileTap={generating ? undefined : { scale: 0.98 }}
                          transition={{ duration: 0.15, ease: 'easeOut' }}
                          onClick={() => setDifficulty(level.id)}
                          className={cn(
                            'rounded-[11px] border px-3 py-2.5 text-center transition-all duration-150',
                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C66C48]',
                            isSelected
                              ? level.activeClass
                              : 'border-[#E5DED3] bg-[#F5F0E7]/70 text-[#77736B] hover:border-[#D4C9BA] hover:bg-[#FFFCF7] hover:text-[#282722]'
                          )}
                        >
                          <div className="text-sm font-semibold">{level.label}</div>
                          <div className="text-[11px] opacity-85">{level.hint}</div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Question Count Slider */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="question-count-slider"
                      className="text-[13px] font-medium text-ink"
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
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-oat accent-terracotta"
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
                            'rounded-[8px] border px-2.5 py-1 text-xs font-medium transition-all duration-150 hover:-translate-y-px',
                            totalQuestions === count
                              ? 'border-[#C66C48] bg-[#F2DFD4] text-[#282722] shadow-sm'
                              : 'border-[#E5DED3] bg-[#F5F0E7] text-[#77736B] hover:border-[#D4C9BA] hover:text-[#282722]'
                          )}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                    <span className="text-xs text-ink-muted">Range: 3 – 20</span>
                  </div>
                </div>

                {/* Time Per Question */}
                <div>
                  <label className="mb-2.5 flex items-center gap-1.5 text-[13px] font-medium text-ink">
                    <Clock className="h-3.5 w-3.5 text-ink-secondary" />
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
                          'rounded-[10px] border px-3 py-1.5 text-xs font-medium transition-all duration-150 hover:-translate-y-px',
                          timePerQuestion === seconds
                            ? 'border-[#C66C48] bg-[#F2DFD4] text-[#282722] shadow-sm'
                            : 'border-[#E5DED3] bg-[#F5F0E7]/75 text-[#77736B] hover:border-[#D4C9BA] hover:bg-[#FFFCF7] hover:text-[#282722]'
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
            <Card className="sticky top-24 border-sand-strong">
              <h3 className="font-serif text-2xl text-ink">Session Summary</h3>
              <p className="mt-1 text-xs text-ink-secondary">
                Review your interview plan before stepping in.
              </p>

              <dl className="mt-5 space-y-3.5 border-y border-sand py-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-secondary">Role</dt>
                  <dd className="max-w-[180px] truncate font-medium text-ink">
                    {activeJobRole || 'Not selected'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-secondary">Category</dt>
                  <dd>
                    <Badge variant="brand">{category}</Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-secondary">Difficulty</dt>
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
                  <dt className="text-ink-secondary">Questions</dt>
                  <dd className="font-medium text-ink">{totalQuestions}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-secondary">Time / Question</dt>
                  <dd className="font-medium text-ink">{timePerQuestion}s</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-secondary">Est. Duration</dt>
                  <dd className="font-medium text-terracotta">~{estimatedMinutes} min</dd>
                </div>
              </dl>

              {generating ? (
                <div className="mt-5 rounded-[12px] border border-terracotta/25 bg-terracotta-soft/50 p-4 text-center">
                  <Spinner size="md" />
                  <p className="mt-2.5 text-sm font-medium text-ink">
                    Preparing {totalQuestions} {category} questions...
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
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
                {generating ? 'Preparing Interview...' : 'Start Interview'}
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
