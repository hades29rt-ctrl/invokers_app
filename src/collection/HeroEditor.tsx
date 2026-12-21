import { Fragment, useEffect } from 'react'
import { BOSS_BY_ID, BOSS_GROUPS, ELEMENT_LABEL, FACTION_LABEL, RARITY_LABEL, ROLE_LABEL, rankOf, type Character } from './catalog'
import { MAX_AWAKENING, MAX_LEVEL, MAX_STARS, type Entry } from './useCollection'
import { ELEMENT_DOT, FIELD, RARITY_TEXT } from './styles'
import { IMPORTANCE_LABEL, fitsFor, type Fit } from './bossFit'
import RoleIcon from './RoleIcon'
import { imageFor } from './images'
import {
  ACCESSORY_SLOTS,
  MAIN_SLOTS,
  accessorySubsAllowed,
  isAccessory,
  MAX_RELIC_LEVEL,
  MAX_RELIC_STARS,
  MAX_SUBS,
  SLOT_STATS,
  RELIC_RARITIES,
  RELIC_RARITY_LABEL,
  isSlotActive,
  type Relic,
  type SlotId,
} from './relics'

interface Props {
  character: Character
  entry: Entry
  tags: string[] // boss retenus (classement Excel ou choix à la main)
  topN: number
  onChange: (patch: Partial<Entry>) => void
  onClose: () => void
}

const RELIC_BORDER: Record<Relic['rarity'], string> = {
  recherche: 'border-l-emerald-500',
  rare: 'border-l-sky-400',
  epique: 'border-l-fuchsia-500',
  legendaire: 'border-l-orange-400',
  mythique: 'border-l-red-500',
}

