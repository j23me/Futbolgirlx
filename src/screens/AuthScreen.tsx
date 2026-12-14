import { useState, type FormEvent } from 'react';
import { Github, LogOut, MailCheck, UserRound } from 'lucide-react';
import { USE_SUPABASE } from '../config';
import { useAuth } from '../state/AuthContext';
import { useApp } from '../state/AppContext';
import { Shell, ScreenHeader } from '../components/Shell';
import { Button } from '../components/ui';
import { LogoMark } from '../components/Logo';

export function AuthScreen() {
  const {
    user,
    displayName,
    loading,
    error: authError,
    passwordRecovery,
    signUp,
    resendSignupConfirmation,
    requestPasswordReset,
    updatePassword,
    signIn,
    signInWithGitHub,
    signOut,
  } = useAuth();
  const { navigate } = useApp();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [passwordResetRequestMode, setPasswordResetRequestMode] = useState(false);
  const [passwordResetRequested, setPasswordResetRequested] = useState(false);
  const [passwordResetComplete, setPasswordResetComplete] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    setFormError(null);
    try {
      if (passwordResetRequestMode) {
        setPasswordResetRequested(false);
        await requestPasswordReset(email);
        setPasswordResetRequested(true);
      } else if (isSignUp) {
        const signedIn = await signUp(email, password);
        if (signedIn) {
          setMessage('Your account is ready.');
        } else {
          setVerificationPending(true);
          setMessage(null);
        }
      } else {
        await signIn(email, password);
        setMessage('You are signed in.');
      }
    } catch (submitError) {
      setFormError(submitError instanceof Error ? submitError.message : 'Unable to authenticate. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitNewPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      if (newPassword !== confirmPassword) {
        throw new Error('Passwords do not match.');
      }
      await updatePassword(newPassword);
      setPasswordResetComplete(true);
      setNewPassword('');
      setConfirmPassword('');
    } catch (resetError) {
      setFormError(resetError instanceof Error ? resetError.message : 'Unable to update your password.');
    } finally {
      setSubmitting(false);
    }
  }

  async function resendVerificationEmail() {
    setSubmitting(true);
    setFormError(null);
    setResendMessage(null);
    try {
      await resendSignupConfirmation(email);
      setResendMessage('A new verification email was requested. Check your inbox and spam folder.');
    } catch (resendError) {
      setFormError(resendError instanceof Error ? resendError.message : 'Unable to request another verification email.');
    } finally {
      setSubmitting(false);
    }
  }

  async function logout() {
    setFormError(null);
    try {
      await signOut();
      setMessage('You have been signed out.');
    } catch (signOutError) {
      setFormError(signOutError instanceof Error ? signOutError.message : 'Unable to sign out. Please try again.');
    }
  }

  async function continueWithGitHub() {
    setSubmitting(true);
    setMessage(null);
    setFormError(null);
    try {
      await signInWithGitHub();
    } catch (signInError) {
      setFormError(signInError instanceof Error ? signInError.message : 'Unable to sign in with GitHub. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Shell>
      <ScreenHeader title="Account" subtitle={user ? displayName ?? user.email : 'Sign in or create an account'} onBack={() => navigate('landing')} />
      <div className="px-4 pt-6 pb-24">
        <div className="card p-5">
          <div className="mb-5 rounded-2xl bg-white px-4 py-3 flex items-center justify-center">
            <LogoMark size={72} className="max-w-full" />
          </div>
          {!USE_SUPABASE ? (
            <p className="text-sm text-ink-500 dark:text-ink-400">Supabase is disabled. The app is using local-only mode.</p>
          ) : loading ? (
            <p className="text-sm text-ink-500 dark:text-ink-400">Checking your session…</p>
          ) : passwordRecovery ? (
            <div>
              <h1 className="font-display font-extrabold text-2xl">Choose a new password</h1>
              <p className="text-sm text-ink-500 dark:text-ink-400 mt-1 mb-5">
                Enter and confirm a new password for your account.
              </p>
              <form className="space-y-3.5" onSubmit={(event) => void submitNewPassword(event)}>
                <label className="block text-xs font-semibold text-ink-500 dark:text-ink-400">
                  New password
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    className="mt-1.5 w-full h-12 px-3 rounded-xl bg-ink-100 dark:bg-ink-800 text-sm font-normal text-ink-900 dark:text-ink-100 focus:outline-none focus:ring-2 focus:ring-primary-400"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink-500 dark:text-ink-400">
                  Confirm new password
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className="mt-1.5 w-full h-12 px-3 rounded-xl bg-ink-100 dark:bg-ink-800 text-sm font-normal text-ink-900 dark:text-ink-100 focus:outline-none focus:ring-2 focus:ring-primary-400"
                  />
                </label>
                <Button block type="submit" disabled={submitting}>
                  {submitting ? 'Updating…' : 'Update password'}
                </Button>
              </form>
            </div>
          ) : passwordResetComplete ? (
            <div className="text-center">
              <h1 className="font-display font-extrabold text-2xl">Password updated</h1>
              <p role="status" className="text-sm text-ink-500 dark:text-ink-400 mt-2">
                Your new password is ready to use.
              </p>
              <Button block className="mt-5" onClick={() => setPasswordResetComplete(false)}>
                Continue
              </Button>
            </div>
          ) : user ? (
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-grad-brand-soft mx-auto mb-3 flex items-center justify-center text-primary-500">
                <UserRound size={25} />
              </div>
              <p className="font-display font-bold text-xl">{displayName ?? user.email}</p>
              <p className="text-sm text-ink-400 mt-1">{user.email}</p>
              {!user.email_confirmed_at && (
                <p className="text-sm text-warning-600 dark:text-warning-400 mt-3">
                  Confirm your email address to enable trading.
                </p>
              )}
              <Button block variant="outline" className="mt-5" leftIcon={<LogOut size={16} />} onClick={() => void logout()}>
                Sign out
              </Button>
            </div>
          ) : verificationPending ? (
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-grad-brand-soft mx-auto mb-3 flex items-center justify-center text-primary-500">
                <MailCheck size={25} />
              </div>
              <h1 className="font-display font-extrabold text-2xl">Check your email</h1>
              <p role="status" className="text-sm text-ink-500 dark:text-ink-400 mt-2">
                If an account can be created for <strong className="text-ink-700 dark:text-ink-200">{email}</strong>,
                check your inbox and spam folder for a verification link. If nothing arrives, request another email below.
              </p>
              <Button block className="mt-5" disabled={submitting} onClick={() => void resendVerificationEmail()}>
                {submitting ? 'Requesting…' : 'Resend verification email'}
              </Button>
              {resendMessage && <p role="status" className="mt-3 text-sm text-success-600">{resendMessage}</p>}
              <Button
                block
                variant="outline"
                className="mt-3"
                onClick={() => {
                  setVerificationPending(false);
                  setIsSignUp(false);
                  setMessage(null);
                  setResendMessage(null);
                }}
              >
                Return to sign in
              </Button>
            </div>
          ) : passwordResetRequestMode ? (
            <div>
              <h1 className="font-display font-extrabold text-2xl">Reset your password</h1>
              <p className="text-sm text-ink-500 dark:text-ink-400 mt-1 mb-5">
                Enter your email address and we’ll request a password reset link.
              </p>
              <form className="space-y-3.5" onSubmit={(event) => void submit(event)}>
                <label className="block text-xs font-semibold text-ink-500 dark:text-ink-400">
                  Email
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="mt-1.5 w-full h-12 px-3 rounded-xl bg-ink-100 dark:bg-ink-800 text-sm font-normal text-ink-900 dark:text-ink-100 focus:outline-none focus:ring-2 focus:ring-primary-400"
                  />
                </label>
                <Button block type="submit" disabled={submitting}>
                  {submitting ? 'Requesting…' : passwordResetRequested ? 'Send another reset link' : 'Send reset link'}
                </Button>
              </form>
              {passwordResetRequested && (
                <p role="status" className="mt-3 text-sm text-ink-500 dark:text-ink-400">
                  If an account exists for this address, a password reset email was requested. Check your inbox and spam folder.
                </p>
              )}
              <Button
                block
                variant="outline"
                className="mt-3"
                onClick={() => {
                  setPasswordResetRequestMode(false);
                  setPasswordResetRequested(false);
                  setFormError(null);
                }}
              >
                Return to sign in
              </Button>
            </div>
          ) : (
            <>
              <h1 className="font-display font-extrabold text-2xl">{isSignUp ? 'Create your account' : 'Welcome back'}</h1>
              <p className="text-sm text-ink-500 dark:text-ink-400 mt-1 mb-5">
                {isSignUp ? 'Sign up to trade and save your portfolio.' : 'Sign in to trade and view your portfolio.'}
              </p>
              <form className="space-y-3.5" onSubmit={(event) => void submit(event)}>
                <label className="block text-xs font-semibold text-ink-500 dark:text-ink-400">
                  Email
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="mt-1.5 w-full h-12 px-3 rounded-xl bg-ink-100 dark:bg-ink-800 text-sm font-normal text-ink-900 dark:text-ink-100 focus:outline-none focus:ring-2 focus:ring-primary-400"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink-500 dark:text-ink-400">
                  Password
                  <input
                    type="password"
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    minLength={6}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="mt-1.5 w-full h-12 px-3 rounded-xl bg-ink-100 dark:bg-ink-800 text-sm font-normal text-ink-900 dark:text-ink-100 focus:outline-none focus:ring-2 focus:ring-primary-400"
                  />
                </label>
                <Button block type="submit" disabled={submitting}>
                  {submitting ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
                </Button>
              </form>
              {!isSignUp && (
                <button
                  type="button"
                  onClick={() => {
                    setPasswordResetRequestMode(true);
                    setPasswordResetRequested(false);
                    setFormError(null);
                    setMessage(null);
                  }}
                  className="tap mt-3 w-full text-sm font-semibold text-primary-600 dark:text-primary-400"
                >
                  Forgot password?
                </button>
              )}
              <div className="relative my-4 text-center">
                <span className="relative z-10 bg-white dark:bg-ink-900 px-2 text-xs text-ink-400">or continue with</span>
                <span className="absolute inset-x-0 top-1/2 border-t border-ink-100 dark:border-ink-800" />
              </div>
              <Button block variant="outline" disabled={submitting} leftIcon={<Github size={16} />} onClick={() => void continueWithGitHub()}>
                Continue with GitHub
              </Button>
              <button
                type="button"
                onClick={() => {
                  setIsSignUp((value) => !value);
                  setVerificationPending(false);
                  setPasswordResetRequestMode(false);
                  setPasswordResetRequested(false);
                  setFormError(null);
                  setMessage(null);
                }}
                className="tap mt-4 w-full text-sm font-semibold text-primary-600 dark:text-primary-400"
              >
                {isSignUp ? 'Already have an account? Sign in' : 'New here? Create an account'}
              </button>
            </>
          )}
          {(formError || authError) && <p role="alert" className="mt-4 text-sm text-error-600">{formError ?? authError}</p>}
          {message && <p role="status" className="mt-4 text-sm text-success-600">{message}</p>}
        </div>
      </div>
    </Shell>
  );
}
