import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { authService } from '../services/authService';
import { getApiErrorDetails, getApiErrorMessage } from '../services/api';
import { validateLogin } from '../utils/loginValidation';
import { useAuth } from './useAuth';
import type { Role } from '../types/auth';

export function useLoginForm(role: Role) {
  const { acceptSession, refresh } = useAuth();
  const [verification, setVerification] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const validation = validateLogin(role, verification, values);
    setFields(validation); setError(null);
    const firstError = Object.keys(validation)[0];
    if (firstError) { (form.elements.namedItem(firstError) as HTMLInputElement | null)?.focus(); return; }
    setLoading(true);
    try {
      if (role === 'student') {
        const session = await authService.loginStudent(values);
        form.reset(); acceptSession(session); toast.success('Welcome to your research library.');
      } else if (verification) {
        const session = await authService.verify(role, values);
        form.reset(); acceptSession(session); toast.success('Identity verified. Welcome back.');
      } else {
        await authService.beginVerification(role, values);
        form.reset(); setVerification(true);
      }
    } catch (failure) {
      const details = getApiErrorDetails(failure);
      setFields(details.fields); setError(getApiErrorMessage(failure));
      if (details.code === 'CHALLENGE_INVALID') { setVerification(false); form.reset(); }
      if (details.code === 'CSRF_INVALID' || details.code === 'ALREADY_AUTHENTICATED') {
        await refresh();
        if (details.code === 'CSRF_INVALID') setError('Your security token was refreshed. Please try again.');
      }
    } finally { setLoading(false); }
  }

  async function restart() {
    setLoading(true); setError(null);
    try {
      await authService.cancelVerification();
      setVerification(false); setFields({});
    } catch (failure) { setError(getApiErrorMessage(failure)); await refresh(); }
    finally { setLoading(false); }
  }

  return { verification, loading, fields, error, submit, restart };
}
