import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import messages from '@/i18n/messages/pt-BR.json'
import { Button, VoteButton } from '@/ui/button'
import { ToastProvider, useToast } from '@/ui/feedback'
import { SegmentedControl, TextField } from '@/ui/fields'
import { Mascot } from '@/ui/mascots/mascot'

const wrapper = ({ children }: { children: ReactNode }) => (
  <NextIntlClientProvider locale="pt-BR" messages={messages}>
    {children}
  </NextIntlClientProvider>
)

describe('Button', () => {
  it('ignora toques enquanto está ocupado, sem perder o foco', async () => {
    const onClick = vi.fn()
    const { rerender } = render(<Button onClick={onClick}>Criar</Button>)
    const button = screen.getByRole('button')
    await userEvent.click(button)
    rerender(
      <Button busy onClick={onClick}>
        Criar
      </Button>,
    )
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(button)
  })
})

it('botão de voto tem nome acessível', () => {
  render(<VoteButton choice="maybe" label="Talvez" />)
  expect(screen.getByRole('button', { name: 'Talvez' })).toBeTruthy()
})

it('campo liga o erro à entrada', () => {
  render(<TextField label="Código" hint="Como ORB" error="Incompleto" />)
  const input = screen.getByLabelText('Código')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  const described = input.getAttribute('aria-describedby')!.split(' ')
  expect(described.map((id) => document.getElementById(id)?.textContent)).toEqual([
    'Como ORB',
    'Incompleto',
  ])
})

it('seleção segmentada informa a nova opção', async () => {
  const onChange = vi.fn()
  const options = [
    { value: 'day', label: 'Day' },
    { value: 'night', label: 'Night' },
  ] as const
  render(<SegmentedControl label="Tema" options={options} value="day" onChange={onChange} />)
  await userEvent.click(screen.getByRole('radio', { name: 'Night' }))
  expect(onChange).toHaveBeenCalledWith('night')
})

it('toast aparece na região anunciada e pode ser fechado', async () => {
  const Trigger = () => {
    const toast = useToast()
    return <Button onClick={() => toast('Código copiado.')}>Copiar</Button>
  }
  render(
    <ToastProvider>
      <Trigger />
    </ToastProvider>,
    { wrapper },
  )
  await userEvent.click(screen.getByRole('button', { name: 'Copiar' }))
  expect(screen.getByRole('status').textContent).toContain('Código copiado.')
  await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
  expect(screen.getByRole('status').textContent).toBe('')
})

it('mascote descreve a nova pose e muda o desenho', () => {
  const { rerender } = render(<Mascot kind="planet" />, { wrapper })
  const mascot = screen.getByRole('img', { name: 'Planeta Giro, à espera' })
  const hand = () => mascot.querySelector('[data-p=handL]')!.getAttribute('transform')
  const before = hand()
  rerender(<Mascot kind="planet" pose="match" />)
  expect(screen.getByRole('img', { name: 'Planeta Giro, comemoração' })).toBe(mascot)
  expect(hand()).not.toBe(before)
})
