import type { ComponentType } from 'react'
import { Avatar } from './avatar'

export type NavItem<T extends string> = { id: T; label: string; icon: ComponentType }

type NavBarProps<T extends string> = {
  label: string
  items: readonly NavItem<T>[]
  current: T
  onSelect: (id: T) => void
}

export function NavBar<T extends string>({ label, items, current, onSelect }: NavBarProps<T>) {
  return (
    <nav className="nav" aria-label={label}>
      {items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-current={id === current ? 'page' : undefined}
          onClick={() => onSelect(id)}
        >
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  )
}

type Person = { name: string; avatar: string | null }

/** Mostra em qual órbita a pessoa está, para ninguém votar na órbita errada. */
export const OrbitChip = ({ label, people }: { label: string; people: [Person, Person] }) => (
  <div className="orbit-chip">
    <span className="bodies">
      {people.map((person, index) => (
        <Avatar key={index} {...person} />
      ))}
    </span>
    <span className="label">{label}</span>
  </div>
)
