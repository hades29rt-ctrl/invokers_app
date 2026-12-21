import { useState } from 'react'
import { FIELD, chip } from './styles'
import {
  BLASONS,
  RELIC_POINTS,
  RELIC_RARITIES,
  STARS,
  SUMMON_GROUPS,
  SUMMON_RARITIES,
  ALL_KINDS,
  FREE_KINDS,
  blasonKey,
  freeKey,
  itemInfo,
  relicKey,
  starKey,
  summonKey,
  type ItemKind,
} from './chasePoints'

type Kind = ItemKind
const KINDS: { id: Kind; label: string }[] = [
  { id: 'blason', label: 'Blason' },
  { id: 'etoile', label: 'Étoile' },
  { id: 'invocateur', label: 'Invocateur' },
  { id: 'relique', label: 'Relique' },
  { id: 'essence', label: 'Essence' },
  { id: 'accessoire', label: 'Accessoire' },
  { id: 'etincelle', label: 'Étincelle' },
]
const fmt = (n: number) => n.toLocaleString('fr-FR')

// Compose un run : on ajoute les objets obtenus, les points se calculent d'après le barème.
export default function RunComposer({
  name,
  kinds,
  onValidate,
}: {
  name: string
  kinds?: ItemKind[] // types d'objets possibles dans ce donjon (tous si absent)
  onValidate: (points: number, items: Record<string, number>) => void
}) {
  const allowed = KINDS.filter((k) => (kinds && kinds.length > 0 ? kinds : ALL_KINDS).includes(k.id))
  const [pickedKind, setKind] = useState<Kind>(allowed[0]?.id ?? 'blason')
  const kind = allowed.some((k) => k.id === pickedKind) ? pickedKind : (allowed[0]?.id ?? 'blason')
  const [freePoints, setFreePoints] = useState(0)
  const free = FREE_KINDS.find((f) => f.id === kind)
  const [cat, setCat] = useState(1)
  const [star, setStar] = useState(STARS[0].id)
  const [rarity, setRarity] = useState<string>(SUMMON_RARITIES[0].id)
  const [group, setGroup] = useState<string>(SUMMON_GROUPS[0].id)
  const [relicStars, setRelicStars] = useState(3)
  const [relicRarity, setRelicRarity] = useState<string>(RELIC_RARITIES[0].id)
  const [qty, setQty] = useState(1)
  const [pending, setPending] = useState<Record<string, number>>({})

  const key =
    kind === 'blason'
      ? blasonKey(cat)
      : kind === 'etoile'
        ? starKey(star)
        : kind === 'invocateur'
          ? summonKey(rarity, group)
          : free
            ? freeKey(kind, freePoints)
            : relicKey(relicStars, relicRarity)
  const info = itemInfo(key)
  const total = Object.entries(pending).reduce((sum, [k, n]) => sum + (itemInfo(k)?.points ?? 0) * n, 0)
  const count = Object.values(pending).reduce((s, n) => s + n, 0)

  return (
    <div className="mt-3 rounded-md bg-stone-950/60 p-3" aria-label={`${name} : composer un run`}>
      <div className="mb-2 text-sm font-medium text-stone-300">Objets obtenus pendant ce run</div>
      <div className="flex flex-wrap items-end gap-2 text-sm text-stone-400">
        {allowed.length > 1 ? (
          <label className="flex flex-col gap-1">
            Objet
            <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className={FIELD} aria-label={`${name} : type d'objet`}>
              {allowed.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span className="flex flex-col gap-1">
            Objet
            <span className="py-1.5 text-stone-200">{allowed[0]?.label} uniquement</span>
          </span>
        )}

        {kind === 'blason' && (
          <label className="flex flex-col gap-1">
            Catégorie
            <select value={cat} onChange={(e) => setCat(Number(e.target.value))} className={FIELD} aria-label={`${name} : catégorie du blason`}>
              {BLASONS.map((b) => (
                <option key={b.cat} value={b.cat}>
                  Catégorie {b.cat} ({fmt(b.points)} pt)
                </option>
              ))}
            </select>
          </label>
        )}
        {kind === 'etoile' && (
          <label className="flex flex-col gap-1">
            Étoile
            <select value={star} onChange={(e) => setStar(e.target.value)} className={FIELD} aria-label={`${name} : étoile`}>
              {STARS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({fmt(s.points)})
                </option>
              ))}
            </select>
          </label>
        )}
        {kind === 'invocateur' && (
          <>
            <label className="flex flex-col gap-1">
              Rareté
              <select value={rarity} onChange={(e) => setRarity(e.target.value)} className={FIELD} aria-label={`${name} : rareté de l'invocateur`}>
                {SUMMON_RARITIES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Élément
              <select value={group} onChange={(e) => setGroup(e.target.value)} className={FIELD} aria-label={`${name} : élément de l'invocateur`}>
                {SUMMON_GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {free && (
          <label className="flex flex-col gap-1">
            Points par {free.label.toLowerCase()}
            <input
              type="number"
              min={0}
              value={freePoints}
              onChange={(e) => setFreePoints(Math.max(0, Number(e.target.value) || 0))}
              className={`${FIELD} w-28`}
              aria-label={`${name} : points par ${free.label.toLowerCase()}`}
            />
          </label>
        )}
        {kind === 'relique' && (
          <>
            <label className="flex flex-col gap-1">
              Étoiles
              <select value={relicStars} onChange={(e) => setRelicStars(Number(e.target.value))} className={FIELD} aria-label={`${name} : étoiles de la relique`}>
                {Object.keys(RELIC_POINTS).map((s) => (
                  <option key={s} value={s}>
                    {s} ★
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Rareté
              <select value={relicRarity} onChange={(e) => setRelicRarity(e.target.value)} className={FIELD} aria-label={`${name} : rareté de la relique`}>
                {RELIC_RARITIES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        <label className="flex flex-col gap-1">
          Quantité
          <input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className={`${FIELD} w-20`} aria-label={`${name} : quantité`} />
        </label>
        <button
          type="button"
          disabled={!info}
          onClick={() => setPending((p) => ({ ...p, [key]: (p[key] ?? 0) + qty }))}
          className={`${chip(true)} disabled:opacity-40`}
          aria-label={`${name} : ajouter l'objet au run`}
        >
          Ajouter{info ? ` (+${fmt(info.points * qty)})` : ''}
        </button>
      </div>
      {!info && <p className="mt-1 text-xs text-stone-500">Cette combinaison n'existe pas dans le barème.</p>}

      {count > 0 && (
        <div className="mt-3">
          <ul className="space-y-1 text-sm">
            {Object.entries(pending).map(([k, n]) => (
              <li key={k} className="flex items-center justify-between gap-2 text-stone-300">
                <span>
                  {n} × {itemInfo(k)?.label}
                </span>
                <span className="flex items-center gap-2">
                  <span className="tabular-nums text-stone-400">{fmt((itemInfo(k)?.points ?? 0) * n)} pt</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPending((p) => {
                        const next = { ...p }
                        delete next[k]
                        return next
                      })
                    }
                    aria-label={`Retirer ${itemInfo(k)?.label}`}
                    className="rounded bg-stone-800 px-1.5 text-stone-300 hover:bg-stone-700"
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onValidate(total, pending)
                setPending({})
              }}
              className={chip(true)}
              aria-label={`${name} : valider le run`}
            >
              Valider le run : +{fmt(total)} points
            </button>
            <button type="button" onClick={() => setPending({})} className="text-sm text-stone-400 underline-offset-2 hover:underline">
              Vider
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
