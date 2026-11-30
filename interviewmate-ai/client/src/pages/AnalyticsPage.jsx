import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  PieChart as PieChartIcon,
  PlusCircle,
  Radar as RadarIcon,
  RefreshCw,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi } from '../api/analytics.api';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { parseApiError } from '../utils/errorParser';

const TOPIC_COLORS = ['#6366F1', '#818CF8', '#38BDF8', '#34D399', '#FBBF24', '#F472B6'];

const DONUT_ITEMS = [
  { key: 'evaluated', name: 'Evaluated', color: '#34D399' },
  { key: 'completed', name: 'Completed (Pending Eval)', color: '#38BDF8' },
  { key: 'in_progress', name: 'In Progress', color: '#FBBF24' },
  { key: 'created', name: 'Created (Not Started)', color: '#64748B' },
];

const ChartErrorState = ({ title, message, onRetry }) => (
  <EmptyState
    icon={<AlertCircle className="h-5 w-5 text-rose-400" />}
    title={title}
    description={message}
    className="py-8"
    action={
      <Button size="sm" variant="outline" onClick={onRetry} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
        Retry
      </Button>
    }
  />
);

const ChartEmptyState = ({ title, description }) => (
  <EmptyState title={title} description={description} className="py-8" />
);

const DarkTooltip = ({ active, payload, label, suffix = '' }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-slate-700/80 bg-surface-900 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-slate-100">{row?.jobRole || row?.topic || row?.category || row?.name || label}</p>
      {row?.category && row?.jobRole ? <p className="text-slate-400">{row.category}</p> : null}
      {payload.map((entry) => (
        <p key={entry.name} className="mt-1 font-medium text-brand-300">
          {entry.name}: {entry.value}
          {suffix}
        </p>
      ))}
    </div>
  );
};

