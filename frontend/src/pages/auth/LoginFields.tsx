import { useState } from 'react';
import { Eye, EyeOff, Fingerprint, KeyRound, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { FormField } from '../../components/ui/FormField';
import type { Role } from '../../types/auth';

export function LoginFields({ role, errors }: { role: Role; errors: Record<string, string> }) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const passwordToggle = <button type="button" className="icon-button" aria-label={passwordVisible ? 'Hide password' : 'Show password'} aria-pressed={passwordVisible} onClick={() => setPasswordVisible((value) => !value)}>{passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}</button>;

  if (role === 'student') {
    return <>
      <FormField label="Full name" name="fullName" placeholder="Enter your full name" autoComplete="name" required maxLength={150} icon={<UserRound size={18} strokeWidth={1.6} />} error={errors.fullName} />
      <FormField label="LRN number" name="lrn" placeholder="Enter your LRN number" autoComplete="username" inputMode="numeric" required maxLength={30} icon={<Fingerprint size={18} strokeWidth={1.6} />} hint="Use the name and LRN registered by your school." error={errors.lrn} />
    </>;
  }
  if (role === 'admin') {
    return <>
      <FormField label="Email address" name="email" type="email" placeholder="you@school.edu" autoComplete="username" required maxLength={254} icon={<Mail size={18} strokeWidth={1.6} />} error={errors.email} />
      <FormField label="Password" name="password" type={passwordVisible ? 'text' : 'password'} placeholder="Enter your password" autoComplete="current-password" required maxLength={128} icon={<LockKeyhole size={18} strokeWidth={1.6} />} trailing={passwordToggle} error={errors.password} />
    </>;
  }
  return <>
    <FormField label="Secret key" name="secretKey" type="password" placeholder="Enter your secret key" autoComplete="off" required maxLength={256} icon={<KeyRound size={18} strokeWidth={1.6} />} error={errors.secretKey} />
    <FormField label="Secret password" name="secretPassword" type={passwordVisible ? 'text' : 'password'} placeholder="Enter your secret password" autoComplete="off" required maxLength={256} icon={<LockKeyhole size={18} strokeWidth={1.6} />} trailing={passwordToggle} error={errors.secretPassword} />
  </>;
}
