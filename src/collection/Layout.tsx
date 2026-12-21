import type { ReactNode } from 'react'

export type Page = 'heroes' | 'bosses' | 'pity' | 'chase'

interface Props {
  page: Page
  onNavigate: (page: Page) => void
  ownedCount: number
  bossCount: number
  pityCount: number
  chaseCount: number
  children: ReactNode
}

// Menu latéral commun à toutes les pages.
export default function Layout({ page, onNavigate, ownedCount, bossCount, pityCount, chaseCount, children }: Props) {
  const item = (id: Page, label: string, count: number) => (
    <button
      type="button"
      onClick={() => onNavigate(id)}
      aria-current={page === id ? 'page' : undefined}
      className={`flex w-full items-center justify-between rounded-md border-l-2 px-3 py-2 text-left ${
        page === id
          ? 'border-amber-400 bg-stone-900'
          : 'border-transparent text-stone-300 hover:bg-stone-900/60'
      }`}
    >
      {label}
      <span className="text-sm text-stone-400">{count}</span>
    </button>
  )

  return (
    <div className="flex min-h-screen bg-stone-950 text-stone-100">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-stone-800 px-3 py-5 md:flex">
        <div className="mb-6 px-2">
          <div className="font-serif text-lg leading-tight">Invokers Companion</div>
          <div className="mt-0.5 text-xs text-stone-500">Ma collection</div>
        </div>
        <nav aria-label="Navigation" className="space-y-1">
          {item('heroes', 'Héros', ownedCount)}
          {item('bosses', 'Boss', bossCount)}
          {item('pity', 'Invocations', pityCount)}
          {item('chase', 'Poursuite', chaseCount)}
        </nav>
        <div className="mt-auto flex items-center gap-2 px-2 text-xs text-stone-500">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
          Données enregistrées sur cet ordinateur
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-6 py-6">{children}</main>
    </div>
  )
}
