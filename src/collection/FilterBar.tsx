import type { ReactNode } from 'react'
import {
  ELEMENTS,
  ELEMENT_LABEL,
  RARITIES,
  RARITY_LABEL,
  ROLES,
  ROLE_LABEL,
  ROLE_SHORT,
} from './catalog'
import { FIELD, chip } from './styles'
import { hasActiveFilters, type Filters, type Status } from './filters'
import RoleIcon from './RoleIcon'

const label = 'mb-1.5 text-xs uppercase tracking-wider text-stone-500'

interface GroupProps<T extends string> {
  title: string
  options: { value: T; label: string; icon?: ReactNode; tooltip?: string }[]
  selected: T[]
  onChange: (selected: T[]) => void
}

// Boutons à sélection multiple : « Tout » efface le choix, chaque bouton s'ajoute ou se retire.
function MultiChips<T extends string>({ title, options, selected, onChange }: GroupProps<T>) {
  const toggle = (v: T) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v])
  return (
    <div role="group" aria-label={title}>
      <div className={label}>{title}</div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={selected.length === 0} className={chip(selected.length === 0)} onClick={() => onChange([])}>
          Tout
        </button>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={selected.includes(o.value)}
            aria-label={o.tooltip}
            title={o.tooltip}
            className={`${chip(selected.includes(o.value))} ${o.icon ? 'inline-flex items-center gap-1.5' : ''}`}
            onClick={() => toggle(o.value)}
          >
            {o.icon}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

interface Props {
  filters: Filters
  onChange: (filters: Filters) => void
  extra?: ReactNode // cellule supplémentaire (par exemple le filtre par boss de la page Héros)
  onReset: () => void
  extraActive?: boolean // un filtre de la cellule supplémentaire est actif
  // 'chips' : Tout / Possédés / Manquants ; 'checkbox' : une seule case « Seulement mes personnages »
  ownership?: 'chips' | 'checkbox'
}

export default function FilterBar({
  filters,
  onChange,
  extra,
  onReset,
  extraActive = false,
  ownership = 'chips',
}: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...filters, [key]: value })
  const statuses: { value: Status; label: string }[] = [
    { value: 'all', label: 'Tout' },
    { value: 'owned', label: 'Possédés' },
    { value: 'missing', label: 'Manquants' },
  ]

  return (
    <section aria-label="Filtres" className="mb-5">
      <div className="grid gap-x-8 gap-y-4 lg:grid-cols-[18rem_1fr_1fr]">
        <div>
          <div className={label}>Recherche</div>
          <input
            type="search"
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
            placeholder="Nom du héros"
            aria-label="Rechercher un héros"
            className={`${FIELD} w-full py-2 placeholder:text-stone-500`}
          />
        </div>

        <MultiChips
          title="Rareté"
          options={RARITIES.map((r) => ({ value: r, label: RARITY_LABEL[r] }))}
          selected={filters.rarities}
          onChange={(v) => set('rarities', v)}
        />

        <MultiChips
          title="Élément"
          options={ELEMENTS.map((el) => ({ value: el, label: ELEMENT_LABEL[el] }))}
          selected={filters.elements}
          onChange={(v) => set('elements', v)}
        />

        <MultiChips
          title="Classe"
          options={ROLES.map((r) => ({
            value: r,
            label: ROLE_SHORT[r],
            tooltip: ROLE_LABEL[r],
            icon: <RoleIcon role={r} />,
          }))}
          selected={filters.roles}
          onChange={(v) => set('roles', v)}
        />

        {ownership === 'checkbox' ? (
          <div>
            <div className={label} aria-hidden>
              &nbsp;
            </div>
            <label className="flex cursor-pointer items-center gap-2 py-1.5 text-sm text-stone-300">
              <input
                type="checkbox"
                checked={filters.status === 'owned'}
                onChange={(e) => set('status', e.target.checked ? 'owned' : 'all')}
                className="h-4 w-4 accent-amber-400"
              />
              Seulement mes personnages
            </label>
          </div>
        ) : (
          <div role="group" aria-label="Possession">
            <div className={label}>Possession</div>
            <div className="flex flex-wrap gap-1.5">
              {statuses.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={filters.status === s.value}
                  className={chip(filters.status === s.value)}
                  onClick={() => set('status', s.value)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {extra}
      </div>

      {(hasActiveFilters(filters) || extraActive) && (
        <button
          type="button"
          onClick={onReset}
          className="mt-3 text-sm text-amber-300 underline-offset-2 hover:underline"
        >
          Effacer les filtres
        </button>
      )}
    </section>
  )
}
