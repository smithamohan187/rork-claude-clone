import { useState, useCallback, useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { requestPasswordReset, resetPassword } from '@/api/services/authService';

// Matches the backend's minimum wait between two codes.
const RESEND_WAIT_SECONDS = 60;

// Same password rules as the backend resetPasswordSchema.
function passwordProblem(password: string): string {
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter';
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must contain at least one special character';
  return '';
}

// Logic for the "enter your code and a new password" screen.
export function useResetPassword() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = (params.email ?? '').toString();

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [done, setDone] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_WAIT_SECONDS);

  // Count down until "Resend code" becomes available.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const codeError = submitted && code.length !== 6 ? 'Enter the 6-digit code' : '';
  const passwordError = submitted ? passwordProblem(password) : '';
  const confirmError = submitted && confirmPassword !== password ? 'Passwords do not match' : '';

  // Keep only digits in the code box.
  const onCodeChange = useCallback((text: string) => {
    setCode(text.replace(/\D/g, '').slice(0, 6));
    setError('');
  }, []);

  const onPasswordChange = useCallback((text: string) => {
    setPassword(text);
    setError('');
  }, []);

  const onConfirmChange = useCallback((text: string) => {
    setConfirmPassword(text);
    setError('');
  }, []);

  const toggleShowPassword = useCallback(() => setShowPassword((shown) => !shown), []);

  // Send the code and new password to the backend.
  const handleSubmit = useCallback(async () => {
    if (saving) return;
    setSubmitted(true);
    setError('');
    setNotice('');
    if (code.length !== 6 || passwordProblem(password) || confirmPassword !== password) return;

    setSaving(true);
    try {
      await resetPassword({ email, code, newPassword: password });
      setPassword('');
      setConfirmPassword('');
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not reset your password. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [saving, code, password, confirmPassword, email]);

  // Ask for a fresh code.
  const handleResend = useCallback(async () => {
    if (secondsLeft > 0 || resending) return;
    setError('');
    setNotice('');
    setResending(true);
    try {
      await requestPasswordReset(email);
      setCode('');
      setSubmitted(false);
      setSecondsLeft(RESEND_WAIT_SECONDS);
      setNotice('If an account exists for this email, a new code is on its way.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not send the code. Please try again.');
    } finally {
      setResending(false);
    }
  }, [secondsLeft, resending, email]);

  const goToSignIn = useCallback(() => {
    router.replace('/(auth)/sign-in' as never);
  }, [router]);

  return {
    email,
    code, onCodeChange, codeError,
    password, onPasswordChange, passwordError,
    confirmPassword, onConfirmChange, confirmError,
    showPassword, toggleShowPassword,
    saving, handleSubmit,
    resending, secondsLeft, handleResend,
    error, notice, done,
    goToSignIn,
  };
}
