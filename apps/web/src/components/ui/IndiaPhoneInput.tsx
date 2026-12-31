'use client';

import { getIndianPhoneValidationError, normalizeIndianLocalDigits } from '@/lib/phone';

interface IndiaPhoneInputProps {
  id: string;
  value: string;
  onChange: (localDigits: string) => void;
  required?: boolean;
  disabled?: boolean;
  showValidationHint?: boolean;
}

export function IndiaPhoneInput({
  id,
  value,
  onChange,
  required = true,
  disabled = false,
  showValidationHint = false,
}: IndiaPhoneInputProps) {
  const validationError =
    value.length > 0 || showValidationHint ? getIndianPhoneValidationError(value) : null;
  const isInvalid = Boolean(validationError);

  return (
    <div>
      <div
        className={`mt-1.5 flex h-10 w-full overflow-hidden rounded-lg border bg-white transition-shadow focus-within:ring-2 ${
          isInvalid
            ? 'border-rose-300 focus-within:border-rose-500 focus-within:ring-rose-500/20'
            : 'border-slate-300 focus-within:border-brand-500 focus-within:ring-brand-500/20'
        }`}
      >
        <span
          aria-hidden="true"
          className="inline-flex shrink-0 items-center gap-1.5 border-r border-slate-200 bg-brand-50/70 px-3 text-sm font-semibold text-brand-900 select-none"
        >
          <span className="text-xs font-bold tracking-wide text-brand-700">IN</span>
          <span>+91</span>
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          required={required}
          disabled={disabled}
          maxLength={14}
          value={value}
          onChange={(event) => onChange(normalizeIndianLocalDigits(event.target.value))}
          placeholder="9876543210"
          aria-invalid={isInvalid}
          aria-describedby={validationError ? `${id}-error` : undefined}
          className="h-full w-full bg-transparent px-3 text-sm tabular-nums text-brand-900 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
        />
      </div>

      {validationError ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-medium text-rose-600">
          {validationError}
        </p>
      ) : (
        <p className="mt-1 text-xs text-slate-500">
          10-digit Indian mobile number (saved as +91{value || 'XXXXXXXXXX'}).
        </p>
      )}
    </div>
  );
}
