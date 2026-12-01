import { useEffect, useState } from 'react';
import { AlertCircle, Briefcase, Check, KeyRound, Mail, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../api/user.api';
import { PageTransition } from '../components/common/PageTransition';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { parseApiError } from '../utils/errorParser';

const EXPERIENCE_OPTIONS = [
  { value: 'Student / Fresher', label: 'Student / Fresher' },
  { value: 'Junior (0-2 yrs)', label: 'Junior (0-2 yrs)' },
  { value: 'Mid-Level (2-5 yrs)', label: 'Mid-Level (2-5 yrs)' },
  { value: 'Senior (5+ yrs)', label: 'Senior (5+ yrs)' },
  { value: 'Staff / Lead', label: 'Staff / Lead' },
];

const PASSWORD_REGEX = /^\d{8,128}$/;

const isValidHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const ProfilePage = () => {
  const { user, updateUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: '',
    targetRole: '',
    experienceLevel: '',
    bio: '',
    avatar: '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileServerError, setProfileServerError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [pwErrors, setPwErrors] = useState({});
  const [pwServerError, setPwServerError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        targetRole: user.targetRole || '',
        experienceLevel: user.experienceLevel || '',
        bio: user.bio || '',
        avatar: user.avatar || '',
      });
    }
  }, [user]);

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
    if (profileErrors[name]) {
      setProfileErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (profileServerError) {
      setProfileServerError('');
    }
  };

  const validateProfile = () => {
    const nextErrors = {};
    if (!profileForm.name.trim()) {
      nextErrors.name = 'Name is required';
    } else if (profileForm.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    }

    if (profileForm.bio.length > 500) {
      nextErrors.bio = 'Bio must not exceed 500 characters';
    }

    if (profileForm.avatar.trim() && !isValidHttpUrl(profileForm.avatar.trim())) {
      nextErrors.avatar = 'Avatar must be a valid http or https URL';
    }

    setProfileErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!validateProfile()) return;

    setSavingProfile(true);
    setProfileServerError('');

    try {
      const res = await userApi.updateProfile({
        name: profileForm.name.trim(),
        targetRole: profileForm.targetRole.trim(),
        experienceLevel: profileForm.experienceLevel,
        bio: profileForm.bio.trim(),
        avatar: profileForm.avatar.trim(),
      });
      updateUser(res.data.user);
      toast.success('Profile updated');
    } catch (error) {
      const { message, fieldErrors } = parseApiError(error, 'Failed to update profile');
      setProfileServerError(message);
      if (Object.keys(fieldErrors).length > 0) {
        setProfileErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      toast.error(message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePwChange = (e) => {
    const { name, value } = e.target;
    setPwForm((prev) => ({ ...prev, [name]: value }));
    if (pwErrors[name]) {
      setPwErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (pwServerError) {
      setPwServerError('');
    }
  };

  const validatePasswordForm = () => {
    const nextErrors = {};

    if (!pwForm.currentPassword) {
      nextErrors.currentPassword = 'Current password is required';
    } else if (!PASSWORD_REGEX.test(pwForm.currentPassword)) {
      nextErrors.currentPassword = 'Password must contain only digits (minimum 8 digits)';
    }

    if (!pwForm.newPassword) {
      nextErrors.newPassword = 'New password is required';
    } else if (!PASSWORD_REGEX.test(pwForm.newPassword)) {
      nextErrors.newPassword = 'Must contain only digits (minimum 8 digits)';
    } else if (pwForm.newPassword === pwForm.currentPassword) {
      nextErrors.newPassword = 'New password must be different from current password';
    }

    if (pwForm.confirmNewPassword !== pwForm.newPassword) {
      nextErrors.confirmNewPassword = 'Passwords do not match';
    }

    setPwErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePwSubmit = async (e) => {
    e.preventDefault();
    if (!validatePasswordForm()) return;

    setSavingPw(true);
    setPwServerError('');

    try {
      await userApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      toast.success('Password updated');
    } catch (error) {
      const { message, fieldErrors } = parseApiError(error, 'Failed to change password');
      setPwServerError(message);
      if (Object.keys(fieldErrors).length > 0) {
        setPwErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      toast.error(message);
    } finally {
      setSavingPw(false);
    }
  };

  const initials = (user?.name || 'M')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Profile Summary Card */}
        <Card>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-16 w-16 rounded-[14px] border border-sand object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-[14px] border border-terracotta/25 bg-terracotta-soft font-serif text-2xl text-terracotta-hover">
                  {initials}
                </div>
              )}

              <div>
                <h2 className="font-serif text-2xl text-ink">{user?.name}</h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-secondary">
                  <Mail className="h-3.5 w-3.5 text-ink-muted" />
                  {user?.email}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {user?.targetRole ? <Badge variant="brand">{user.targetRole}</Badge> : null}
                  {user?.experienceLevel ? (
                    <Badge variant="default">{user.experienceLevel}</Badge>
                  ) : null}
                </div>
              </div>
            </div>

            {user?.createdAt ? (
              <p className="text-xs text-ink-muted">
                Member since {new Date(user.createdAt).toLocaleDateString()}
              </p>
            ) : null}
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Edit Profile Details */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Profile Details</CardTitle>
              <CardDescription>
                Keep your career background updated so mock interviews fit your goals.
              </CardDescription>
            </CardHeader>

            <CardContent>
              {profileServerError ? (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-[11px] border border-status-error/30 bg-[#F9E3E0] p-3 text-sm text-[#9E4237]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{profileServerError}</span>
                </div>
              ) : null}

              <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Full name"
                    name="name"
                    value={profileForm.name}
                    onChange={handleProfileChange}
                    error={profileErrors.name}
                    leftIcon={<User className="h-4 w-4" />}
                    required
                  />

                  <Input
                    label="Email address"
                    value={user?.email || ''}
                    disabled
                    hint="Email address cannot be changed"
                    leftIcon={<Mail className="h-4 w-4" />}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Target role"
                    name="targetRole"
                    placeholder="e.g. Backend Engineer"
                    value={profileForm.targetRole}
                    onChange={handleProfileChange}
                    error={profileErrors.targetRole}
                    leftIcon={<Briefcase className="h-4 w-4" />}
                  />

                  <Select
                    label="Experience level"
                    name="experienceLevel"
                    placeholder="Select experience level"
                    options={EXPERIENCE_OPTIONS}
                    value={profileForm.experienceLevel}
                    onChange={handleProfileChange}
                    error={profileErrors.experienceLevel}
                  />
                </div>

                <Input
                  label="Avatar URL"
                  name="avatar"
                  placeholder="https://example.com/avatar.png"
                  value={profileForm.avatar}
                  onChange={handleProfileChange}
                  error={profileErrors.avatar}
                />

                <Input
                  as="textarea"
                  label="Bio"
                  name="bio"
                  rows={3}
                  placeholder="Share your tech stack, strengths, or upcoming interview goals..."
                  value={profileForm.bio}
                  onChange={handleProfileChange}
                  error={profileErrors.bio}
                  hint={`${profileForm.bio.length}/500 characters`}
                />

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    loading={savingProfile}
                    leftIcon={<Check className="h-4 w-4" />}
                  >
                    {savingProfile ? 'Saving changes...' : 'Save profile'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Change Password */}
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>
                Update your numeric password to keep your account protected.
              </CardDescription>
            </CardHeader>

            <CardContent>
              {pwServerError ? (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-[11px] border border-status-error/30 bg-[#F9E3E0] p-3 text-sm text-[#9E4237]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{pwServerError}</span>
                </div>
              ) : null}

              <form onSubmit={handlePwSubmit} noValidate className="space-y-4">
                <Input
                  label="Current password"
                  name="currentPassword"
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  placeholder="Enter 8+ digit numeric password"
                  value={pwForm.currentPassword}
                  onChange={handlePwChange}
                  error={pwErrors.currentPassword}
                  leftIcon={<KeyRound className="h-4 w-4" />}
                  required
                />

                <Input
                  label="New password"
                  name="newPassword"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  placeholder="Min 8 digits (numbers only)"
                  value={pwForm.newPassword}
                  onChange={handlePwChange}
                  error={pwErrors.newPassword}
                  leftIcon={<KeyRound className="h-4 w-4" />}
                  required
                />

                <Input
                  label="Confirm new password"
                  name="confirmNewPassword"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  value={pwForm.confirmNewPassword}
                  onChange={handlePwChange}
                  error={pwErrors.confirmNewPassword}
                  leftIcon={<KeyRound className="h-4 w-4" />}
                  required
                />

                <Button
                  type="submit"
                  variant="secondary"
                  fullWidth
                  loading={savingPw}
                  className="mt-2"
                >
                  {savingPw ? 'Updating password...' : 'Change password'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
};
