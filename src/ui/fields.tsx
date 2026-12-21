import { useId, type ComponentProps, type ReactNode } from 'react'

type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string
  hint?: string
  error?: string
  /** Ação ao lado do rótulo, como mostrar a senha. */
  action?: ReactNode
  /** Texto longo. */
  multiline?: boolean
}

export function TextField({ label, hint, error, action, multiline, ...props }: TextFieldProps) {
  const id = useId()
  const Control = (multiline ? 'textarea' : 'input') as 'input'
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
      <Control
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

type SelectFieldProps = Omit<ComponentProps<'select'>, 'id'> & {
  label: string
  /** A escolha já vale e o resultado está a caminho. */
  busy?: boolean
  /** Só onde o valor mostrado já diz o que é, como o nome do universo no lugar do título. */
  hideLabel?: boolean
}

/** Lista nativa, com o rótulo ao lado. */
export function SelectField({ label, busy, hideLabel, ...props }: SelectFieldProps) {
  const id = useId()
  return (
    <div className="field flex max-w-full shrink-0 flex-wrap items-center gap-3">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'wrap-normal'}>
        {label}
      </label>
      <select
        id={id}
        aria-busy={busy || undefined}
        {...props}
        // Opção longa não empurra a tela. Sem rótulo visível, a lista ocupa o espaço que recebe.
        className={`max-w-full min-w-0 ${hideLabel ? 'w-full' : ''} ${props.className ?? ''}`}
      />
      {busy && <span className="link-pending" data-pending aria-hidden="true" />}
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

type RadioGroupProps = {
  name: string
  label: string
  options: readonly { value: string; label: string }[]
  error?: string
}

export function RadioGroup({ name, label, options, error }: RadioGroupProps) {
  const id = useId()
  return (
    <fieldset aria-describedby={`${id}-error`}>
      <legend className="mb-1 font-bold">{label}</legend>
      <div className="grid gap-x-6 sm:grid-cols-2">
        {options.map((option) => (
          <label key={option.value} className="choice">
            <input className="radio" type="radio" name={name} value={option.value} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <span id={`${id}-error`} className={error ? 'error' : undefined} aria-live="polite">
        {error}
      </span>
    </fieldset>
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
