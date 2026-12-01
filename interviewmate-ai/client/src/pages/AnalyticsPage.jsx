import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Compass,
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

const TOPIC_COLORS = ['#C66C48', '#788269', '#E6C982', '#D9B9AA', '#77736B', '#B65D3C'];

const DONUT_ITEMS = [
  { key: 'evaluated', name: 'Evaluated', color: '#788269' },
  { key: 'completed', name: 'Completed (Pending)', color: '#E6C982' },
  { key: 'in_progress', name: 'In Progress', color: '#C66C48' },
  { key: 'created', name: 'Not Started', color: '#D4C9BA' },
];

const ChartErrorState = ({ title, message, onRetry }) => (
  <EmptyState
    icon={<AlertCircle className="h-5 w-5 text-status-error" />}
    title={title}
    description={message}
    className="py-8"
    action={
      <Button
        size="sm"
        variant="secondary"
        onClick={onRetry}
        leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
      >
        Retry
      </Button>
    }
  />
);

const ChartEmptyState = ({ title, description }) => (
  <EmptyState title={title} description={description} className="py-8" />
);

const truncateLabel = (str = '', max = 22) => {
  const s = String(str).trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

const WarmTooltip = ({ active, payload, label, suffix = '' }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return (
    <div
      className="max-w-[260px] rounded-[10px] border border-[#E5DED3] bg-[#FFFCF7] px-3 py-2 text-xs shadow-card"
      style={{ backgroundColor: '#FFFCF7' }}
    >
      <p className="font-semibold text-[#282722]">
        {row?.jobRole || row?.topic || row?.category || row?.name || label}
      </p>
      {row?.category && row?.jobRole ? (
        <p className="text-[#77736B]">{row.category}</p>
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
            <Badge variant="default" dot>
              Long-Term Growth
            </Badge>
            <h2 className="mt-2 font-serif text-3xl tracking-tight text-ink">
              Performance Analytics
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Review score progression, topic comfort, category balance, and focused next steps.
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
              <h3 className="text-base font-semibold text-ink">Score Improvement Over Time</h3>
              <p className="text-xs text-ink-secondary">
                Chronological scores across all evaluated interviews
              </p>
            </div>
            <TrendingUp className="h-4 w-4 text-terracotta" />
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DED3" />
                  <XAxis dataKey="date" tick={{ fill: '#77736B', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#77736B', fontSize: 11 }} />
                  <Tooltip content={<WarmTooltip suffix="/100" />} />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Overall Score"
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

        {/* 2. Topic-Wise Bar + Category Radar */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Topic-wise Performance */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-ink">Topic-Wise Performance</h3>
                <p className="text-xs text-ink-secondary">
                  Average question scores (0–10) grouped by topic
                </p>
              </div>
              <BarChart3 className="h-4 w-4 text-sage" />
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
              <div
                className="w-full"
                style={{ height: `${Math.max(240, topicSeries.length * 36)}px` }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topicSeries}
                    layout="vertical"
                    margin={{ top: 6, right: 20, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DED3" horizontal={false} />
                    <XAxis type="number" domain={[0, 10]} tick={{ fill: '#77736B', fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="topic"
                      width={155}
                      interval={0}
                      tickFormatter={(val) => truncateLabel(val, 22)}
                      tick={{ fill: '#282722', fontSize: 11 }}
                    />
                    <Tooltip
                      content={<WarmTooltip suffix="/10" />}
                      cursor={{ fill: 'rgba(198, 108, 72, 0.08)' }}
                    />
                    <Bar
                      dataKey="avgScore"
                      name="Avg Score"
                      radius={[0, 6, 6, 0]}
                      barSize={16}
                      background={{ fill: '#F5F0E7', radius: 6 }}
                    >
                      {topicSeries.map((entry, idx) => (
                        <Cell key={entry.topic} fill={TOPIC_COLORS[idx % TOPIC_COLORS.length]} />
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
                <h3 className="text-base font-semibold text-ink">Category Balance</h3>
                <p className="text-xs text-ink-secondary">
                  Average performance across interview categories
                </p>
              </div>
              <RadarIcon className="h-4 w-4 text-terracotta" />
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
                    <PolarGrid stroke="#E5DED3" />
                    <PolarAngleAxis
                      dataKey="category"
                      tick={{ fill: '#282722', fontSize: 12, fontWeight: 500 }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={[0, 100]}
                      tick={{ fill: '#99948B', fontSize: 10 }}
                      axisLine={false}
                    />
                    <Radar
                      name="Avg Score"
                      dataKey="avgScore"
                      stroke="#C66C48"
                      fill="#C66C48"
                      fillOpacity={0.28}
                      strokeWidth={2}
                    />
                    <Tooltip content={<WarmTooltip suffix="/100" />} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        {/* 3. Completion Donut + Topics to Strengthen */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Completion Donut */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-ink">Session Completion</h3>
                <p className="text-xs text-ink-secondary">
                  Started vs completed vs evaluated interviews
                </p>
              </div>
              <PieChartIcon className="h-4 w-4 text-sage" />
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
                description="Start an interview to track your completion habits."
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
                      <Tooltip content={<WarmTooltip />} />
                      <Legend
                        wrapperStyle={{ fontSize: '11px', color: '#77736B' }}
                        iconType="circle"
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  <div className="rounded-[12px] border border-sand bg-cream/70 p-3.5">
                    <p className="text-xs text-ink-secondary">Started</p>
                    <p className="mt-0.5 font-serif text-2xl text-ink">
                      {completionCounts.started ?? 0}
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-sand bg-cream/70 p-3.5">
                    <p className="text-xs text-ink-secondary">Completed</p>
                    <p className="mt-0.5 font-serif text-2xl text-terracotta">
                      {completionCounts.completedTotal ?? 0}
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-sand bg-cream/70 p-3.5">
                    <p className="text-xs text-ink-secondary">Evaluated</p>
                    <p className="mt-0.5 font-serif text-2xl text-sage-deep">
                      {completionCounts.evaluatedTotal ?? 0}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* Focus Topics & Recommended Practice */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-ink">Topics to Strengthen</h3>
                <p className="text-xs text-ink-secondary">
                  Let&apos;s turn lower-scoring concepts into confident answers
                </p>
              </div>
              <Target className="h-4 w-4 text-terracotta" />
            </div>

            {loading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} variant="rect" className="h-14 w-full" />
                ))}
              </div>
            ) : error ? (
              <ChartErrorState
                title="Could not analyze focus topics"
                message={error}
                onRetry={fetchOverview}
              />
            ) : weakAreas.length === 0 ? (
              <ChartEmptyState
                title="No focus topics yet"
                description="Complete evaluated interviews to receive tailored practice recommendations."
              />
            ) : (
              <div className="space-y-3">
                {weakAreas.map((area) => (
                  <div
                    key={area.topic}
                    className="flex flex-col justify-between gap-3 rounded-[12px] border border-sand bg-cream/65 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Compass className="h-4 w-4 shrink-0 text-terracotta" />
                        <p className="truncate text-sm font-semibold text-ink">{area.topic}</p>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                        <Badge variant="brand">{area.category || 'Technical'}</Badge>
                        <span>
                          Avg: <strong className="text-terracotta-hover">{area.avgScore}/10</strong>
                        </span>
                        <span>
                          • {area.count} question{area.count === 1 ? '' : 's'}
                        </span>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="secondary"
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
