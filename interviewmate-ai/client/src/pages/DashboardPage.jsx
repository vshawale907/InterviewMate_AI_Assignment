import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Briefcase, PlusCircle, Sparkles, UserCircle } from 'lucide-react';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '../components/ui';
import { useAuth } from '../hooks/useAuth';

export const DashboardPage = () => {
  const { user } = useAuth();

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <Card className="border-brand-500/25 bg-gradient-to-br from-surface-900 via-surface-900 to-brand-950/30">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand" dot>
                  Workspace Ready
                </Badge>
                {user?.experienceLevel ? (
                  <Badge variant="default">{user.experienceLevel}</Badge>
                ) : null}
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-white">
                Welcome back, {user?.name}
              </h2>
              <p className="max-w-2xl text-sm text-slate-400">
                {user?.targetRole
                  ? `Focused on preparing for ${user.targetRole}. Configure your profile or launch a mock interview session.`
                  : 'Complete your target role and experience level in your profile so InterviewMate AI can tailor your sessions.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/profile">
                <Button variant="outline" leftIcon={<UserCircle className="h-4 w-4" />}>
                  Edit Profile
                </Button>
              </Link>
              <Link to="/interview/new">
                <Button rightIcon={<ArrowRight className="h-4 w-4" />}>
                  New Interview
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        {/* Quick Overview Cards (driven by live user profile, no static fake metrics) */}
        <div className="grid gap-5 md:grid-cols-3">
          <Card hover>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Target Role</CardTitle>
                <Briefcase className="h-4 w-4 text-brand-400" />
              </div>
              <CardDescription>Used to tailor AI interview questions</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-white">
                {user?.targetRole || 'Not specified yet'}
              </p>
            </CardContent>
          </Card>

          <Card hover>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Experience Level</CardTitle>
                <Sparkles className="h-4 w-4 text-sky-400" />
              </div>
              <CardDescription>Sets question depth and evaluation bar</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-white">
                {user?.experienceLevel || 'Not specified yet'}
              </p>
            </CardContent>
          </Card>

          <Card hover>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Account Status</CardTitle>
                <BarChart3 className="h-4 w-4 text-emerald-400" />
              </div>
              <CardDescription>Signed in as {user?.email}</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="success" dot>
                Authenticated
              </Badge>
            </CardContent>
          </Card>
        </div>

        {/* Empty State Placeholder for Upcoming Interview Modules */}
        <EmptyState
          icon={<PlusCircle className="h-6 w-6" />}
          title="No mock interviews recorded yet"
          description="Your upcoming interview sessions, AI evaluation scores, and analytics trends will appear here once interview sessions are enabled."
          action={
            <Link to="/interview/new">
              <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Start New Interview
              </Button>
            </Link>
          }
        />
      </div>
    </PageTransition>
  );
};
