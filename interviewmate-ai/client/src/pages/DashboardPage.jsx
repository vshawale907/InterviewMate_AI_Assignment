import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  PlusCircle,
  RefreshCw,
  Sparkles,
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

const CHART_COLORS = ['#6366F1', '#818CF8', '#38BDF8', '#34D399', '#FBBF24'];

const scoreBadgeVariant = (score) => {
  if (score === null || score === undefined) return 'default';
  if (score >= 75) return 'success';
  if (score >= 50) return 'warning';
  return 'danger';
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

const ChartTooltip = ({ active, payload, label, suffix = '' }) => {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-slate-700/80 bg-surface-900 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-slate-100">{item?.jobRole || label}</p>
      {item?.category && item?.jobRole ? (
        <p className="text-slate-400">{item.category}</p>
      ) : null}
      {payload.map((entry) => (
        <p key={entry.name} className="mt-1 font-medium text-brand-300">
          {entry.name}: {entry.value}
          {suffix}
        </p>
      ))}
    </div>
  );
};

const StatCard = ({ label, value, sub, icon: Icon, loading }) => (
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
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value ?? '—'}</p>
          {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
        </div>
        {Icon ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-500/25 bg-brand-500/10 text-brand-400">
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
  const isFirstTimeUser = !loading && !error && (stats?.totalInterviews ?? 0) === 0;

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Welcome Banner & Primary CTA */}
        <Card className="border-brand-500/25 bg-gradient-to-br from-surface-900 via-surface-900 to-brand-950/30 p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <Badge variant="brand" dot>
                Interview Readiness Hub
              </Badge>
              <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-white">
                Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Track your scores, review AI feedback, and sharpen weak areas with targeted mock
                interviews.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/analytics">
                <Button variant="outline" leftIcon={<BarChart3 className="h-4 w-4" />}>
                  Full Analytics
                </Button>
              </Link>
              <Button
                onClick={() => navigate('/interview/new')}
                leftIcon={<PlusCircle className="h-4 w-4" />}
              >
                Start New Interview
              </Button>
            </div>
          </div>
        </Card>

        {/* Global Error Banner */}
        {error ? (
          <Card className="border-rose-500/40 bg-rose-500/10 p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5 text-sm text-rose-200">
                <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />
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
            label="Completed Interviews"
            value={stats?.completedInterviews ?? 0}
            sub={`${stats?.totalInterviews ?? 0} total sessions started`}
            icon={CheckCircle2}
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
            loading={loading}
          />
          <StatCard
            label="Best Score"
            value={
              stats?.bestScore !== null && stats?.bestScore !== undefined
                ? `${stats.bestScore}%`
                : '—'
            }
            sub="Personal best"
            icon={Award}
            loading={loading}
          />
          <StatCard
            label="AI Evaluated"
            value={stats?.evaluatedInterviews ?? 0}
            sub="Detailed reports generated"
            icon={Sparkles}
            loading={loading}
          />
        </div>

        {/* First-time empty state */}
        {isFirstTimeUser ? (
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="Start your first AI mock interview"
            description="Complete a mock interview to unlock your score trend, category breakdown charts, and personalized AI evaluation reports."
            action={
              <Button
                onClick={() => navigate('/interview/new')}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Start New Interview
              </Button>
            }
          />
        ) : (
          <>
            {/* Charts Grid */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Score Trend Line Chart */}
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-white">Score Trend</h3>
                    <p className="text-xs text-slate-400">
                      Progression across your recent evaluated sessions
                    </p>
                  </div>
                  <TrendingUp className="h-4 w-4 text-brand-400" />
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
                    title="No evaluated interviews yet"
                    description="Finish and evaluate an interview to see your score trend."
                    className="py-8"
                  />
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                        <XAxis dataKey="attempt" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                        <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                        <Tooltip content={<ChartTooltip suffix="/100" />} />
                        <Line
                          type="monotone"
                          dataKey="score"
                          name="Score"
                          stroke="#6366F1"
                          strokeWidth={2.5}
                          dot={{ fill: '#818CF8', r: 4, strokeWidth: 0 }}
                          activeDot={{ r: 6, fill: '#A5B4FC' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>

              {/* Skill / Category-Wise Bar Chart */}
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-white">Skill / Category Scores</h3>
                    <p className="text-xs text-slate-400">
                      Average performance per interview category
                    </p>
                  </div>
                  <BarChart3 className="h-4 w-4 text-brand-400" />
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
                    description="Scores by category will appear once your interviews are evaluated."
                    className="py-8"
                  />
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryData} barSize={32} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                        <XAxis dataKey="category" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                        <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                        <Tooltip content={<ChartTooltip suffix="/100" />} />
                        <Bar dataKey="avgScore" name="Avg Score" radius={[6, 6, 0, 0]}>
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

            {/* Recent 5 Interviews */}
            <Card>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">Recent Interviews</h3>
                  <p className="text-xs text-slate-400">Your latest 5 mock interview sessions</p>
                </div>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-400 hover:text-brand-300"
                >
                  View full history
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
                  description="Your completed and active interviews will show up here."
                  className="py-8"
                />
              ) : (
                <div className="divide-y divide-slate-800/80">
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
                          <p className="truncate text-sm font-semibold text-slate-100">
                            {item.jobRole}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <Badge variant="brand">{item.category}</Badge>
                            <Badge variant={difficultyBadgeVariant(item.difficulty)}>
                              {item.difficulty}
                            </Badge>
                            <span className="text-xs text-slate-500">
                              {item.totalQuestions} questions •{' '}
                              {new Date(item.updatedAt || item.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {item.overallScore !== null && item.overallScore !== undefined ? (
                            <Badge variant={scoreBadgeVariant(item.overallScore)}>
                              Score: {item.overallScore}/100
                            </Badge>
                          ) : (
                            <Badge variant="default">{statusLabel(item.status)}</Badge>
                          )}

                          <Link to={targetPath}>
                            <Button size="sm" variant="outline">
                              {isFinished ? 'View Report' : 'Resume'}
                            </Button>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </PageTransition>
  );
};
