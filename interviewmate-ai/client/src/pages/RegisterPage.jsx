import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Briefcase, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { BrandLogo } from '../components/common/BrandLogo';
import { PageTransition } from '../components/common/PageTransition';
import { Button, Card, Input, Select } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { parseApiError } from '../utils/errorParser';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^\d{8,128}$/;

const EXPERIENCE_OPTIONS = [
  { value: 'Student / Fresher', label: 'Student / Fresher' },
  { value: 'Junior (0-2 yrs)', label: 'Junior (0-2 yrs)' },
  { value: 'Mid-Level (2-5 yrs)', label: 'Mid-Level (2-5 yrs)' },
  { value: 'Senior (5+ yrs)', label: 'Senior (5+ yrs)' },
  { value: 'Staff / Lead', label: 'Staff / Lead' },
];

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    targetRole: '',
    experienceLevel: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    const nextErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = 'Full name is required';
    } else if (form.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    }

    if (!form.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (!form.password) {
      nextErrors.password = 'Password is required';
    } else if (!PASSWORD_REGEX.test(form.password)) {
      nextErrors.password = 'Password must contain only digits (minimum 8 digits)';
    }

    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) {
      setServerError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    setServerError('');

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        targetRole: form.targetRole.trim(),
        experienceLevel: form.experienceLevel,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const { message, fieldErrors } = parseApiError(error, 'Registration failed');
      setServerError(message);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-12">
        <div className="mb-8 text-center">
          <BrandLogo to="/" size="lg" />
          <p className="mt-2 text-xs text-ink-secondary">Prepare today. Show up tomorrow.</p>
        </div>

        <Card className="w-full max-w-lg p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-serif text-3xl tracking-tight text-ink">Create your account</h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Set your career context so your mock sessions feel tailored from day one.
            </p>
          </div>

          {serverError ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-[11px] border border-status-error/30 bg-[#F9E3E0] p-3 text-sm text-[#9E4237]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Full name"
              name="name"
              autoComplete="name"
              placeholder="Aarav Sharma"
              value={form.name}
              onChange={handleChange}
              error={errors.name}
              leftIcon={<User className="h-4 w-4" />}
              required
            />

            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="aarav@example.com"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Target role"
                name="targetRole"
                placeholder="e.g. Full Stack Engineer"
                value={form.targetRole}
                onChange={handleChange}
                error={errors.targetRole}
                leftIcon={<Briefcase className="h-4 w-4" />}
              />

              <Select
                label="Experience level"
                name="experienceLevel"
                placeholder="Select level"
                options={EXPERIENCE_OPTIONS}
                value={form.experienceLevel}
                onChange={handleChange}
                error={errors.experienceLevel}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="new-password"
                placeholder="Min 8 digits (numbers only)"
                value={form.password}
                onChange={handleChange}
                error={errors.password}
                leftIcon={<Lock className="h-4 w-4" />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="rounded-[6px] p-1 text-ink-muted hover:text-ink focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                required
              />

              <Input
                label="Confirm password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="new-password"
                placeholder="Re-enter digits"
                value={form.confirmPassword}
                onChange={handleChange}
                error={errors.confirmPassword}
                leftIcon={<Lock className="h-4 w-4" />}
                required
              />
            </div>

            <Button type="submit" fullWidth loading={submitting} className="mt-2">
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-secondary">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-terracotta transition-colors hover:text-terracotta-hover"
            >
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </PageTransition>
  );
};
