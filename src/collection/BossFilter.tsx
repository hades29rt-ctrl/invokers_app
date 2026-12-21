import { useEffect, useRef, useState } from 'react'
import { BOSS_BY_ID, BOSS_GROUPS } from './catalog'
import { chip, FIELD } from './styles'
import { AUTO_TOP_CHOICES } from './useCollection'

export type BossMode = 'any' | 'all'

interface Props {
  selected: string[]
  mode: BossMode
  onChange: (selected: string[]) => void
  onModeChange: (mode: BossMode) => void
  topN: number
  onTopNChange: (n: number) => void
}

// Filtre multiple par boss : une fenêtre à cocher, regroupée par catégorie.
export default function BossFilter({ selected, mode, onChange, onModeChange, topN, onTopNChange }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-md border border-stone-700 bg-stone-900 px-3 py-1.5 text-sm hover:bg-stone-800"
      >
        {selected.length === 0 ? 'Tous les boss' : `${selected.length} boss choisi${selected.length > 1 ? 's' : ''}`}
        <span className="ml-2 text-stone-500" aria-hidden>
          ▾
        </span>
      </button>

      {selected.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selected.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              aria-label={`Retirer le boss ${BOSS_BY_ID.get(id)?.name ?? id}`}
              className="rounded bg-amber-400/15 px-2 py-0.5 text-xs text-amber-200 hover:bg-amber-400/25"
            >
              {BOSS_BY_ID.get(id)?.name ?? id} ×
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute left-0 z-20 mt-2 max-h-[28rem] w-80 overflow-y-auto rounded-lg border border-stone-700 bg-stone-900 p-3 shadow-xl">
          <div className="mb-3 flex items-center gap-2">
            <button type="button" className={chip(mode === 'any')} onClick={() => onModeChange('any')}>
              Au moins un
            </button>
            <button type="button" className={chip(mode === 'all')} onClick={() => onModeChange('all')}>
              Tous
            </button>
            <button
              type="button"
              onClick={() => onChange([])}
              disabled={selected.length === 0}
              className="ml-auto text-sm text-stone-400 underline-offset-2 hover:underline disabled:opacity-40"
            >
              Effacer
            </button>
          </div>

          <label className="mb-3 flex items-center justify-between gap-2 text-sm text-stone-400">
            Boss retenus d'après le classement
            <select
              value={topN}
              onChange={(e) => onTopNChange(Number(e.target.value))}
              className={`${FIELD} w-24`}
            >
              {AUTO_TOP_CHOICES.map((n) => (
                <option key={n} value={n}>
                  Top {n}
                </option>
              ))}
            </select>
          </label>

          {BOSS_GROUPS.map((g) => (
            <fieldset key={g.id} className="mb-3 last:mb-0">
              <legend className="mb-1 text-xs uppercase tracking-wider text-stone-500">{g.label}</legend>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {g.bosses.map((b) => (
                  <label key={b.id} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selected.includes(b.id)}
                      onChange={() => toggle(b.id)}
                      className="h-4 w-4 accent-amber-400"
                    />
                    {b.name}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  )
}
