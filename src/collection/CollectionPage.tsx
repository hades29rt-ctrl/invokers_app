import { useMemo, useRef, useState } from 'react'
import { CATALOG, RARITIES, RARITY_LABEL, ROLES, type Rarity, type Role } from './catalog'
import type { Collection, Entry } from './useCollection'
import { FIELD, RARITY_BAR, RARITY_TEXT, chip } from './styles'
import BossFilter, { type BossMode } from './BossFilter'
import FilterBar from './FilterBar'
import { NO_FILTERS, matches, type Filters } from './filters'
import HeroCard from './HeroCard'
import HeroEditor from './HeroEditor'

type Sort = 'rarity' | 'name' | 'level' | 'stars' | 'role'

const EMPTY: Entry = { owned: false, stars: 0, level: 0, awakening: 0, bosses: [], bossesEdited: false, relics: {} }

const label = 'mb-1.5 text-xs uppercase tracking-wider text-stone-500'

export default function CollectionPage({ collection }: { collection: Collection }) {
  const { state, update, exportJson, importJson, reset, topN, setTopN, tagsFor } = collection
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [sort, setSort] = useState<Sort>('rarity')
  const [bossFilter, setBossFilter] = useState<string[]>([])
  const [bossMode, setBossMode] = useState<BossMode>('any')
  const [openName, setOpenName] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const stats = useMemo(() => {
    const byRarity = Object.fromEntries(
      RARITIES.map((r) => [r, { owned: 0, total: 0 }]),
    ) as Record<Rarity, { owned: number; total: number }>
    for (const c of CATALOG) {
      byRarity[c.rarity].total++
      if (state[c.name]?.owned) byRarity[c.rarity].owned++
    }
    const owned = RARITIES.reduce((sum, r) => sum + byRarity[r].owned, 0)
    return { byRarity, owned, total: CATALOG.length }
  }, [state])

  const list = useMemo(() => {
    const wanted = new Set(bossFilter)
    const filtered = CATALOG.filter((c) => {
      const e = state[c.name] ?? EMPTY
      if (!matches(c, e, filters)) return false
      if (wanted.size > 0) {
        const has = tagsFor(c.name).filter((id) => wanted.has(id)).length
        if (bossMode === 'any' ? has === 0 : has < wanted.size) return false
      }
      return true
    })
    const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'fr')
    const get = (name: string) => state[name] ?? EMPTY
    if (sort === 'name') filtered.sort(byName)
    if (sort === 'role') {
      // Tank, mêlée, distance, soutien ; à classe égale, on garde l'ordre rareté puis nom.
      const rank = (r?: Role) => (r ? ROLES.indexOf(r) : ROLES.length)
      filtered.sort((a, b) => rank(a.role) - rank(b.role))
    }
    if (sort === 'level') {
      filtered.sort((a, b) => get(b.name).level - get(a.name).level || byName(a, b))
    }
    if (sort === 'stars') {
      filtered.sort(
        (a, b) =>
          get(b.name).stars - get(a.name).stars ||
          get(b.name).awakening - get(a.name).awakening ||
          byName(a, b),
      )
    }
    return filtered // tri « rareté » = ordre du catalogue
  }, [state, tagsFor, filters, sort, bossFilter, bossMode])

  const opened = openName ? CATALOG.find((c) => c.name === openName) : undefined

  function handleExport() {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'collection-invokers.json'
    a.click()
    URL.revokeObjectURL(url)
    setMessage('Collection exportée dans collection-invokers.json.')
  }

  async function handleImport(file: File | undefined) {
    if (!file) return
    if (!window.confirm('Remplacer ta collection actuelle par le contenu de ce fichier ?')) {
      if (fileInput.current) fileInput.current.value = ''
      return
    }
    const result = importJson(await file.text())
    setMessage(
      result.ok
        ? `Collection importée : ${result.count} personnages.`
        : (result.error ?? 'Import impossible.'),
    )
    if (fileInput.current) fileInput.current.value = ''
  }

  function handleReset() {
    if (
      window.confirm(
        'Effacer toute ta collection, y compris les spécificités de boss ? Cette action est définitive.',
      )
    ) {
      reset()
      setOpenName(null)
      setMessage('Collection effacée.')
    }
  }

  return (
    <>
      <div>
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-stone-500">
              {stats.owned} sur {stats.total}
            </p>
            <h1 className="font-serif text-3xl">Héros</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleExport} className={chip(false)}>
              Exporter
            </button>
            <button type="button" onClick={() => fileInput.current?.click()} className={chip(false)}>
              Importer
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-md bg-stone-800 px-3 py-1.5 text-sm text-red-300 hover:bg-stone-700"
            >
              Tout effacer
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void handleImport(e.target.files?.[0])}
            />
          </div>
        </header>

        <p role="status" className="mb-3 min-h-5 text-sm text-stone-400">
          {message}
        </p>

        <section
          aria-label="Progression par rareté"
          className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-px overflow-hidden rounded-lg border border-stone-800 bg-stone-800"
        >
          {RARITIES.map((r) => {
            const { owned, total } = stats.byRarity[r]
            const pct = total ? Math.round((owned / total) * 100) : 0
            return (
              <div key={r} className="bg-stone-900 p-4">
                <div className="flex items-baseline justify-between">
                  <span className={`font-medium ${RARITY_TEXT[r]}`}>{RARITY_LABEL[r]}</span>
                  <span className="text-sm text-stone-400">
                    {owned} / {total}
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-stone-800">
                  <div className={`h-1.5 rounded-full ${RARITY_BAR[r]}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </section>

        <FilterBar
          filters={filters}
          onChange={setFilters}
          extraActive={bossFilter.length > 0}
          onReset={() => {
            setFilters(NO_FILTERS)
            setBossFilter([])
          }}
          extra={
            <div>
              <div className={label}>Spécificité de boss</div>
              <BossFilter
                selected={bossFilter}
                mode={bossMode}
                onChange={setBossFilter}
                onModeChange={setBossMode}
                topN={topN}
                onTopNChange={setTopN}
              />
            </div>
          }
        />

        <div className="mb-3 flex items-center justify-between gap-4 text-sm text-stone-400">
          <p>
            {list.length} héros affiché{list.length > 1 ? 's' : ''}
          </p>
          <label className="flex items-center gap-2">
            Trier par
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className={`${FIELD} w-40`}
            >
              <option value="rarity">Rareté</option>
              <option value="name">Nom</option>
              <option value="level">Niveau</option>
              <option value="stars">Étoiles</option>
              <option value="role">Classe</option>
            </select>
          </label>
        </div>

        {list.length === 0 ? (
          <p className="rounded-lg border border-stone-800 bg-stone-900/60 p-8 text-center text-stone-400">
            Aucun héros ne correspond à ces filtres. Élargis ta recherche ou retire un filtre.
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
            {list.map((c) => (
              <li key={c.name}>
                <HeroCard
                  character={c}
                  entry={state[c.name] ?? EMPTY}
                  bossCount={tagsFor(c.name).length}
                  onOpen={() => setOpenName(c.name)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {opened && (
        <HeroEditor
          character={opened}
          entry={state[opened.name] ?? EMPTY}
          tags={tagsFor(opened.name)}
          topN={topN}
          onChange={(patch) => update(opened.name, patch)}
          onClose={() => setOpenName(null)}
        />
      )}
    </>
  )
}
