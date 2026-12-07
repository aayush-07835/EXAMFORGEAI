import React, { useState } from 'react';
import {
  Bell,
  Coins,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Palette,
  RefreshCw,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';
import { API_CONFIG } from '../../services/api';
import { ConfirmModal } from '../../components/common/ConfirmModal';

export const SettingsPage: React.FC = () => {
  const {
    user,
    preferences,
    updateProfile,
    updatePreferences,
    loadSampleWorkspace,
    resetToEmptyWorkspace,
    logout,
  } = useApp();
  const { showToast } = useToast();

  // Edit profile state
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [institution, setInstitution] = useState(user?.institution ?? '');
  const [targetExam, setTargetExam] = useState(user?.targetExam ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // Logout confirm modal
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const savePreference = (updates: Parameters<typeof updatePreferences>[0]) => {
    void updatePreferences(updates).catch((error) => showToast({
      variant: 'error', title: 'Preference could not be saved',
      description: error instanceof Error ? error.message : 'Please retry.',
    }));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }
    setProfileError(null);
    setProfileSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        institution: institution.trim() || 'Independent Study',
        targetExam: targetExam.trim() || 'General Exam Prep',
      });
      showToast({
        variant: 'success',
        title: 'Profile Updated',
        description: API_CONFIG.isDemoMode ? 'Your academic profile changes have been saved to the demo session.' : 'Your profile changes have been saved to your account.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save your profile.';
      setProfileError(message);
      showToast({ variant: 'error', title: 'Profile update failed', description: message });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setPwError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwError(null);
    setPwSaving(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast({
        variant: 'success',
        title: API_CONFIG.isDemoMode ? 'Password Updated (Demo)' : 'Password Updated',
        description: API_CONFIG.isDemoMode ? 'Simulated password change completed without storing sensitive credentials.' : 'Your password has been changed.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update your password.';
      setPwError(message);
      showToast({ variant: 'error', title: 'Password update failed', description: message });
    } finally {
      setPwSaving(false);
    }
  };

  const memberSinceFormatted = user?.memberSince
    ? new Date(user.memberSince).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'N/A';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF]">
          Account &amp; Preferences
        </h1>
        <p className="mt-1 text-sm text-[#A5A9C5]">
          Manage your profile, security settings, notifications, and visual accessibility.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Profile & Password */}
        <div className="lg:col-span-7 space-y-6">
          {/* Edit Profile */}
          <form
            onSubmit={handleSaveProfile}
            noValidate
            className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <UserIcon className="w-4 h-4 text-[#C4B5FD]" />
              <h2 className="text-base font-semibold text-[#F5F3FF]">Profile Information</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-name" className="block text-xs font-medium text-[#C4B5FD]">
                  Full Name
                </label>
                <input
                  id="set-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (profileError) setProfileError(null);
                  }}
                  className="mt-1.5 w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
                />
              </div>

              <div>
                <label htmlFor="set-email" className="block text-xs font-medium text-[#C4B5FD]">
                  Email Address
                </label>
                <input
                  id="set-email"
                  type="email"
                  value={user?.email ?? ''}
                  disabled
                  className="mt-1.5 w-full rounded-xl bg-[#10152B]/60 border border-[#C4B5FD]/10 px-3.5 py-2.5 text-sm text-[#A5A9C5] cursor-not-allowed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-inst" className="block text-xs font-medium text-[#C4B5FD]">
                  Department / Institution
                </label>
                <input
                  id="set-inst"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="mt-1.5 w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
                />
              </div>

              <div>
                <label htmlFor="set-exam" className="block text-xs font-medium text-[#C4B5FD]">
                  Target Examination
                </label>
                <input
                  id="set-exam"
                  type="text"
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value)}
                  className="mt-1.5 w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
                />
              </div>
            </div>

            {profileError && <p className="text-xs text-rose-300">{profileError}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={profileSaving}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all disabled:opacity-60"
              >
                {profileSaving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>

          {/* Change Password */}
          <form
            onSubmit={handleChangePassword}
            noValidate
            className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-[#C4B5FD]" />
                <h2 className="text-base font-semibold text-[#F5F3FF]">Change Password</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs text-[#A5A9C5] hover:text-[#F5F3FF]"
              >
                {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPw ? 'Hide' : 'Show'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="pw-current" className="block text-xs font-medium text-[#C4B5FD]">
                  Current Password
                </label>
                <input
                  id="pw-current"
                  type={showPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (pwError) setPwError(null);
                  }}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
                />
              </div>

              <div>
                <label htmlFor="pw-new" className="block text-xs font-medium text-[#C4B5FD]">
                  New Password
                </label>
                <input
                  id="pw-new"
                  type={showPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (pwError) setPwError(null);
                  }}
                  placeholder="Min 8 chars"
                  className="mt-1.5 w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
                />
              </div>

              <div>
                <label htmlFor="pw-confirm" className="block text-xs font-medium text-[#C4B5FD]">
                  Confirm New
                </label>
                <input
                  id="pw-confirm"
                  type={showPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (pwError) setPwError(null);
                  }}
                  placeholder="Repeat password"
                  className="mt-1.5 w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
                />
              </div>
            </div>

            {pwError && <p className="text-xs text-rose-300">{pwError}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={pwSaving}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-[#F5F3FF] bg-[#10152B] border border-[#C4B5FD]/18 hover:border-[#8B5CF6]/50 transition-colors disabled:opacity-60"
              >
                {pwSaving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Notifications, Appearance & Account Actions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Notification Preferences */}
          <section className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-[#C4B5FD]" />
              <h2 className="text-base font-semibold text-[#F5F3FF]">Notification Preferences</h2>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#10152B] border border-[#C4B5FD]/10 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-[#F5F3FF]">Practice Reminders</p>
                  <p className="text-[11px] text-[#A5A9C5]">
                    Scheduled nudges for unpracticed question banks
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.practiceReminders}
                  onChange={(e) => {
                    savePreference({ practiceReminders: e.target.checked });
                    showToast({ variant: 'info', title: 'Preferences saved' });
                  }}
                  className="w-4 h-4 accent-[#6D28D9]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#10152B] border border-[#C4B5FD]/10 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-[#F5F3FF]">Weekly Progress Summary</p>
                  <p className="text-[11px] text-[#A5A9C5]">
                    Digest of questions attempted and score trends
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.weeklySummary}
                  onChange={(e) => {
                    savePreference({ weeklySummary: e.target.checked });
                    showToast({ variant: 'info', title: 'Preferences saved' });
                  }}
                  className="w-4 h-4 accent-[#6D28D9]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#10152B] border border-[#C4B5FD]/10 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-[#F5F3FF]">Low Credit Alerts</p>
                  <p className="text-[11px] text-[#A5A9C5]">
                    Notify when available credits fall below 30
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.lowCreditAlerts}
                  onChange={(e) => {
                    savePreference({ lowCreditAlerts: e.target.checked });
                    showToast({ variant: 'info', title: 'Preferences saved' });
                  }}
                  className="w-4 h-4 accent-[#6D28D9]"
                />
              </label>
            </div>
          </section>

          {/* Appearance Preferences */}
          <section className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Palette className="w-4 h-4 text-[#C4B5FD]" />
              <h2 className="text-base font-semibold text-[#F5F3FF]">Appearance &amp; Motion</h2>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#10152B] border border-[#C4B5FD]/10 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-[#F5F3FF]">Reduced Motion</p>
                  <p className="text-[11px] text-[#A5A9C5]">
                    Disable ambient orbs, floating cards, and counter motion
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.reducedMotion}
                  onChange={(e) => {
                    savePreference({ reducedMotion: e.target.checked });
                    showToast({
                      variant: 'info',
                      title: e.target.checked ? 'Reduced motion enabled' : 'Standard motion restored',
                    });
                  }}
                  className="w-4 h-4 accent-[#6D28D9]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#10152B] border border-[#C4B5FD]/10 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-[#F5F3FF]">Compact Workspace Density</p>
                  <p className="text-[11px] text-[#A5A9C5]">
                    Prefer tighter spacing in library lists
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.compactDensity}
                  onChange={(e) => {
                    savePreference({ compactDensity: e.target.checked });
                    showToast({ variant: 'info', title: 'Appearance preference saved' });
                  }}
                  className="w-4 h-4 accent-[#6D28D9]"
                />
              </label>
            </div>
          </section>

          {/* Account Summary & Demo Workspace Controls */}
          <section className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-[#C4B5FD]" />
              <h2 className="text-base font-semibold text-[#F5F3FF]">Account Information</h2>
            </div>

            <div className="space-y-2.5 text-xs border-y border-[#C4B5FD]/10 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[#A5A9C5]">Workspace Tier</span>
                <span className="font-semibold text-[#F5F3FF]">
                  {user?.planName || 'Academic Demo'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#A5A9C5]">
                  <Coins className="w-3.5 h-3.5 text-[#C4B5FD]" />
                  <span>Available Credits</span>
                </span>
                <span className="font-mono font-semibold text-[#C4B5FD] tabular-nums">
                  {user?.credits ?? 0} credits
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A5A9C5]">Member Since</span>
                <span className="text-[#F5F3FF] tabular-nums">{memberSinceFormatted}</span>
              </div>
            </div>

            {API_CONFIG.isDemoMode && <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    loadSampleWorkspace();
                    showToast({
                      variant: 'success',
                      title: 'Demo Data Restored',
                      description: 'Sample question banks and 240 credits restored.',
                    });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#C4B5FD] bg-[#10152B] border border-[#C4B5FD]/15 hover:border-[#8B5CF6]/45 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Load Samples</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    resetToEmptyWorkspace();
                    showToast({
                      variant: 'info',
                      title: 'Workspace Cleared',
                      description: 'Switched to a fresh empty account state.',
                    });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#A5A9C5] bg-[#10152B] border border-[#C4B5FD]/15 hover:text-[#F5F3FF] transition-colors"
                >
                  <span>Empty State</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setLogoutModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/10 border border-rose-400/25 hover:bg-rose-500/20 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out of Demo Session</span>
              </button>
            </div>}
            {!API_CONFIG.isDemoMode && <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/10 border border-rose-400/25 hover:bg-rose-500/20 transition-colors"
            ><LogOut className="w-4 h-4" /><span>Sign Out</span></button>}
          </section>
        </div>
      </div>

      <ConfirmModal
        isOpen={logoutModalOpen}
        title="Sign Out of ExamForge AI?"
        description={API_CONFIG.isDemoMode ? 'You will be returned to the landing page and your active demo session will close.' : 'You will be returned to the landing page and your server session will be revoked.'}
        confirmLabel="Sign Out"
        variant="danger"
        onConfirm={async () => {
          setLogoutModalOpen(false);
          await logout();
          showToast({
            variant: 'info',
            title: 'Signed out',
            description: 'You have been signed out cleanly.',
          });
        }}
        onCancel={() => setLogoutModalOpen(false)}
      />
    </div>
  );
};
