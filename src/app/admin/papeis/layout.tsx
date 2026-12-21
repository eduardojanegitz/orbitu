import type { ReactNode } from 'react'
import { guardSection } from '@/modules/staff/access'

/** A permissão vem antes do esqueleto: recusa é 404 de verdade (ADR 0041). */
export default async function SectionLayout({ children }: { children: ReactNode }) {
  await guardSection('manageRoles')
  return children
}
