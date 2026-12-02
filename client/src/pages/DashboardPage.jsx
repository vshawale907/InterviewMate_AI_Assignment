import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Compass,
  PlusCircle,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardApi } from '../api/dashboard.api';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { parseApiError } from '../utils/errorParser';

const CHART_COLORS = ['#C66C48', '#788269', '#E6C982', '#D9B9AA', '#77736B'];

const scoreBadgeVariant = (score) => {
  if (score === null || score === undefined) return 'default';
  if (score >= 75) return 'success';
  if (score >= 50) return 'warning';
  return 'brand';
};

const difficultyBadgeVariant = (difficulty) => {
  if (difficulty === 'Easy') return 'success';
  if (difficulty === 'Hard') return 'danger';
  return 'warning';
};

const statusLabel = (status) => {
  if (status === 'evaluated') return 'Evaluated';
  if (status === 'completed') return 'Completed';
  if (status === 'in_progress') return 'In Progress';
  return 'Ready';
};

const computePracticeStreak = (recentInterviews = [], scoreTrend = []) => {
  const dayKeys = new Set();
  for (const item of recentInterviews) {
    const dt = item.completedAt || item.updatedAt || item.createdAt;
    if (dt) dayKeys.add(new Date(dt).toISOString().slice(0, 10));
  }
  for (const item of scoreTrend) {
    if (item.date) dayKeys.add(new Date(item.date).toISOString().slice(0, 10));
  }
  if (dayKeys.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  const todayKey = cursor.toISOString().slice(0, 10);
  if (!dayKeys.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dayKeys.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

const ChartTooltip = ({ active, payload, label, suffix = '' }) => {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  return (
    <div
      className="rounded-[10px] border border-[#E5DED3] bg-[#FFFCF7] px-3 py-2 text-xs shadow-card"
      style={{ backgroundColor: '#FFFCF7' }}
    >
      <p className="font-semibold text-[#282722]">{item?.jobRole || label}</p>
      {item?.category && item?.jobRole ? (
        <p className="text-[#77736B]">{item.category}</p>
      ) : null}
      {payload.map((entry) => (
        <p key={entry.name} className="mt-1 font-medium text-[#C66C48]">
          {entry.name}: {entry.value}
          {suffix}
        </p>
      ))}
    </div>
  );
};

const StatCard = ({ label, value, sub, icon: Icon, accent = 'terracotta', loading }) => (
  <Card className="p-5">
    {loading ? (
      <div className="space-y-2.5">
        <Skeleton variant="text" className="h-3 w-24" />
        <Skeleton variant="title" className="h-8 w-20" />
        <Skeleton variant="text" className="h-3 w-16" />
      </div>
    ) : (
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">{label}</p>
          <p className="mt-2 font-serif text-3xl tracking-tight text-ink">{value ?? '—'}</p>
          {sub ? <p className="mt-1 text-xs text-ink-secondary">{sub}</p> : null}
        </div>
        {Icon ? (
          <div
            className={
              accent === 'sage'
                ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-sage/25 bg-sage-soft text-sage-deep'
                : accent === 'gold'
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-gold/50 bg-gold-soft text-gold-deep'
                  : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-terracotta/25 bg-terracotta-soft text-terracotta-hover'
            }
          >
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    )}
  </Card>
);

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.getStats();
      setStats(res.data);
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to load dashboard statistics.');
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const trendData = (stats?.scoreTrend || []).map((item, idx) => ({
    label: new Date(item.date).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    }),
    attempt: `#${idx + 1}`,
    score: item.score,
    jobRole: item.jobRole,
    category: item.category,
  }));

  const categoryData = stats?.categoryPerformance || [];
  const practiceStreak = useMemo(
    () => computePracticeStreak(stats?.recentInterviews, stats?.scoreTrend),
    [stats?.recentInterviews, stats?.scoreTrend]
  );

  const recommendedFocus = useMemo(() => {
    if (!categoryData.length) return null;
    const sorted = [...categoryData].sort((a, b) => a.avgScore - b.avgScore);
    return sorted[0];
  }, [categoryData]);

  const isFirstTimeUser = !loading && !error && (stats?.totalInterviews ?? 0) === 0;
  const firstName = user?.name ? user.name.split(' ')[0] : '';

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Editorial Welcome Banner */}
        <Card className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <Badge variant="brand" dot>
                {firstName ? `${firstName}'s Coaching Studio` : 'Coaching Studio'}
              </Badge>
              <h2 className="mt-3 font-serif text-3xl tracking-tight text-ink sm:text-[36px]">
                Ready to get better?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                A little practice today can make a big difference tomorrow. Step into a calm mock
                interview or review your recent coaching notes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                to="/analytics"
                variant="secondary"
                leftIcon={<BarChart3 className="h-4 w-4" />}
              >
                View Analytics
              </Button>
              <Button
                onClick={() => navigate('/interview/new')}
                leftIcon={<PlusCircle className="h-4 w-4" />}
              >
                Start a mock interview
              </Button>
            </div>
          </div>
        </Card>

        {/* Global Error Banner */}
        {error ? (
          <Card className="border-status-error/35 bg-[#F9E3E0] p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5 text-sm text-[#9E4237]">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={fetchStats}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Retry
              </Button>
            </div>
          </Card>
        ) : null}

        {/* Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Completed Sessions"
            value={stats?.completedInterviews ?? 0}
            sub={`${stats?.totalInterviews ?? 0} total started`}
            icon={CheckCircle2}
            accent="sage"
            loading={loading}
          />
          <StatCard
            label="Average Score"
            value={
              stats?.averageScore !== null && stats?.averageScore !== undefined
                ? `${stats.averageScore}%`
                : '—'
            }
            sub="Across evaluated sessions"
            icon={TrendingUp}
            accent="terracotta"
            loading={loading}
          />
          <StatCard
            label="Best Score"
            value={
              stats?.bestScore !== null && stats?.bestScore !== undefined
                ? `${stats.bestScore}%`
                : '—'
            }
            sub="Personal benchmark"
            icon={Award}
            accent="gold"
            loading={loading}
          />
          <StatCard
            label="Practice Streak"
            value={`${practiceStreak}d`}
            sub={`${stats?.evaluatedInterviews ?? 0} reports reviewed`}
            icon={Calendar}
            accent="terracotta"
            loading={loading}
          />
        </div>

        {/* First-time empty state */}
        {isFirstTimeUser ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="Start your first mock session"
            description="Complete a practice round to unlock your score trend, category breakdown, and tailored coaching guidance."
            action={
              <Button
                onClick={() => navigate('/interview/new')}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Start a mock interview
              </Button>
            }
          />
        ) : (
          <>
            {/* Charts Grid */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Score Improvement Line Chart */}
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-ink">Skill Improvement</h3>
                    <p className="text-xs text-ink-secondary">
                      Score progression across your recent evaluated sessions
                    </p>
                  </div>
                  <TrendingUp className="h-4 w-4 text-terracotta" />
                </div>

                {loading ? (
                  <Skeleton variant="rect" className="h-56 w-full" />
                ) : error ? (
                  <EmptyState
                    title="Unable to load trend chart"
                    description={error}
                    className="py-8"
                    action={
                      <Button size="sm" variant="outline" onClick={fetchStats}>
                        Retry
                      </Button>
                    }
                  />
                ) : trendData.length === 0 ? (
                  <EmptyState
                    title="No evaluated sessions yet"
                    description="Finish and evaluate an interview to see your score trend."
                    className="py-8"
                  />
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={trendData}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5DED3" />
                        <XAxis dataKey="attempt" tick={{ fill: '#77736B', fontSize: 11 }} />
                        <YAxis domain={[0, 100]} tick={{ fill: '#77736B', fontSize: 11 }} />
                        <Tooltip content={<ChartTooltip suffix="/100" />} />
                        <Line
                          type="monotone"
                          dataKey="score"
                          name="Score"
                          stroke="#C66C48"
                          strokeWidth={2.5}
                          dot={{ fill: '#C66C48', r: 4, strokeWidth: 0 }}
                          activeDot={{ r: 6, fill: '#B65D3C' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>

              {/* Category Scores Bar Chart */}
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-ink">Category Averages</h3>
                    <p className="text-xs text-ink-secondary">
                      Your comfort level across practice categories
                    </p>
                  </div>
                  <BarChart3 className="h-4 w-4 text-sage" />
                </div>

                {loading ? (
                  <Skeleton variant="rect" className="h-56 w-full" />
                ) : error ? (
                  <EmptyState
                    title="Unable to load category chart"
                    description={error}
                    className="py-8"
                    action={
                      <Button size="sm" variant="outline" onClick={fetchStats}>
                        Retry
                      </Button>
                    }
                  />
                ) : categoryData.length === 0 ? (
                  <EmptyState
                    title="No category breakdown yet"
                    description="Category averages appear once your interviews are evaluated."
                    className="py-8"
                  />
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={categoryData}
                        barSize={32}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5DED3" vertical={false} />
                        <XAxis dataKey="category" tick={{ fill: '#77736B', fontSize: 11 }} />
                        <YAxis domain={[0, 100]} tick={{ fill: '#77736B', fontSize: 11 }} />
                        <Tooltip
                          content={<ChartTooltip suffix="/100" />}
                          cursor={{ fill: 'rgba(198, 108, 72, 0.08)' }}
                        />
                        <Bar
                          dataKey="avgScore"
                          name="Avg Score"
                          radius={[6, 6, 0, 0]}
                          background={{ fill: '#F5F0E7', radius: 6 }}
                        >
                          {categoryData.map((entry, idx) => (
                            <Cell
                              key={entry.category}
                              fill={CHART_COLORS[idx % CHART_COLORS.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>
            </div>

            {/* Recent Sessions + Recommended Next Practice */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-ink">Recent Sessions</h3>
                    <p className="text-xs text-ink-secondary">
                      Your latest 5 mock interview conversations
                    </p>
                  </div>
                  <Link
                    to="/history"
                    className="inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:text-terracotta-hover"
                  >
                    View all history
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {loading ? (
                  <div className="space-y-3">
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} variant="rect" className="h-14 w-full" />
                    ))}
                  </div>
                ) : !stats?.recentInterviews?.length ? (
                  <EmptyState
                    title="No recent interviews"
                    description="Your completed and active sessions will appear here."
                    className="py-8"
                  />
                ) : (
                  <div className="divide-y divide-sand">
                    {stats.recentInterviews.map((item) => {
                      const isFinished =
                        item.status === 'completed' || item.status === 'evaluated';
                      const targetPath = isFinished
                        ? `/interview/${item._id}/report`
                        : `/interview/${item._id}`;

                      return (
                        <div
                          key={item._id}
                          className="flex flex-col justify-between gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">
                              {item.jobRole}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <Badge variant="brand">{item.category}</Badge>
                              <Badge variant={difficultyBadgeVariant(item.difficulty)}>
                                {item.difficulty}
                              </Badge>
                              <span className="text-xs text-ink-muted">
                                {item.totalQuestions} questions •{' '}
                                {new Date(item.updatedAt || item.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            {item.overallScore !== null && item.overallScore !== undefined ? (
                              <Badge variant={scoreBadgeVariant(item.overallScore)}>
                                {item.overallScore}/100
                              </Badge>
                            ) : (
                              <Badge variant="default">{statusLabel(item.status)}</Badge>
                            )}

                            <Button to={targetPath} size="sm" variant="secondary">
                              {isFinished ? 'Review' : 'Resume'}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Recommended Next Practice */}
              <Card className="flex flex-col justify-between bg-oat/55">
                <div>
                  <Badge variant="success">Recommended Next</Badge>
                  <h3 className="mt-3 font-serif text-2xl text-ink">
                    {recommendedFocus
                      ? `Sharpen ${recommendedFocus.category}`
                      : 'Build steady momentum'}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {recommendedFocus
                      ? `Your current ${recommendedFocus.category} average is ${recommendedFocus.avgScore}%. A short 5-question round will help build clarity and confidence.`
                      : 'Keep your cadence consistent with a focused 5-question session tailored to your target role.'}
                  </p>
                </div>

                <div className="mt-6 space-y-2.5 border-t border-sand pt-4">
                  <Button
                    fullWidth
                    onClick={() =>
                      navigate('/interview/new', {
                        state: recommendedFocus
                          ? {
                              preset: {
                                category: recommendedFocus.category,
                                difficulty: recommendedFocus.avgScore < 55 ? 'Easy' : 'Medium',
                                totalQuestions: 5,
                                timePerQuestion: 120,
                              },
                            }
                          : undefined,
                      })
                    }
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    {recommendedFocus
                      ? `Practice ${recommendedFocus.category}`
                      : 'Configure session'}
                  </Button>
                  <Button to="/analytics" variant="ghost" fullWidth size="sm">
                    Explore weak topics
                  </Button>
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </PageTransition>
  );
};
