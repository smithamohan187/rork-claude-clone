import { useState, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { requestPasswordReset } from '@/api/services/authService';

// Logic for the Forgot Password screen: check the email, ask for a code, move to the next step.
export function useForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  // Store the email in lower case and clear any old error.
  const onEmailChange = useCallback((text: string) => {
    setEmail(text.toLowerCase());
    setError('');
  }, []);

  // Request the code, then open the screen where it is entered.
  const handleSubmit = useCallback(async () => {
    if (sending) return;
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setSending(true);
    try {
      await requestPasswordReset(trimmed);
      router.replace({ pathname: '/password-reset-sent', params: { email: trimmed } } as never);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not send the code. Please try again.');
    } finally {
      setSending(false);
    }
  }, [email, sending, router]);

  return { email, error, sending, onEmailChange, handleSubmit };
}
