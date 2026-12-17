import { useId, type ComponentProps, type ReactNode } from 'react'

type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string
  hint?: string
  error?: string
  /** Ação ao lado do rótulo, como mostrar a senha. */
  action?: ReactNode
}

export function TextField({ label, hint, error, action, ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div className="field">
      {action ? (
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={id}>{label}</label>
          {action}
        </div>
      ) : (
        <label htmlFor={id}>{label}</label>
      )}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${hint ? `${id}-hint ` : ''}${id}-error`}
        {...props}
      />
      {hint && (
        <span className="hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {/* Sempre presente: leitores de tela só anunciam mudanças em regiões que já existem. */}
      <span id={`${id}-error`} className={error ? 'error' : undefined} aria-live="polite">
        {error}
      </span>
    </div>
  )
}

type CheckboxProps = Omit<ComponentProps<'input'>, 'id' | 'type'> & {
  children: ReactNode
  error?: string
}

export function Checkbox({ children, error, ...props }: CheckboxProps) {
  const id = useId()
  return (
    <div>
      <label className="choice">
        <input
          className="check"
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-error`}
          {...props}
        />
        <span>{children}</span>
      </label>
      <span id={`${id}-error`} className={error ? 'error' : undefined} aria-live="polite">
        {error}
      </span>
    </div>
  )
}

type SwitchProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

export function Switch({ label, checked, onChange, disabled }: SwitchProps) {
  return (
    <label className="choice">
      <input
        className="switch"
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  )
}

type SegmentedControlProps<T extends string> = {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string>(props: SegmentedControlProps<T>) {
  const name = useId()
  return (
    <div className="segmented" role="radiogroup" aria-label={props.label}>
      {props.options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            checked={option.value === props.value}
            onChange={() => props.onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  )
}
