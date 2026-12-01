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
  { key: 'technicalCorrectness', label: 'Technical', fullLabel: 'Technical Accuracy' },
  { key: 'relevance', label: 'Relevance', fullLabel: 'Answer Structure & Relevance' },
  {
    key: 'conceptualUnderstanding',
    label: 'Conceptual',
    fullLabel: 'Conceptual Depth',
  },
  { key: 'communication', label: 'Communication', fullLabel: 'Communication Clarity' },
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
            <PolarGrid stroke="#E5DED3" />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fill: '#282722', fontSize: 12, fontWeight: 500 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, 10]}
              tick={{ fill: '#99948B', fontSize: 10 }}
              axisLine={false}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke="#C66C48"
              fill="#C66C48"
              fillOpacity={0.28}
              strokeWidth={2}
            />
            <Tooltip
              formatter={(value) => [`${value} / 10`, 'Score']}
              contentStyle={{
                backgroundColor: '#FFFCF7',
                border: '1px solid #E5DED3',
                borderRadius: '10px',
                color: '#282722',
                fontSize: '12px',
                boxShadow: '0 4px 20px rgba(60, 44, 30, 0.06)',
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-4">
        {CRITERIA_LABELS.map((item) => {
          const val = Number(criteriaScores[item.key] ?? 0);
          const pct = Math.min(100, Math.max(0, (val / 10) * 100));
          return (
            <div key={item.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink">{item.fullLabel}</span>
                <span className="font-mono font-semibold text-terracotta-hover">{val} / 10</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-oat">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-terracotta to-sage transition-all duration-500"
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
