import type { ReactNode } from 'react'
import type { Role } from './catalog'

// Icônes de classe dessinées pour l'application (épée, arc, croix, bouclier).
const SHAPES: Record<Role, ReactNode> = {
  melee: (
    <>
      <path d="M19 5 L9.5 14.5" />
      <path d="M7 12 L12 17" />
      <path d="M9.5 14.5 L5 19" />
    </>
  ),
  ranged: (
    <>
      <path d="M7 4 C17 6 17 18 7 20" />
      <path d="M7 4 L7 20" />
      <path d="M3 12 L20 12" />
      <path d="M17 9 L20 12 L17 15" />
    </>
  ),
  support: (
    <>
      <path d="M12 5 L12 19" />
      <path d="M5 12 L19 12" />
    </>
  ),
  tank: <path d="M12 3 L19 6 V12 C19 16.5 16 19.5 12 21 C8 19.5 5 16.5 5 12 V6 Z" />,
}

interface Props {
  role: Role
  className?: string
}

export default function RoleIcon({ role, className = 'h-4 w-4' }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {SHAPES[role]}
    </svg>
  )
}
