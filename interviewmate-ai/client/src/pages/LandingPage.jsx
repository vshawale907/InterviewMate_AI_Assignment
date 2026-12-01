import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  MessageSquareText,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { PageTransition } from '../components/common/PageTransition';
import { Badge, Button, Card } from '../components/ui';
import { useAuth } from '../hooks/useAuth';

const CAPABILITIES = [
  {
    icon: MessageSquareText,
    title: 'Thoughtful Mock Interviews',
    description:
      'Practice realistic technical and behavioral questions tailored to your target role, category, and experience level.',
  },
  {
    icon: Target,
    title: 'Clear Coaching Rubrics',
    description:
      'Receive structured, encouraging feedback across technical accuracy, relevance, conceptual clarity, and communication.',
  },
  {
    icon: BarChart3,
    title: 'Steady Progress Tracking',
    description:
      'Follow score trends over time, spot topics that need attention, and turn weak areas into calm strengths.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Choose your focus',
    detail: 'Set your target role, category, difficulty, and pacing so every session mirrors the interview ahead.',
  },
  {
    step: '02',
    title: 'Practice without distraction',
    detail: 'Work through one question at a time in a quiet, timed coaching studio using text or optional voice notes.',
  },
  {
    step: '03',
    title: 'Review and refine',
    detail: 'Read constructive feedback, compare with ideal answer guides, and track your readiness session by session.',
  },
];

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <PageTransition>
      <div className="min-h-screen bg-cream text-ink">
        {/* Navbar */}
        <header className="sticky top-0 z-20 border-b border-sand bg-cream/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <BrandLogo to="/" />

            <div className="flex items-center gap-2.5 sm:gap-3">
              {isAuthenticated ? (
                <Link to="/dashboard">
                  <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Open Studio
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
                      Start free
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="mx-auto max-w-3xl text-center"
          >
            <Badge variant="brand" dot className="mb-6">
              Prepare today. Show up tomorrow.
            </Badge>

            <h1 className="font-serif text-[44px] leading-[1.08] tracking-[-0.02em] text-ink sm:text-[56px] lg:text-[64px]">
              A calm studio to practice{' '}
              <span className="italic text-terracotta">real interviews.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-[15px] leading-relaxed text-ink-secondary sm:text-base">
              Morrow helps students, freshers, and working engineers rehearse role-specific
              interviews, receive honest rubric feedback, and build steady confidence before the
              real conversation.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {isAuthenticated ? (
                <Link to="/dashboard" className="w-full sm:w-auto">
                  <Button size="lg" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Go to Workspace
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register" className="w-full sm:w-auto">
                    <Button size="lg" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Start a mock interview
                    </Button>
                  </Link>
                  <Link to="/login" className="w-full sm:w-auto">
                    <Button variant="secondary" size="lg" fullWidth>
                      Sign in to your account
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-sage" />
                Role-tailored questions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-terracotta" />
                Timed distraction-free rounds
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-sage" />
                Private coaching reports
              </span>
            </div>
          </motion.div>

          {/* Editorial Preview Strip */}
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {CAPABILITIES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: 0.05 * idx }}
                >
                  <Card hover className="h-full">
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-[10px] border border-sand bg-cream text-terracotta">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="text-[18px] font-semibold tracking-tight text-ink">
                      {item.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {item.description}
                    </p>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Workflow Section */}
          <section className="mt-16 rounded-[20px] border border-sand bg-ivory p-7 shadow-card sm:p-10">
            <div className="max-w-xl">
              <Badge variant="default">How Morrow Works</Badge>
              <h2 className="mt-3 font-serif text-3xl tracking-tight text-ink sm:text-[34px]">
                Thoughtful preparation in three calm steps
              </h2>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-[14px] border border-sand bg-cream/65 p-5"
                >
                  <span className="font-mono text-xs font-medium text-terracotta">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-[17px] font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{item.detail}</p>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-sand bg-ivory/60 py-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-ink-secondary sm:flex-row sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <BrandLogo to="/" size="sm" />
              <span className="text-ink-muted">—</span>
              <span>Prepare today. Show up tomorrow.</span>
            </div>
            <span>Human-centered AI interview preparation</span>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
};
