import type { Element, Rarity } from './catalog'

// Classes Tailwind écrites en toutes lettres pour que le compilateur les détecte.
export const RARITY_FRAME: Record<Rarity, string> = {
  legendaire: 'border-amber-400',
  epique: 'border-fuchsia-500',
  rare: 'border-sky-400',
  peucommun: 'border-emerald-500',
  commun: 'border-stone-500',
}
export const RARITY_TEXT: Record<Rarity, string> = {
  legendaire: 'text-amber-300',
  epique: 'text-fuchsia-300',
  rare: 'text-sky-300',
  peucommun: 'text-emerald-300',
  commun: 'text-stone-300',
}
export const RARITY_BAR: Record<Rarity, string> = {
  legendaire: 'bg-amber-400',
  epique: 'bg-fuchsia-500',
  rare: 'bg-sky-400',
  peucommun: 'bg-emerald-500',
  commun: 'bg-stone-400',
}
export const ELEMENT_DOT: Record<Element, string> = {
  feu: 'bg-orange-500',
  terre: 'bg-yellow-700',
  eau: 'bg-sky-500',
  vent: 'bg-emerald-400',
  lumiere: 'bg-yellow-200',
  obscurite: 'bg-violet-600',
}
export const ELEMENT_GRADIENT: Record<Element, string> = {
  feu: 'from-orange-900/70',
  terre: 'from-yellow-900/70',
  eau: 'from-sky-900/70',
  vent: 'from-emerald-900/70',
  lumiere: 'from-amber-200/30',
  obscurite: 'from-violet-900/80',
}

export const chip = (active: boolean) =>
  `rounded-md px-3 py-1.5 text-sm transition-colors ${
    active
      ? 'bg-amber-400 font-medium text-stone-950'
      : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
  }`

export const FIELD =
  'rounded-md border border-stone-700 bg-stone-950 px-2 py-1.5 text-stone-100 focus:border-amber-400 focus:outline-none'
