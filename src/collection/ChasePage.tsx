import { useState } from 'react'
import { FIELD, chip } from './styles'
import { MIN_RUNS, dungeonStats, type Chase, type Dungeon } from './chase'
import { BLASONS, RELIC_POINTS, RELIC_RARITIES, STARS, SUMMON_RARITIES, itemInfo } from './chasePoints'
import { TOURNAMENTS, progressOf, type Tournament } from './tournaments'
import RunComposer from './RunComposer'

const label = 'mb-1.5 text-xs uppercase tracking-wider text-stone-500'
const fmt = (n: number | undefined, digits = 1) =>
  n === undefined ? '—' : n.toLocaleString('fr-FR', { maximumFractionDigits: digits })

export default function ChasePage({ chase }: { chase: Chase }) {
  const [newName, setNewName] = useState('')
  const [drop, setDrop] = useState<Record<string, number>>({})

  const pointsOf = (t: Tournament) => chase.tournaments[t.id] ?? 0
  const earned = TOURNAMENTS.reduce((s, t) => s + progressOf(t, pointsOf(t)).earned, 0)
  const possible = TOURNAMENTS.reduce((s, t) => s + progressOf(t, 0).total, 0)

  // Meilleur donjon (le moins de runs pour le prochain palier) parmi ceux qui alimentent un tournoi.
  const bestFor = (t: Tournament) => {
    const prog = progressOf(t, pointsOf(t))
    const rows = chase.dungeons
      .filter((d) => d.tournament === t.id)
      .map((d) => ({ d, s: dungeonStats(d, prog.toNext) }))
      .filter((r) => r.s.runsLeft !== undefined)
      .sort((a, b) => (a.s.runsLeft as number) - (b.s.runsLeft as number))
    return rows[0]
  }

  return (
    <div>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-stone-500">Événement</p>
          <h1 className="font-serif text-3xl">Poursuite</h1>
        </div>
        <button type="button" onClick={chase.undo} disabled={chase.history.length === 0} className={`${chip(false)} disabled:opacity-40`}>
          Annuler le dernier run
        </button>
      </header>

      <p className="mb-5 max-w-3xl text-sm text-stone-400">
        Chaque tournoi a son compteur de points et des paliers qui rapportent des ❄. Les runs de chaque donjon alimentent le tournoi
        qui lui correspond ; note les objets obtenus et l'application calcule les points, le taux de drop observé et les runs
        restants. Tant qu'un donjon a moins de {MIN_RUNS} runs, elle s'appuie sur le taux et les points annoncés si tu les renseignes.
      </p>

      <section aria-label="Tournois" className="mb-8">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-serif text-xl">Tournois</h2>
          <span className="text-sm text-stone-400">
            ❄ obtenus : <span className="font-medium text-stone-100">{fmt(earned, 0)}</span> / {fmt(possible, 0)}
          </span>
        </div>
        <ul className="grid gap-3 xl:grid-cols-2">
          {TOURNAMENTS.map((t) => {
            const cur = pointsOf(t)
            const p = progressOf(t, cur)
            const last = t.milestones[t.milestones.length - 1]
            const best = bestFor(t)
            const done = !p.next
            const pct = p.next ? Math.min(100, (cur / p.next.points) * 100) : 100
            return (
              <li key={t.id} aria-label={t.name} className="rounded-lg border border-stone-800 bg-stone-900/60 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-serif text-lg">{t.name}</h3>
                  <span className="shrink-0 text-sm text-stone-400">
                    {p.earned} / {p.total} ❄
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  {t.milestones.map((m, i) => (
                    <span
                      key={m.points}
                      className={`rounded px-2 py-0.5 ${i < p.reached ? 'bg-amber-400 text-stone-950' : 'bg-stone-800 text-stone-300'}`}
                    >
                      {fmt(m.points, 0)} pts → {m.reward} ❄
                    </span>
                  ))}
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm text-stone-400">
                    Points
                    <input
                      type="number"
                      min={0}
                      value={cur}
                      onChange={(e) => chase.setTournament(t.id, Number(e.target.value))}
                      aria-label={`${t.name} : points actuels`}
                      className={`${FIELD} w-28`}
                    />
                  </label>
                  <span className={`text-sm ${done ? 'font-semibold text-amber-300' : 'text-stone-400'}`}>
                    {done ? 'Tous les paliers atteints !' : `Reste ${fmt(p.toNext, 0)} pts pour le prochain palier`}
                  </span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-stone-800">
                  <div className="h-2 rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                </div>
                {!done && t.milestones.length > 1 && (
                  <p className="mt-1 text-xs text-stone-500">Dernier palier : {fmt(last.points, 0)} pts (reste {fmt(p.toLast, 0)}).</p>
                )}

                {t.dungeons.length > 0 ? (
                  <p className="mt-2 text-sm text-stone-300">
                    {done
                      ? 'Terminé.'
                      : best
                        ? `Le plus rentable : ${best.d.name}, environ ${fmt(best.s.runsLeft, 0)} runs pour le prochain palier (${fmt(best.s.estimate, 2)} pts par run, ${best.s.source}).`
                        : 'Pas encore assez de runs pour estimer. Ajoute les donjons ci-dessous et note tes runs.'}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-stone-500">Tournoi sans donjon : saisis tes points à la main.</p>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <h2 className="mb-3 font-serif text-xl">Donjons</h2>
      {chase.dungeons.length === 0 && (
        <p className="mb-6 rounded-lg border border-stone-800 bg-stone-900/60 p-6 text-center text-stone-400">
          Aucun donjon pour l'instant. Ajoute ceux de l'événement ci-dessous.
        </p>
      )}

      <ul className="grid gap-3 xl:grid-cols-2">
        {chase.dungeons.map((d) => (
          <DungeonCard key={d.id} d={d} chase={chase} drop={drop} setDrop={setDrop} />
        ))}
      </ul>

      <section aria-label="Barème" className="mt-6 rounded-lg border border-stone-800 bg-stone-900/60 p-4">
        <details>
          <summary className="cursor-pointer font-serif text-lg">Barème des points</summary>
          <div className="mt-3 grid gap-6 text-sm lg:grid-cols-2">
            <div>
              <h3 className="mb-1 text-stone-400">Blasons</h3>
              <ul className="space-y-0.5 text-stone-300">
                {BLASONS.map((b) => (
                  <li key={b.cat} className="flex justify-between">
                    <span>Catégorie {b.cat}</span>
                    <span className="tabular-nums">{fmt(b.points, 0)}</span>
                  </li>
                ))}
              </ul>
              <h3 className="mb-1 mt-4 text-stone-400">Étoiles</h3>
              <ul className="space-y-0.5 text-stone-300">
                {STARS.map((s) => (
                  <li key={s.id} className="flex justify-between">
                    <span>{s.label}</span>
                    <span className="tabular-nums">{fmt(s.points, 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-1 text-stone-400">Invocateurs (feu, terre, vent, eau · lumière, obscurité)</h3>
              <ul className="space-y-0.5 text-stone-300">
                {SUMMON_RARITIES.map((r) => (
                  <li key={r.id} className="flex justify-between gap-2">
                    <span>{r.label}</span>
                    <span className="tabular-nums">
                      {fmt(r.elem, 0)} · {r.ld === null ? '—' : fmt(r.ld, 0)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-2">
              <h3 className="mb-1 text-stone-400">Reliques (ordinaire · recherchée · rare · épique · légendaire)</h3>
              <ul className="space-y-0.5 text-stone-300">
                {Object.entries(RELIC_POINTS).map(([stars, pts]) => (
                  <li key={stars} className="flex justify-between gap-2">
                    <span>{stars} ★</span>
                    <span className="tabular-nums">{RELIC_RARITIES.map((_, i) => fmt(pts[i], 0)).join(' · ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </details>
      </section>

      <section aria-label="Ajouter un donjon" className="mt-6 rounded-lg border border-stone-800 bg-stone-900/60 p-4">
        <h2 className="mb-2 font-serif text-lg">Ajouter un donjon</h2>
        <p className="mb-3 text-sm text-stone-400">
          Aktar, Ulgorim et Sakiel ne donnent que des reliques, les boss de classe que des blasons, les Omnissi que des essences,
          Pentiax des étincelles et Sorgott des accessoires.
        </p>
        <button type="button" onClick={chase.addEventDungeons} className={`${chip(false)} mb-3`}>
          Ajouter les 16 donjons de l'événement
        </button>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!newName.trim()) return
            chase.addDungeon(newName)
            setNewName('')
          }}
        >
          <label className="flex-1 text-sm text-stone-400">
            <span className={`${label} block`}>Autre donjon</span>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nom du donjon" className={`${FIELD} w-full`} />
          </label>
          <button type="submit" className={chip(true)}>
            Ajouter
          </button>
        </form>
      </section>
    </div>
  )
}

function DungeonCard({
  d,
  chase,
  drop,
  setDrop,
}: {
  d: Dungeon
  chase: Chase
  drop: Record<string, number>
  setDrop: (v: Record<string, number>) => void
}) {
  const t = TOURNAMENTS.find((x) => x.id === d.tournament)
  const prog = t ? progressOf(t, chase.tournaments[t.id] ?? 0) : undefined
  const sNext = dungeonStats(d, prog?.toNext ?? 0)
  const sLast = dungeonStats(d, prog?.toLast ?? 0)
  const s = sNext
  const finished = !!prog && !prog.next

  return (
    <li aria-label={d.name} className="rounded-lg border border-stone-800 bg-stone-900/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <input
          value={d.name}
          onChange={(e) => chase.patchDungeon(d.id, { name: e.target.value.slice(0, 40) })}
          aria-label="Nom du donjon"
          className="min-w-0 flex-1 bg-transparent font-serif text-lg focus:outline-none focus:ring-1 focus:ring-amber-400"
        />
        <button type="button" onClick={() => chase.removeDungeon(d.id)} className="text-sm text-red-300 underline-offset-2 hover:underline">
          Supprimer
        </button>
      </div>

      <label className="mt-1 flex items-center gap-2 text-sm text-stone-400">
        Alimente le tournoi
        <select
          value={d.tournament ?? ''}
          onChange={(e) => chase.patchDungeon(d.id, { tournament: e.target.value || undefined })}
          aria-label={`${d.name} : tournoi alimenté`}
          className={`${FIELD} min-w-0 flex-1`}
        >
          <option value="">— aucun —</option>
          {TOURNAMENTS.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-stone-500">Runs</dt>
          <dd className="text-lg tabular-nums">{d.runs}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Drops</dt>
          <dd className="text-lg tabular-nums">{d.drops}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Taux de drop</dt>
          <dd className="text-lg tabular-nums">{s.dropRate === undefined ? '—' : `${fmt(s.dropRate)} %`}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Points / run</dt>
          <dd className="text-lg tabular-nums">{fmt(s.perRun, 2)}</dd>
        </div>
      </dl>

      <p className="mt-2 text-sm text-stone-300">
        {!t
          ? 'Choisis le tournoi alimenté pour estimer les runs restants.'
          : finished
            ? 'Tournoi terminé.'
            : s.runsLeft === undefined
              ? 'Pas encore assez de données pour estimer les runs restants.'
              : prog && prog.toNext === prog.toLast
                ? `≈ ${fmt(sNext.runsLeft, 0)} runs restants (${s.source}).`
                : `≈ ${fmt(sNext.runsLeft, 0)} runs pour le prochain palier, ≈ ${fmt(sLast.runsLeft, 0)} pour le dernier (${s.source}).`}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => chase.logRun(d.id, 0)} className={chip(false)} aria-label={`${d.name} : run sans drop`}>
          Run sans drop
        </button>
        <button type="button" onClick={() => chase.logRun(d.id, drop[d.id] ?? 1)} className={chip(true)} aria-label={`${d.name} : run avec drop`}>
          Run avec drop : +{drop[d.id] ?? 1}
        </button>
        <label className="flex items-center gap-1.5 text-sm text-stone-400">
          points
          <input
            type="number"
            min={1}
            value={drop[d.id] ?? 1}
            onChange={(e) => setDrop({ ...drop, [d.id]: Math.max(1, Number(e.target.value) || 1) })}
            aria-label={`${d.name} : points du drop`}
            className={`${FIELD} w-20`}
          />
        </label>
        <button type="button" onClick={() => chase.resetDungeon(d.id)} className="ml-auto text-sm text-stone-400 underline-offset-2 hover:underline">
          Remettre à zéro
        </button>
      </div>

      <RunComposer name={d.name} kinds={d.kinds} onValidate={(points, items) => chase.logRun(d.id, points, items)} />

      {Object.keys(d.items).length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm text-stone-400">Objets obtenus dans ce donjon</summary>
          <ul className="mt-2 space-y-1 text-sm">
            {Object.entries(d.items)
              .sort((a, b) => (itemInfo(b[0])?.points ?? 0) * b[1] - (itemInfo(a[0])?.points ?? 0) * a[1])
              .map(([k, n]) => (
                <li key={k} className="flex justify-between gap-2 text-stone-300">
                  <span>
                    {n} × {itemInfo(k)?.label}
                  </span>
                  <span className="tabular-nums text-stone-500">
                    {fmt(n / Math.max(1, d.runs), 2)} par run · {fmt((itemInfo(k)?.points ?? 0) * n, 0)} pt
                  </span>
                </li>
              ))}
          </ul>
        </details>
      )}

      <details className="mt-3">
        <summary className="cursor-pointer text-sm text-stone-400">Taux et points annoncés par le jeu (facultatif)</summary>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <label className="text-sm text-stone-400">
            <span className={`${label} block`}>Taux de drop (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={d.rate ?? ''}
              onChange={(e) => chase.patchDungeon(d.id, { rate: e.target.value === '' ? undefined : Math.min(100, Math.max(0, Number(e.target.value))) })}
              aria-label={`${d.name} : taux de drop annoncé`}
              className={`${FIELD} w-full`}
            />
          </label>
          <label className="text-sm text-stone-400">
            <span className={`${label} block`}>Points par drop</span>
            <input
              type="number"
              min={0}
              value={d.perDrop ?? ''}
              onChange={(e) => chase.patchDungeon(d.id, { perDrop: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)) })}
              aria-label={`${d.name} : points par drop annoncés`}
              className={`${FIELD} w-full`}
            />
          </label>
        </div>
      </details>
    </li>
  )
}
