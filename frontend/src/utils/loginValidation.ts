import type { Role } from '../types/auth';

export function validateLogin(role: Role, verification: boolean, values: Record<string, string>): Record<string, string> {
  const errors: Record<string, string> = {};
  const required = (key: string, label: string) => { if (!values[key]?.trim()) errors[key] = `${label} is required.`; };
  if (role === 'student' || (role === 'admin' && verification)) {
    required('fullName', 'Full name');
    if ((values.fullName?.length ?? 0) > 150) errors.fullName = 'Full name must not exceed 150 characters.';
  }
  if (role === 'student') {
    required('lrn', 'LRN');
    if (values.lrn && !/^[0-9]{1,30}$/.test(values.lrn)) errors.lrn = 'Enter the exact LRN using digits only, without spaces.';
  } else if (!verification && role === 'admin') {
    required('email', 'Email address'); required('password', 'Password');
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Please enter a valid email address.';
    if (new TextEncoder().encode(values.password ?? '').length > 72) errors.password = 'Password must not exceed 72 UTF-8 bytes.';
  } else if (!verification) {
    required('secretKey', 'Secret key'); required('secretPassword', 'Secret password');
  } else if (role === 'superadmin' && !/^[0-9]{6}$/.test(values.code ?? '')) {
    errors.code = 'Enter the 6-digit verification code.';
  }
  return errors;
}
