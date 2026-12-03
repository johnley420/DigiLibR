import { ArrowLeft, ArrowRight, Info, LockKeyhole, UserRound } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { LoginFields } from './LoginFields';
import { useLoginForm } from '../../hooks/useLoginForm';
import { useAuth } from '../../hooks/useAuth';
import type { Role } from '../../types/auth';

export function LoginForm({ role, action }: { role: Role; action: string }) {
  const { status, authenticationAvailable } = useAuth();
  const { verification, loading, fields, error, submit, restart } = useLoginForm(role);
  const available = authenticationAvailable && status !== 'loading' && status !== 'error';
  return <>
    {role !== 'student' && <ol aria-label="Sign-in steps" className="mt-6 flex flex-wrap items-center gap-3 text-[10px]">
      <li className="flex items-center gap-1.5 font-semibold text-green"><span className="grid size-5 place-items-center rounded-full bg-green text-white">1</span>Credentials</li>
      <li aria-hidden="true" className="h-px w-5 bg-line" />
      <li aria-current={verification ? 'step' : undefined} className="flex items-center gap-1.5 text-green"><span className={`grid size-5 place-items-center rounded-full ${verification ? 'bg-green text-white' : 'border border-line'}`}>2</span>{role === 'admin' ? 'Identity check' : 'Verification code'}</li>
    </ol>}
    <form className="mt-7 space-y-5" onSubmit={(event) => { void submit(event); }} noValidate aria-label={`${role} sign-in`}>
      <fieldset disabled={loading} className="min-w-0 space-y-5">
        {verification ? <div key="verification" className="space-y-5">
          <p className="text-xs leading-6 text-muted">{role === 'admin' ? 'Confirm your identity by entering the full name registered to your Admin account.' : 'Enter the 6-digit verification code configured for your Super Admin account.'}</p>
          {role === 'admin'
            ? <FormField autoFocus label="Full name" name="fullName" autoComplete="name" maxLength={150} required placeholder="Enter your registered full name" icon={<UserRound size={18} />} error={fields.fullName} />
            : <FormField autoFocus label="Verification code" name="code" autoComplete="one-time-code" inputMode="numeric" maxLength={6} minLength={6} required placeholder="Enter 6-digit code" icon={<LockKeyhole size={18} />} error={fields.code} />}
          <p className="text-[11px] text-muted">Verification remains available until you finish this sign-in or start again.</p>
        </div> : <LoginFields key="credentials" role={role} errors={fields} />}
      </fieldset>
      {error && <p role="alert" className="rounded-lg border border-danger/20 bg-red-50 p-3 text-xs leading-6 text-danger">{error}</p>}
      <Button className="mt-2 w-full justify-between px-4" disabled={!available} loading={loading} type="submit">
        {loading ? 'Verifying your details…' : verification ? 'Verify and sign in' : action}<ArrowRight size={17} />
      </Button>
      {verification && <Button variant="ghost" className="w-full" disabled={loading} onClick={() => { void restart(); }}><ArrowLeft size={14} />Start again</Button>}
    </form>
    {!available && <div className="mt-4 flex items-start gap-2 rounded-lg bg-cream/40 px-3 py-2.5 text-[11px] leading-6 text-[#77613b]">
      <Info size={14} className="mt-1 shrink-0" /><p>{status === 'loading' ? 'Preparing your secure sign-in…' : status === 'error' ? 'Unable to reach the sign-in service. Use Retry below to reconnect.' : 'Server authentication setup is required. Contact your system administrator.'}</p>
    </div>}
  </>;
}