// Panneau latéral d'édition d'un personnage (possession, étoiles, éveil, niveau, boss).
export default function HeroEditor({ character: c, entry: e, tags, topN, onChange, onClose }: Props) {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const image = imageFor(c.name)

  // Adéquation avec les boss, d'après les classements du site, regroupée par boss.
  const fitsByBoss = new Map<string, Fit[]>()
  for (const f of fitsFor(c.name)) fitsByBoss.set(f.bossId, [...(fitsByBoss.get(f.bossId) ?? []), f])

  // Modifie une relique : patch = null vide l'emplacement.
  const setRelic = (slot: SlotId, patch: Partial<Relic> | null) => {
    const next = { ...e.relics }
    if (patch === null) delete next[slot]
    else next[slot] = { stars: 1, rarity: 'recherche' as const, level: 0, ...next[slot], ...patch }
    onChange({ relics: next })
  }

  const toggleBoss = (id: string) =>
    onChange({ bosses: tags.includes(id) ? tags.filter((x) => x !== id) : [...tags, id], bossesEdited: true })

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-black/60" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Modifier ${c.name}`}
        onMouseDown={(ev) => ev.stopPropagation()}
        className="h-full w-full max-w-lg overflow-y-auto border-l border-stone-700 bg-stone-900 p-5"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          {image && (
            <img
              src={image}
              alt=""
              draggable={false}
              className="h-20 w-20 shrink-0 rounded-lg border border-stone-700 object-cover object-top"
            />
          )}
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-2xl">{c.name}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-stone-400">
              <span className={`h-2.5 w-2.5 rounded-full ${ELEMENT_DOT[c.element]}`} aria-hidden />
              <span>{ELEMENT_LABEL[c.element]}</span>
              <span aria-hidden>·</span>
              <span className={RARITY_TEXT[c.rarity]}>{RARITY_LABEL[c.rarity]}</span>
              {c.exclusive && (
                <span className="rounded bg-rose-600 px-1.5 text-xs font-semibold uppercase text-white" title="Disponible uniquement sur le marché">
                  Exclu
                </span>
              )}
              {c.role && (
                <>
                  <span aria-hidden>·</span>
                  <span className="inline-flex items-center gap-1">
                    <RoleIcon role={c.role} />
                    {ROLE_LABEL[c.role]}
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="rounded-md bg-stone-800 px-3 py-1.5 text-sm hover:bg-stone-700"
          >
            Fermer
          </button>
        </div>

        <label className="mb-4 flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={e.owned}
            onChange={(ev) => onChange({ owned: ev.target.checked })}
            className="h-5 w-5 accent-amber-400"
          />
          Je possède ce personnage
        </label>

        <div className="mb-6 grid grid-cols-3 gap-3 text-sm text-stone-400">
          <label className="flex flex-col gap-1">
            Étoiles
            <select
              value={e.stars}
              onChange={(ev) => onChange({ stars: Number(ev.target.value) })}
              className={FIELD}
            >
              {Array.from({ length: MAX_STARS + 1 }, (_, n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label
            className="flex flex-col gap-1"
            title="L'éveil ne peut pas dépasser le nombre d'étoiles"
          >
            Éveil
            <select
              value={e.awakening}
              onChange={(ev) => onChange({ awakening: Number(ev.target.value) })}
              className={FIELD}
            >
              {Array.from({ length: MAX_AWAKENING + 1 }, (_, n) => (
                <option key={n} value={n} disabled={n > e.stars}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            Niveau
            <input
              type="number"
              min={0}
              max={MAX_LEVEL}
              value={e.level}
              onChange={(ev) => onChange({ level: Number(ev.target.value) })}
              className={FIELD}
            />
          </label>
        </div>

        <section aria-label="Reliques" className="mb-7">
          <h3 className="mb-1 font-serif text-lg">Reliques</h3>
          <p className="mb-3 text-sm text-stone-400">
            Étoiles de 1 à {MAX_RELIC_STARS}, rareté du vert (recherché) à l'orange (légendaire), puis mythique, amélioration de +0 à
            +{MAX_RELIC_LEVEL}, une stat principale et jusqu'à {MAX_SUBS} sous-stats. Les accessoires s'ouvrent un par un avec
            l'éveil.
          </p>
          <div className="space-y-1.5">
            {[...MAIN_SLOTS.map((s) => ({ ...s, unlock: 0 })), ...ACCESSORY_SLOTS].map((slot) => {
              const active = isSlotActive(slot.id, e.awakening)
              const relic = e.relics[slot.id]
              const stats = SLOT_STATS[slot.id]
              const limit = relic && isAccessory(slot.id) ? accessorySubsAllowed(relic.rarity, relic.level) : MAX_SUBS
              return (
                <Fragment key={slot.id}>
                  {slot.id === ACCESSORY_SLOTS[0].id && (
                    <p className="pt-3 text-sm text-stone-400">
                      <span className="font-medium text-stone-200">Accessoires</span> : liés à une faction, ils ne
                      s'équipent que sur elle
                      {c.faction ? ` (ici : ${FACTION_LABEL[c.faction] ?? c.faction})` : ''}. Sous-stats
                      de départ selon la rareté, une de plus aux niveaux 5, 10, 15 et 20.
                    </p>
                  )}
                <div
                  className={`rounded-md border-l-4 bg-stone-950/60 px-2 py-1.5 text-sm ${
                    relic ? RELIC_BORDER[relic.rarity] : 'border-l-stone-800'
                  } ${active ? '' : 'opacity-45'}`}
                >
                  <div className="grid grid-cols-[7.5rem_4.5rem_minmax(0,1fr)_4.5rem] items-center gap-2">
                  <span className="truncate">
                    {slot.label}
                    {!active && <span className="block text-xs text-stone-500">Éveil {slot.unlock} requis</span>}
                  </span>
                  <select
                    aria-label={`${slot.label} : étoiles`}
                    disabled={!active}
                    value={relic?.stars ?? 0}
                    onChange={(ev) => {
                      const n = Number(ev.target.value)
                      setRelic(slot.id, n === 0 ? null : { stars: n })
                    }}
                    className={FIELD}
                  >
                    <option value={0}>—</option>
                    {Array.from({ length: MAX_RELIC_STARS }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1} ★
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`${slot.label} : rareté`}
                    disabled={!active || !relic}
                    value={relic?.rarity ?? 'recherche'}
                    onChange={(ev) => setRelic(slot.id, { rarity: ev.target.value as Relic['rarity'] })}
                    className={`${FIELD} min-w-0`}
                  >
                    {RELIC_RARITIES.map((r) => (
                      <option key={r} value={r}>
                        {RELIC_RARITY_LABEL[r]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    aria-label={`${slot.label} : niveau d'amélioration`}
                    min={0}
                    max={MAX_RELIC_LEVEL}
                    disabled={!active || !relic}
                    value={relic?.level ?? 0}
                    onChange={(ev) => setRelic(slot.id, { level: Number(ev.target.value) })}
                    className={`${FIELD} w-full`}
                  />
                  </div>
                  {relic && active && stats && (
                    <details className="mt-1.5">
                      <summary className="cursor-pointer text-xs text-stone-400">
                        {relic.main ?? 'Stat principale ?'} · {(relic.subs ?? []).length}/{limit} sous-stats
                      </summary>
                      <div className="mt-2 space-y-2">
                        <label className="flex items-center gap-2 text-xs text-stone-400">
                          Principale
                          <select
                            aria-label={`${slot.label} : stat principale`}
                            value={relic.main ?? ''}
                            onChange={(ev) => setRelic(slot.id, { main: ev.target.value || undefined })}
                            className={`${FIELD} w-40`}
                          >
                            <option value="">—</option>
                            {stats.main.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div role="group" aria-label={`${slot.label} : sous-stats`} className="flex flex-wrap gap-1">
                          {stats.subs.map((sub) => {
                            const on = (relic.subs ?? []).includes(sub)
                            const full = !on && (relic.subs ?? []).length >= limit
                            return (
                              <button
                                key={sub}
                                type="button"
                                aria-pressed={on}
                                disabled={full}
                                onClick={() =>
                                  setRelic(slot.id, {
                                    subs: on ? (relic.subs ?? []).filter((x) => x !== sub) : [...(relic.subs ?? []), sub],
                                  })
                                }
                                className={`rounded px-2 py-0.5 text-xs ${
                                  on ? 'bg-amber-400 text-stone-950' : 'bg-stone-800 text-stone-300'
                                } ${full ? 'opacity-40' : 'hover:bg-stone-700'}`}
                              >
                                {sub}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </details>
                  )}
                </div>
                </Fragment>
              )
            })}
          </div>
        </section>

        {fitsByBoss.size > 0 && (
          <section className="mb-7">
            <h3 className="mb-1 font-serif text-lg">Conseillé pour</h3>
            <p className="mb-3 text-sm text-stone-400">
              Meilleur ou deuxième palier des critères de combat de chaque boss, d'après les classements du site.
            </p>
            <div className="space-y-2">
              {[...fitsByBoss.entries()].map(([bossId, fits]) => {
                const recommended = fits.some((f) => f.importance === 'essential')
                return (
                  <div key={bossId} className="rounded-lg border border-stone-800 bg-stone-950/60 p-3">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="font-medium">{BOSS_BY_ID.get(bossId)?.name ?? bossId}</span>
                      {recommended && (
                        <span className="rounded bg-amber-400/15 px-2 py-0.5 text-xs text-amber-200">Conseillé</span>
                      )}
                    </div>
                    <ul className="space-y-1 text-sm text-stone-300">
                      {fits.map((f) => (
                        <li key={`${f.criterion}-${f.rank}`} className="flex flex-wrap justify-between gap-x-3">
                          <span>
                            {f.criterion}
                            <span className="text-stone-500">
                              {' '}
                              · {f.tier}
                              {f.detail ? ` (${f.detail})` : ''}
                            </span>
                          </span>
                          <span className="text-xs text-stone-500">{IMPORTANCE_LABEL[f.importance]}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        <div className="mb-1 flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-lg">Boss de ce personnage</h3>
          {e.bossesEdited && (
            <button
              type="button"
              onClick={() => onChange({ bosses: [], bossesEdited: false })}
              className="text-sm text-amber-300 underline-offset-2 hover:underline"
            >
              Revenir au classement
            </button>
          )}
        </div>
        <p className="mb-3 text-sm text-stone-400">
          {e.bossesEdited
            ? 'Liste modifiée à la main.'
            : `Cases cochées d'après le classement (Excel, ou tier list du site pour les boss de clan), top ${topN}. Tu peux les modifier.`}{' '}
          Elles servent au filtre par boss.
        </p>
        {BOSS_GROUPS.map((g) => (
          <fieldset key={g.id} className="mb-4">
            <legend className="mb-1.5 text-xs uppercase tracking-wider text-stone-500">{g.label}</legend>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {g.bosses.map((b) => (
                <label key={b.id} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={tags.includes(b.id)}
                    onChange={() => toggleBoss(b.id)}
                    className="h-4 w-4 accent-amber-400"
                  />
                  {b.name}
                  {rankOf(b.id, c.name) !== undefined && (
                    <span className="text-xs text-stone-500">#{rankOf(b.id, c.name)}</span>
                  )}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </aside>
    </div>
  )
}
