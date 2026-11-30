import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

const CRITERIA_LABELS = [
  { key: 'technicalCorrectness', label: 'Technical', fullLabel: 'Technical Correctness' },
  { key: 'relevance', label: 'Relevance', fullLabel: 'Relevance' },
  {
    key: 'conceptualUnderstanding',
    label: 'Conceptual',
    fullLabel: 'Conceptual Understanding',
  },
  { key: 'communication', label: 'Communication', fullLabel: 'Communication' },
];

export const CriteriaRadarChart = ({ criteriaScores = {} }) => {
  const chartData = CRITERIA_LABELS.map((item) => ({
    subject: item.label,
    fullLabel: item.fullLabel,
    score: Number(criteriaScores[item.key] ?? 0),
    fullMark: 10,
  }));

  return (
    <div className="grid items-center gap-6 lg:grid-cols-2">
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="72%" data={chartData}>
            <PolarGrid stroke="#24304D" />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fill: '#CBD5E1', fontSize: 12, fontWeight: 500 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, 10]}
              tick={{ fill: '#64748B', fontSize: 10 }}
              axisLine={false}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke="#818CF8"
              fill="#6366F1"
              fillOpacity={0.35}
              strokeWidth={2}
            />
            <Tooltip
              formatter={(value) => [`${value} / 10`, 'Score']}
              contentStyle={{
                backgroundColor: '#0D1322',
                border: '1px solid #24304D',
                borderRadius: '12px',
                color: '#F1F5F9',
                fontSize: '12px',
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-3.5">
        {CRITERIA_LABELS.map((item) => {
          const val = Number(criteriaScores[item.key] ?? 0);
          const pct = Math.min(100, Math.max(0, (val / 10) * 100));
          return (
            <div key={item.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">{item.fullLabel}</span>
                <span className="font-mono font-semibold text-brand-300">{val} / 10</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-sky-400 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
