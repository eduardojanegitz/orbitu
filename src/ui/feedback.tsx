'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useTranslations } from 'next-intl'
import { Button } from './button'

type NoticeProps = { tone: 'danger' | 'success'; title: string; children: ReactNode }

export const Notice = ({ tone, title, children }: NoticeProps) => (
  <div className={`notice notice-${tone}`}>
    <b>{title}</b>
    <br />
    {children}
  </div>
)

type SkeletonProps = { label: string }

export const Skeleton = ({ label }: SkeletonProps) => (
  <div className="skeleton" role="status" aria-label={label}>
    <i>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeDasharray="5 7"
        />
        <circle cx="24" cy="7" r="6" fill="currentColor" />
      </svg>
    </i>
    <i style={{ width: '80%' }} />
    <i style={{ width: '55%' }} />
  </div>
)

type ToastAction = { label: string; onClick: () => void }
type ShowToast = (text: string, action?: ToastAction) => void

const ToastContext = createContext<ShowToast | null>(null)
const TOAST_MS = 8000

export function useToast() {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast precisa estar dentro de ToastProvider')
  return show
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('common')
  const [toast, setToast] = useState<{ id: number; text: string; action?: ToastAction } | null>(
    null,
  )
  const show = useCallback<ShowToast>(
    (text, action) => setToast((last) => ({ id: (last?.id ?? 0) + 1, text, action })),
    [],
  )

  useEffect(() => {
    // Com uma ação, espera a pessoa decidir.
    if (!toast || toast.action) return
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-region" role="status">
        {toast && (
          <div className="toast" key={toast.id}>
            <span>{toast.text}</span>
            {toast.action && <Button onClick={toast.action.onClick}>{toast.action.label}</Button>}
            <Button onClick={() => setToast(null)}>{t('close')}</Button>
          </div>
        )}
      </div>
    </ToastContext>
  )
}

type DialogProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  actions: ReactNode
}

/** O elemento nativo já prende o foco, fecha com Esc e devolve o foco a quem abriu. */
export function Dialog({ open, title, onClose, children, actions }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog?.open) dialog?.showModal()
    if (!open && dialog?.open) dialog.close()
  }, [open])
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onClose={onClose}>
      <h3>{title}</h3>
      {children}
      <div className="actions">{actions}</div>
    </dialog>
  )
}