export const AnalyticsPage = () => {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsApi.getOverview();
      setData(res.data);
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to load performance analytics.');
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const scoreSeries = (data?.scoreOverTime || []).map((item, idx) => ({
    attempt: `#${idx + 1}`,
    date: new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    score: item.score,
    jobRole: item.jobRole,
    category: item.category,
  }));

  const topicSeries = (data?.topicPerformance || []).slice(0, 10);
  const categoryRadar = (data?.categoryPerformance || []).map((item) => ({
    category: item.category,
    avgScore: item.avgScore,
    count: item.count,
  }));

  const completionCounts = data?.completionStats || {};
  const donutData = DONUT_ITEMS.map((item) => ({
    name: item.name,
    value: Number(completionCounts[item.key] || 0),
    color: item.color,
  })).filter((item) => item.value > 0);

  const weakAreas = data?.weakAreas || [];

  const handlePracticeWeakArea = (area) => {
    navigate('/interview/new', {
      state: {
        preset: {
          category: area.category || 'Technical',
          difficulty: area.avgScore < 5 ? 'Easy' : 'Medium',
          totalQuestions: 5,
          timePerQuestion: 120,
        },
      },
    });
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <Badge variant="brand" dot>
              Deep Insights
            </Badge>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Performance Analytics
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Inspect long-term score progression, topic mastery, category coverage, and focus
              areas.
            </p>
          </div>
          <Button
            onClick={() => navigate('/interview/new')}
            leftIcon={<PlusCircle className="h-4 w-4" />}
          >
            Start Practice Session
          </Button>
        </div>

        {/* 1. Score Improvement Over Time */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Score Improvement Over Time</h3>
              <p className="text-xs text-slate-400">
                Chronological interview scores across all evaluated sessions
              </p>
            </div>
            <TrendingUp className="h-4 w-4 text-brand-400" />
          </div>

          {loading ? (
            <Skeleton variant="rect" className="h-64 w-full" />
          ) : error ? (
            <ChartErrorState
              title="Could not load score progression"
              message={error}
              onRetry={fetchOverview}
            />
          ) : scoreSeries.length === 0 ? (
            <ChartEmptyState
              title="No score progression data yet"
              description="Complete and evaluate mock interviews to chart your progress over time."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreSeries} margin={{ top: 10, right: 16, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip content={<DarkTooltip suffix="/100" />} />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Overall Score"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    dot={{ fill: '#818CF8', r: 4, strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: '#C7D2FE' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* 2. Topic-Wise Bar + Category Radar */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Topic-wise Performance */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">Topic-Wise Performance</h3>
                <p className="text-xs text-slate-400">
                  Average question scores (0–10) grouped by topic
                </p>
              </div>
              <BarChart3 className="h-4 w-4 text-brand-400" />
            </div>

            {loading ? (
              <Skeleton variant="rect" className="h-64 w-full" />
            ) : error ? (
              <ChartErrorState
                title="Could not load topic chart"
                message={error}
                onRetry={fetchOverview}
              />
            ) : topicSeries.length === 0 ? (
              <ChartEmptyState
                title="No topic data available"
                description="Topic scores appear once your answers are evaluated."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topicSeries}
                    layout="vertical"
                    margin={{ top: 4, right: 18, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                    <XAxis type="number" domain={[0, 10]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="topic"
                      width={110}
                      tick={{ fill: '#CBD5E1', fontSize: 11 }}
                    />
                    <Tooltip content={<DarkTooltip suffix="/10" />} />
                    <Bar dataKey="avgScore" name="Avg Score" radius={[0, 6, 6, 0]} barSize={18}>
                      {topicSeries.map((entry, idx) => (
                        <Cell
                          key={entry.topic}
                          fill={TOPIC_COLORS[idx % TOPIC_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Category Radar */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">Category Radar</h3>
                <p className="text-xs text-slate-400">
                  Average score balance across interview categories
                </p>
              </div>
              <RadarIcon className="h-4 w-4 text-brand-400" />
            </div>

            {loading ? (
              <Skeleton variant="rect" className="h-64 w-full" />
            ) : error ? (
              <ChartErrorState
                title="Could not load category radar"
                message={error}
                onRetry={fetchOverview}
              />
            ) : categoryRadar.length === 0 ? (
              <ChartEmptyState
                title="No category radar data"
                description="Complete interviews across categories to compare strengths."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="72%" data={categoryRadar}>
                    <PolarGrid stroke="#24304D" />
                    <PolarAngleAxis
                      dataKey="category"
                      tick={{ fill: '#CBD5E1', fontSize: 12, fontWeight: 500 }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={[0, 100]}
                      tick={{ fill: '#64748B', fontSize: 10 }}
                      axisLine={false}
                    />
                    <Radar
                      name="Avg Score"
                      dataKey="avgScore"
                      stroke="#818CF8"
                      fill="#6366F1"
                      fillOpacity={0.35}
                      strokeWidth={2}
                    />
                    <Tooltip content={<DarkTooltip suffix="/100" />} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        {/* 3. Completion Donut + Weak Areas */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Completion Donut */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">Session Completion</h3>
                <p className="text-xs text-slate-400">
                  Started vs completed vs evaluated interviews
                </p>
              </div>
              <PieChartIcon className="h-4 w-4 text-brand-400" />
            </div>

            {loading ? (
              <Skeleton variant="rect" className="h-64 w-full" />
            ) : error ? (
              <ChartErrorState
                title="Could not load completion stats"
                message={error}
                onRetry={fetchOverview}
              />
            ) : donutData.length === 0 ? (
              <ChartEmptyState
                title="No session activity yet"
                description="Start an interview to track your completion rate."
              />
            ) : (
              <div className="grid items-center gap-4 sm:grid-cols-2">
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {donutData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip content={<DarkTooltip />} />
                      <Legend
                        wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }}
                        iconType="circle"
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-800/80 bg-surface-950/60 p-3.5">
                    <p className="text-xs text-slate-400">Started</p>
                    <p className="mt-0.5 text-xl font-bold text-white">
                      {completionCounts.started ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800/80 bg-surface-950/60 p-3.5">
                    <p className="text-xs text-slate-400">Completed</p>
                    <p className="mt-0.5 text-xl font-bold text-sky-400">
                      {completionCounts.completedTotal ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800/80 bg-surface-950/60 p-3.5">
                    <p className="text-xs text-slate-400">Evaluated</p>
                    <p className="mt-0.5 text-xl font-bold text-emerald-400">
                      {completionCounts.evaluatedTotal ?? 0}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* Weak Areas & Practice Suggestions */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">Weak Areas & Practice</h3>
                <p className="text-xs text-slate-400">
                  Lowest-scoring topics with one-click targeted practice
                </p>
              </div>
              <Target className="h-4 w-4 text-amber-400" />
            </div>

            {loading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} variant="rect" className="h-14 w-full" />
                ))}
              </div>
            ) : error ? (
              <ChartErrorState
                title="Could not analyze weak areas"
                message={error}
                onRetry={fetchOverview}
              />
            ) : weakAreas.length === 0 ? (
              <ChartEmptyState
                title="No weak areas identified yet"
                description="Complete evaluated interviews to receive personalized practice suggestions."
              />
            ) : (
              <div className="space-y-3">
                {weakAreas.map((area) => (
                  <div
                    key={area.topic}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800/80 bg-surface-950/60 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                        <p className="truncate text-sm font-semibold text-slate-100">
                          {area.topic}
                        </p>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <Badge variant="brand">{area.category || 'Technical'}</Badge>
                        <span>
                          Avg: <strong className="text-amber-300">{area.avgScore}/10</strong>
                        </span>
                        <span>• {area.count} question{area.count === 1 ? '' : 's'}</span>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handlePracticeWeakArea(area)}
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      Practice {area.category || 'Topic'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </PageTransition>
  );
};
