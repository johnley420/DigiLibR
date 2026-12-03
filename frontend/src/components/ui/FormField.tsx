import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  trailing?: ReactNode;
}

export function FormField({ label, hint, error, icon, trailing, className, id, ...props }: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const descriptionId = `${fieldId}-description`;
  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className="block text-sm font-semibold text-ink">{label}</label>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted" aria-hidden="true">{icon}</span>}
        <input id={fieldId} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? descriptionId : undefined}
          className={cn('field-input', icon && 'pl-11', trailing && 'pr-12', error && 'border-danger', className)} {...props} />
        {trailing && <span className="absolute inset-y-0 right-2 flex items-center">{trailing}</span>}
      </div>
      {(error || hint) && <p id={descriptionId} className={cn('text-xs leading-relaxed', error ? 'text-danger' : 'text-muted')} role={error ? 'alert' : undefined}>{error || hint}</p>}
    </div>
  );
}
