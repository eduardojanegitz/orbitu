import type { ComponentType } from 'react'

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

/** Mostra em qual órbita a pessoa está, para ninguém votar na órbita errada. */
export function OrbitChip({ label, names }: { label: string; names: [string, string] }) {
  // Pelo caractere visível, para nomes que começam com emoji ou acento composto.
  const [mine, other] = names.map((name) => [...new Intl.Segmenter().segment(name)][0]?.segment)
  return (
    <div className="orbit-chip">
      <span className="bodies" aria-hidden="true">
        <i>{mine}</i>
        <i>{other}</i>
      </span>
      {label}
    </div>
  )
}
