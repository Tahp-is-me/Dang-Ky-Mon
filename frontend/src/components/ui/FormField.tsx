import type { ReactNode } from 'react'

interface FormFieldProps {
  label: string
  required?: boolean
  error?: string
  hint?: string
  children: ReactNode
}

// Một ô form: nhãn, dấu * cho trường bắt buộc, lỗi ngay dưới ô.
export default function FormField({ label, required, error, hint, children }: FormFieldProps) {
  return (
    <div className="form-field">
      <label>
        {label}
        {required && <span className="req"> *</span>}
      </label>
      {children}
      {hint && !error && <small className="field-hint">{hint}</small>}
      {error && <small className="field-error">{error}</small>}
    </div>
  )
}
