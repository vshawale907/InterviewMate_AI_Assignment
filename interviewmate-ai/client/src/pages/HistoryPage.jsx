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
  return 'brand';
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
            <h2 className="font-serif text-3xl tracking-tight text-ink">Practice History</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Filter previous mock interviews, compare outcomes, and revisit coaching reports.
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
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ink-secondary">
              <Filter className="h-3.5 w-3.5 text-terracotta" />
              Filters & Sorting
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:text-terracotta-hover"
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
                    className="rounded p-0.5 text-ink-muted hover:text-ink"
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

            <div>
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
            icon={<AlertCircle className="h-6 w-6 text-status-error" />}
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
            title={hasActiveFilters ? 'No matching sessions found' : 'No practice sessions yet'}
            description={
              hasActiveFilters
                ? 'Try clearing or adjusting your role, category, or difficulty filters.'
                : 'Take your first mock interview to start building your personal coaching archive.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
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
                <thead className="border-b border-sand bg-oat/55 text-xs uppercase tracking-wider text-ink-secondary">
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
                <tbody className="divide-y divide-sand">
                  {interviews.map((item) => {
                    const isFinished =
                      item.status === 'completed' || item.status === 'evaluated';
                    const targetPath = isFinished
                      ? `/interview/${item._id}/report`
                      : `/interview/${item._id}`;
                    const statusInfo = statusBadge(item.status);

                    return (
                      <tr key={item._id} className="transition-colors hover:bg-cream/60">
                        <td className="px-5 py-4 font-medium text-ink">{item.jobRole}</td>
                        <td className="px-4 py-4">
                          <Badge variant="brand">{item.category}</Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Badge variant={difficultyBadgeVariant(item.difficulty)}>
                            {item.difficulty}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-ink-secondary">{item.totalQuestions}</td>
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
                            <span className="text-xs text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-xs text-ink-secondary">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link to={targetPath}>
                            <Button
                              size="sm"
                              variant="secondary"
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
            <div className="divide-y divide-sand md:hidden">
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
                        <p className="font-semibold text-ink">{item.jobRole}</p>
                        <p className="mt-0.5 text-xs text-ink-secondary">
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
                        <Button size="sm" variant="secondary">
                          {isFinished ? 'View Report' : 'Resume'}
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-sand bg-cream/60 px-5 py-3.5 sm:flex-row">
              <p className="text-xs text-ink-secondary">
                Showing page <span className="font-semibold text-ink">{pagination.page}</span> of{' '}
                <span className="font-semibold text-ink">
                  {Math.max(1, pagination.totalPages)}
                </span>{' '}
                ({pagination.total} total)
              </p>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  leftIcon={<ChevronLeft className="h-4 w-4" />}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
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
