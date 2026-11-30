import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Filter,
  History,
  PlusCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { historyApi } from '../api/history.api';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card, EmptyState, Input, Select, Skeleton } from '../components/ui';
import { parseApiError } from '../utils/errorParser';

const CATEGORY_OPTIONS = ['Technical', 'DSA', 'DBMS', 'OOPS', 'HR'];
const DIFFICULTY_OPTIONS = ['Easy', 'Medium', 'Hard'];
const SORT_OPTIONS = [
  { value: 'date:desc', label: 'Newest First' },
  { value: 'date:asc', label: 'Oldest First' },
  { value: 'score:desc', label: 'Highest Score' },
  { value: 'score:asc', label: 'Lowest Score' },
];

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

const statusBadge = (status) => {
  if (status === 'evaluated') return { label: 'Evaluated', variant: 'success' };
  if (status === 'completed') return { label: 'Completed', variant: 'info' };
  if (status === 'in_progress') return { label: 'In Progress', variant: 'warning' };
  return { label: 'Created', variant: 'default' };
};

export const HistoryPage = () => {
  const navigate = useNavigate();

  const [roleSearch, setRoleSearch] = useState('');
  const [debouncedRole, setDebouncedRole] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [sortOption, setSortOption] = useState('date:desc');
  const [page, setPage] = useState(1);

  const [interviews, setInterviews] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedRole(roleSearch.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [roleSearch]);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError('');

    const [sortBy, sortOrder] = sortOption.split(':');
    const params = {
      page,
      limit: 10,
      sortBy,
      sortOrder,
    };
    if (category) params.category = category;
    if (difficulty) params.difficulty = difficulty;
    if (debouncedRole) params.role = debouncedRole;

    try {
      const res = await historyApi.getInterviews(params);
      setInterviews(res.data?.interviews || []);
      setPagination(
        res.data?.pagination || {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPrevPage: false,
        }
      );
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to load interview history.');
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, category, difficulty, debouncedRole, sortOption]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const hasActiveFilters = Boolean(category || difficulty || debouncedRole);

  const clearFilters = () => {
    setRoleSearch('');
    setDebouncedRole('');
    setCategory('');
    setDifficulty('');
    setSortOption('date:desc');
    setPage(1);
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white">Interview History</h2>
            <p className="mt-1 text-sm text-slate-400">
              Filter past mock interviews, compare scores, and revisit detailed AI reports.
            </p>
          </div>
          <Button
            onClick={() => navigate('/interview/new')}
            leftIcon={<PlusCircle className="h-4 w-4" />}
          >
            New Interview
          </Button>
        </div>

        {/* Filter & Sort Controls */}
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
              <Filter className="h-3.5 w-3.5 text-brand-400" />
              Filters & Sorting
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-400 hover:text-brand-300"
              >
                <X className="h-3.5 w-3.5" />
                Clear filters
              </button>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              placeholder="Search by job role..."
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              rightElement={
                roleSearch ? (
                  <button
                    type="button"
                    aria-label="Clear role search"
                    onClick={() => setRoleSearch('')}
                    className="rounded p-0.5 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null
              }
            />

            <Select
              placeholder="All Categories"
              options={CATEGORY_OPTIONS}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            />

            <Select
              placeholder="All Difficulties"
              options={DIFFICULTY_OPTIONS}
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value);
                setPage(1);
              }}
            />

            <div className="relative">
              <Select
                placeholder=""
                options={SORT_OPTIONS}
                value={sortOption}
                onChange={(e) => {
                  setSortOption(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </Card>

        {/* Content */}
        {loading ? (
          <Card className="space-y-3">
            {[0, 1, 2, 3, 4].map((idx) => (
              <Skeleton key={idx} variant="rect" className="h-16 w-full" />
            ))}
          </Card>
        ) : error ? (
          <EmptyState
            icon={<AlertCircle className="h-6 w-6 text-rose-400" />}
            title="Could not load interview history"
            description={error}
            action={
              <Button onClick={fetchHistory} leftIcon={<RefreshCw className="h-4 w-4" />}>
                Retry
              </Button>
            }
          />
        ) : interviews.length === 0 ? (
          <EmptyState
            icon={<History className="h-6 w-6" />}
            title={hasActiveFilters ? 'No matching interviews found' : 'No interviews yet'}
            description={
              hasActiveFilters
                ? 'Try clearing or adjusting your role, category, or difficulty filters.'
                : 'Take your first AI mock interview to start building your practice history.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              ) : (
                <Button onClick={() => navigate('/interview/new')}>Start First Interview</Button>
              )
            }
          />
        ) : (
          <Card className="overflow-hidden p-0">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800/80 bg-surface-950/60 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Role</th>
                    <th className="px-4 py-3.5 font-semibold">Category</th>
                    <th className="px-4 py-3.5 font-semibold">Difficulty</th>
                    <th className="px-4 py-3.5 font-semibold">Questions</th>
                    <th className="px-4 py-3.5 font-semibold">Status</th>
                    <th className="px-4 py-3.5 font-semibold">
                      <span className="inline-flex items-center gap-1">
                        Score
                        <ArrowUpDown className="h-3 w-3 opacity-60" />
                      </span>
                    </th>
                    <th className="px-4 py-3.5 font-semibold">Date</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {interviews.map((item) => {
                    const isFinished =
                      item.status === 'completed' || item.status === 'evaluated';
                    const targetPath = isFinished
                      ? `/interview/${item._id}/report`
                      : `/interview/${item._id}`;
                    const statusInfo = statusBadge(item.status);

                    return (
                      <tr
                        key={item._id}
                        className="transition-colors hover:bg-surface-850/60"
                      >
                        <td className="px-5 py-4 font-medium text-white">{item.jobRole}</td>
                        <td className="px-4 py-4">
                          <Badge variant="brand">{item.category}</Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Badge variant={difficultyBadgeVariant(item.difficulty)}>
                            {item.difficulty}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-slate-300">{item.totalQuestions}</td>
                        <td className="px-4 py-4">
                          <Badge variant={statusInfo.variant} dot>
                            {statusInfo.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          {item.overallScore !== null && item.overallScore !== undefined ? (
                            <Badge variant={scoreBadgeVariant(item.overallScore)}>
                              {item.overallScore}/100
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-500">—</span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-400">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link to={targetPath}>
                            <Button
                              size="sm"
                              variant="outline"
                              rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                            >
                              {isFinished ? 'Report' : 'Resume'}
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-800/70 md:hidden">
              {interviews.map((item) => {
                const isFinished = item.status === 'completed' || item.status === 'evaluated';
                const targetPath = isFinished
                  ? `/interview/${item._id}/report`
                  : `/interview/${item._id}`;
                const statusInfo = statusBadge(item.status);

                return (
                  <div key={item._id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">{item.jobRole}</p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {new Date(item.createdAt).toLocaleDateString()} • {item.totalQuestions}{' '}
                          questions
                        </p>
                      </div>
                      {item.overallScore !== null && item.overallScore !== undefined ? (
                        <Badge variant={scoreBadgeVariant(item.overallScore)}>
                          {item.overallScore}/100
                        </Badge>
                      ) : (
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="brand">{item.category}</Badge>
                        <Badge variant={difficultyBadgeVariant(item.difficulty)}>
                          {item.difficulty}
                        </Badge>
                      </div>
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

            {/* Pagination Footer */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 bg-surface-950/40 px-5 py-3.5 sm:flex-row">
              <p className="text-xs text-slate-400">
                Showing page <span className="font-semibold text-slate-200">{pagination.page}</span>{' '}
                of{' '}
                <span className="font-semibold text-slate-200">
                  {Math.max(1, pagination.totalPages)}
                </span>{' '}
                ({pagination.total} total)
              </p>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  leftIcon={<ChevronLeft className="h-4 w-4" />}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Next
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </PageTransition>
  );
};
