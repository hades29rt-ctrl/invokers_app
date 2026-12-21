import { useMemo, useState } from 'react'
import {
  BOSS_BY_ID,
  BOSS_GROUPS,
  BOSS_IS_RANKED,
  BOSS_RANKING,
  BOSS_RANK_SOURCE,
  BOSS_TIER_OF,
  CATALOG,
  type Character,
} from './catalog'
import type { Collection, Entry } from './useCollection'
import { FIELD, chip } from './styles'
import FilterBar from './FilterBar'
import { NO_FILTERS, matches, type Filters } from './filters'
import HeroCard from './HeroCard'
import HeroEditor from './HeroEditor'
import { toleranceSetsForBoss } from './relicSets'

const EMPTY: Entry = { owned: false, stars: 0, level: 0, awakening: 0, bosses: [], bossesEdited: false, relics: {} }
const TOP_CHOICES = [10, 20, 30, 50, 100, 0] // 0 = tous
const TEAM_SIZE = 5
const BY_NAME = new Map(CATALOG.map((c) => [c.name, c]))
const label = 'mb-1.5 text-xs uppercase tracking-wider text-stone-500'

export default function BossesPage({ collection }: { collection: Collection }) {
  const { state, update, topN, tagsFor } = collection
  const [bossId, setBossId] = useState(BOSS_GROUPS[0].bosses[0].id)
  const [top, setTop] = useState(20)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [openName, setOpenName] = useState<string | null>(null)

  const boss = BOSS_BY_ID.get(bossId)
  const ranked = BOSS_IS_RANKED[bossId] !== false
  const fromSite = BOSS_RANK_SOURCE[bossId] === 'site'
  const toleranceSets = toleranceSetsForBoss(bossId)
  const tierOf = (name: string) => BOSS_TIER_OF[bossId]?.get(name)?.tier

  const rows = useMemo(
    () =>
      (BOSS_RANKING[bossId] ?? [])
        .map((name) => BY_NAME.get(name))
        .filter((c): c is Character => c !== undefined)
        .map((c, i) => ({ c, rank: i + 1 })),
    [bossId],
  )

  const entryOf = (c: Character) => state[c.name] ?? EMPTY
  const isOwned = (c: Character) => entryOf(c).owned
  const passes = (c: Character) => matches(c, entryOf(c), filters)

  const visible = rows.filter((r) => (!ranked || top === 0 || r.rank <= top) && passes(r.c))
  // Les premiers du classement que tu possèdes, parmi ceux qui correspondent aux filtres.
  const team = ranked ? rows.filter((r) => isOwned(r.c) && passes(r.c)).slice(0, TEAM_SIZE) : []
  const inTop = ranked && top > 0 ? rows.filter((r) => r.rank <= top) : rows
  const ownedInTop = inTop.filter((r) => isOwned(r.c)).length
  const opened = openName ? CATALOG.find((c) => c.name === openName) : undefined

  return (
    <>
      <div>
        <header className="mb-5">
          <p className="text-sm text-stone-500">{BOSS_GROUPS.reduce((n, g) => n + g.bosses.length, 0)} boss</p>
          <h1 className="font-serif text-3xl">Boss</h1>
        </header>

        <section aria-label="Choix du boss" className="mb-6 grid gap-x-8 gap-y-4 lg:grid-cols-2">
          {BOSS_GROUPS.map((g) => (
            <div key={g.id}>
              <div className={label}>{g.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {g.bosses.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={bossId === b.id}
                    className={chip(bossId === b.id)}
                    onClick={() => setBossId(b.id)}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        {boss && (
          <>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-t border-stone-800 pt-5">
              <div>
                <p className="text-sm text-stone-500">{boss.categoryLabel}</p>
                <h2 className="font-serif text-2xl">{boss.name}</h2>
                <p className="mt-1 text-sm text-stone-400">
                  {ranked
                    ? `${ownedInTop} possédé${ownedInTop > 1 ? 's' : ''} sur ${inTop.length} ${
                        top > 0 ? `dans le top ${top}` : 'au total'
                      }`
                    : 'Boss non classé dans ton Excel : les personnages sont listés sans ordre de préférence.'}
                  {fromSite && ' · classement de la tier list du site (score), ton Excel ne classe pas ce boss'}
                </p>
              </div>
              {ranked && (
                <label className="flex items-center gap-2 text-sm text-stone-400">
                  Afficher
                  <select
                    value={top}
                    onChange={(e) => setTop(Number(e.target.value))}
                    className={`${FIELD} w-32`}
                  >
                    {TOP_CHOICES.map((n) => (
                      <option key={n} value={n}>
                        {n === 0 ? 'Tous' : `Top ${n}`}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {toleranceSets.length > 0 && (
              <section
                aria-label="Ensembles de tolérance"
                className="mb-5 rounded-lg border border-stone-800 bg-stone-900/60 p-4"
              >
                <h3 className="mb-1 font-serif text-lg">Ensembles de tolérance à monter</h3>
                <p className="mb-3 text-sm text-stone-400">
                  {boss?.name} inflige {toleranceSets.map((s) => s.corruption).join(' et ')}. Chaque ensemble réduit une
                  corruption.
                </p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {toleranceSets.map((s) => (
                    <li key={s.id} className="rounded-md bg-stone-950/60 p-3 text-sm">
                      <div className="font-medium">{s.name}</div>
                      <div className="mt-1 text-stone-300">
                        <span className="text-stone-500">3 pièces :</span> {s.three}
                      </div>
                      <div className="text-stone-300">
                        <span className="text-stone-500">5 pièces :</span> {s.five}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <FilterBar
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(NO_FILTERS)}
              ownership="checkbox"
            />

            {ranked && (
              <section aria-label="Mon équipe conseillée" className="mb-6">
                <h3 className="mb-1 font-serif text-lg">Mes {TEAM_SIZE} meilleurs pour ce boss</h3>
                <p className="mb-3 text-sm text-stone-400">
                  Les premiers de ton classement que tu possèdes, parmi ceux qui correspondent aux filtres.
                </p>
                {team.length === 0 ? (
                  <p className="rounded-lg border border-stone-800 bg-stone-900/60 p-4 text-sm text-stone-400">
                    Aucun personnage possédé ne correspond. Coche tes personnages dans la page Héros ou retire un
                    filtre.
                  </p>
                ) : (
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
                    {team.map(({ c, rank }) => (
                      <li key={c.name}>
                        <HeroCard
                          character={c}
                          entry={entryOf(c)}
                          rank={rank}
                          tier={tierOf(c.name)}
                          bossCount={tagsFor(c.name).length}
                          onOpen={() => setOpenName(c.name)}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            <h3 className="mb-2 font-serif text-lg">{ranked ? 'Classement' : 'Personnages'}</h3>
            <p className="mb-3 text-sm text-stone-400">
              {visible.length} personnage{visible.length > 1 ? 's' : ''} affiché{visible.length > 1 ? 's' : ''}
            </p>
            {visible.length === 0 ? (
              <p className="rounded-lg border border-stone-800 bg-stone-900/60 p-8 text-center text-stone-400">
                Aucun personnage à afficher. Élargis le top ou retire un filtre.
              </p>
            ) : (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
                {visible.map(({ c, rank }) => (
                  <li key={c.name}>
                    <HeroCard
                      character={c}
                      entry={entryOf(c)}
                      rank={ranked ? rank : undefined}
                      tier={ranked ? tierOf(c.name) : undefined}
                      bossCount={tagsFor(c.name).length}
                      onOpen={() => setOpenName(c.name)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {opened && (
        <HeroEditor
          character={opened}
          entry={entryOf(opened)}
          tags={tagsFor(opened.name)}
          topN={topN}
          onChange={(patch) => update(opened.name, patch)}
          onClose={() => setOpenName(null)}
        />
      )}
    </>
  )
}
