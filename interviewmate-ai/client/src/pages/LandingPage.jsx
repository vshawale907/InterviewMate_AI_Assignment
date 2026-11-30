import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card } from '../components/ui';
import { useAuth } from '../hooks/useAuth';

const CAPABILITIES = [
  {
    icon: Bot,
    title: 'Adaptive AI Interviewer',
    description:
      'Practice realistic technical and behavioral interviews tailored to your target role and experience level.',
  },
  {
    icon: Target,
    title: 'Structured Scoring Rubrics',
    description:
      'Receive actionable feedback across clarity, technical depth, problem solving, and communication.',
  },
  {
    icon: BarChart3,
    title: 'Progress & Readiness Insights',
    description:
      'Track score progression across sessions and pinpoint skill gaps before your real interview.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Set Your Target Role',
    detail: 'Configure your desired position, seniority level, and career focus in your profile.',
  },
  {
    step: '02',
    title: 'Run Mock Sessions',
    detail: 'Answer tailored questions generated dynamically by Gemini AI under realistic interview flow.',
  },
  {
    step: '03',
    title: 'Review & Improve',
    detail: 'Inspect granular scoring breakdowns, ideal answer tips, and trend analytics over time.',
  },
];

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <PageTransition>
      <div className="relative min-h-screen overflow-hidden bg-surface-950 text-slate-100">
        {/* Background ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[760px] -translate-x-1/2 rounded-full bg-brand-600/15 blur-[130px]"
        />

        {/* Navbar */}
        <header className="relative z-10 border-b border-slate-800/70 bg-surface-950/75 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <BrandLogo to="/" />

            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <Link to="/dashboard">
                  <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login">
                    <Button variant="ghost" size="sm">
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Get Started
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto max-w-3xl text-center"
          >
            <Badge variant="brand" dot className="mb-6">
              AI-Powered Mock Interview Platform
            </Badge>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Walk into every interview{' '}
              <span className="bg-gradient-to-r from-brand-400 via-indigo-300 to-sky-400 bg-clip-text text-transparent">
                calm, sharp, and prepared
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
              InterviewMate AI simulates real technical and behavioral rounds with Google Gemini,
              evaluates your answers against clear rubrics, and turns every practice session into
              measurable growth.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              {isAuthenticated ? (
                <Link to="/dashboard">
                  <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Open Workspace
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Start Practicing Free
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="lg">
                      Sign in to Account
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Role-tailored questions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-brand-400" />
                Private & secure sessions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-sky-400" />
                Powered by Google Gemini
              </span>
            </div>
          </motion.div>

          {/* Capability Cards */}
          <div className="mt-20 grid gap-6 md:grid-cols-3">
            {CAPABILITIES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.08 * idx }}
                >
                  <Card hover className="h-full">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-brand-500/30 bg-brand-500/15 text-brand-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="text-base font-semibold text-white">{item.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Workflow Section */}
          <div className="mt-20 rounded-3xl border border-slate-800/80 bg-surface-900/60 p-8 sm:p-10">
            <div className="max-w-xl">
              <Badge variant="info">How It Works</Badge>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-white">
                Structured preparation in three steps
              </h2>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-800 bg-surface-950/60 p-5"
                >
                  <span className="font-mono text-xs font-semibold text-brand-400">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-slate-100">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-800/80 py-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
            <span>InterviewMate AI — Mock Interview & Readiness Platform</span>
            <span>Built with React, Node.js, MongoDB & Google Gemini</span>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
};
