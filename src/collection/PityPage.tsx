import { useEffect, useState } from 'react'
import { FIELD, chip } from './styles'
import { counterText, type CounterKind, type Pity } from './pity'

const label = 'mb-1.5 text-xs uppercase tracking-wider text-stone-500'

export default function PityPage({ pity }: { pity: Pity }) {
  const desktop = typeof window !== 'undefined' && !!window.invokers
  const [overlayOn, setOverlayOn] = useState(false)
  const [form, setForm] = useState({ name: '', threshold: 50, what: '', missing: '', kind: 'garantie' as CounterKind })

  useEffect(() => {
    void window.invokers?.overlayVisible().then(setOverlayOn)
    return window.invokers?.onOverlayState((s) => setOverlayOn(s.visible))
  }, [])

  return (
    <div>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-stone-500">Garanties et bonus d'invocation</p>
          <h1 className="font-serif text-3xl">Invocations</h1>
        </div>
        {desktop && (
          <button type="button" onClick={() => void window.invokers?.toggleOverlay()} className={chip(overlayOn)}>
            {overlayOn ? "Masquer l'overlay" : "Afficher l'overlay"}
          </button>
        )}
      </header>

      <p className="mb-5 max-w-3xl text-sm text-stone-400">
        L'application ne lit pas le jeu : tu comptes toi-même tes invocations. Une invocation compte pour une étoile : le
        bouton +1 d'un type d'invocation avance tous ses compteurs. Quand tu obtiens la rareté visée avant la garantie,
        remets ce compteur à zéro avec ✓. Une garantie ou un bonus qui se déclenche remet le compteur à zéro tout seul.
      </p>

      <ul className="grid gap-3 xl:grid-cols-2">
        {pity.groups.map((g) => (
          <li key={g.id} aria-label={g.name} className="rounded-lg border border-stone-800 bg-stone-900/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-lg" style={{ color: g.color }}>
                {g.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => pity.addGroup(g.id, 1)} className={chip(false)}>
                  +1 invocation
                </button>
                <button type="button" onClick={() => pity.addGroup(g.id, 10)} className={chip(false)}>
                  +10
                </button>
                <button type="button" onClick={() => pity.addGroup(g.id, -1)} className={chip(false)}>
                  −1
                </button>
                {g.custom && (
                  <button
                    type="button"
                    onClick={() => pity.removeGroup(g.id)}
                    className="text-sm text-red-300 underline-offset-2 hover:underline"
                  >
                    Supprimer
                  </button>
                )}
              </div>
            </div>

            <ul className="mt-3 space-y-3">
              {g.counters.map((c) => {
                const current = pity.counts[c.id] ?? 0
                const remaining = c.threshold - current
                return (
                  <li key={c.id} className="rounded-md bg-stone-950/60 p-3">
                    <p className="text-sm text-stone-300">{counterText(c)}</p>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-xl tabular-nums">
                        {current} <span className="text-sm text-stone-500">/ {c.threshold}</span>
                      </span>
                      <span className={`text-sm ${remaining === 1 ? 'font-semibold text-amber-300' : 'text-stone-400'}`}>
                        {remaining === 1
                          ? c.kind === 'bonus'
                            ? 'Gratuit à la prochaine étoile !'
                            : 'Prochaine invocation garantie !'
                          : `Reste ${remaining}`}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-stone-800">
                      <div
                        className="h-2 rounded-full"
                        style={{ width: `${(current / c.threshold) * 100}%`, backgroundColor: g.color }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                      <button type="button" onClick={() => pity.addCounter(c.id, 1)} className={chip(false)} aria-label={`${c.what} : +1 sur ce compteur seul`}>
                        +1 ici
                      </button>
                      <button type="button" onClick={() => pity.addCounter(c.id, -1)} className={chip(false)} aria-label={`${c.what} : −1 sur ce compteur seul`}>
                        −1 ici
                      </button>
                      {c.kind === 'garantie' && (
                        <button
                          type="button"
                          onClick={() => pity.resetCounter(c.id)}
                          className={chip(false)}
                          aria-label={`${c.what} : ${c.missing || 'rareté'} obtenu, remettre à zéro`}
                        >
                          ✓ {c.missing ? `${c.missing[0].toUpperCase()}${c.missing.slice(1)} obtenu` : 'Obtenu'}
                        </button>
                      )}
                      <label className="ml-auto flex items-center gap-2 text-stone-400">
                        Compteur
                        <input
                          type="number"
                          min={0}
                          max={c.threshold - 1}
                          value={current}
                          aria-label={`${c.what} : valeur du compteur`}
                          onChange={(e) => pity.setCounter(c.id, Number(e.target.value))}
                          className={`${FIELD} w-20`}
                        />
                      </label>
                    </div>
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
      </ul>

      <section aria-label="Raccourcis" className="mt-6 rounded-lg border border-stone-800 bg-stone-900/60 p-4">
        <h2 className="mb-2 font-serif text-lg">Raccourcis clavier</h2>
        {desktop ? (
          <ul className="space-y-1 text-sm text-stone-300">
            <li>
              <kbd className="rounded bg-stone-800 px-1.5">Ctrl+Alt+F1</kbd> à <kbd className="rounded bg-stone-800 px-1.5">F6</kbd>{' '}
              : +1 invocation sur le type d'invocation 1 à 6, dans l'ordre de cette page (avec{' '}
              <kbd className="rounded bg-stone-800 px-1.5">Maj</kbd> : −1)
            </li>
            <li>
              <kbd className="rounded bg-stone-800 px-1.5">Ctrl+Alt+F12</kbd> : afficher ou masquer l'overlay
            </li>
            <li>
              <kbd className="rounded bg-stone-800 px-1.5">Ctrl+Alt+F11</kbd> : laisser passer les clics à travers l'overlay
            </li>
            <li className="pt-1 text-stone-500">
              Ils fonctionnent même quand le jeu a le focus. Le jeu doit être en fenêtre ou en plein écran sans bordure.
            </li>
          </ul>
        ) : (
          <p className="text-sm text-stone-400">L'overlay et les raccourcis ne sont disponibles que dans l'application Windows.</p>
        )}
      </section>

      <section aria-label="Ajouter un compteur" className="mt-6 rounded-lg border border-stone-800 bg-stone-900/60 p-4">
        <h2 className="mb-1 font-serif text-lg">Ajouter un type d'invocation</h2>
        <p className="mb-3 text-sm text-stone-400">Pour une autre garantie ou un autre bonus du jeu (titans, orbes d'affinité…).</p>
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!form.name.trim()) return
            pity.addCustomGroup(form.name, form.threshold, form.what, form.missing, form.kind)
            setForm({ name: '', threshold: 50, what: '', missing: '', kind: 'garantie' })
          }}
        >
          <label className="text-sm text-stone-400">
            <span className={`${label} block`}>Nom</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Orbe d'affinité" className={`${FIELD} w-full`} />
          </label>
          <label className="text-sm text-stone-400">
            <span className={`${label} block`}>Type</span>
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as CounterKind })} className={`${FIELD} w-full`}>
              <option value="garantie">Garantie</option>
              <option value="bonus">Bonus gratuit</option>
            </select>
          </label>
          <label className="text-sm text-stone-400">
            <span className={`${label} block`}>Tous les</span>
            <input type="number" min={1} value={form.threshold} onChange={(e) => setForm({ ...form, threshold: Number(e.target.value) })} className={`${FIELD} w-full`} />
          </label>
          <label className="text-sm text-stone-400">
            <span className={`${label} block`}>Ce qui est garanti ou offert</span>
            <input value={form.what} onChange={(e) => setForm({ ...form, what: e.target.value })} placeholder="Titan légendaire" className={`${FIELD} w-full`} />
          </label>
          <label className="text-sm text-stone-400">
            <span className={`${label} block`}>Sans quelle rareté</span>
            <input
              value={form.missing}
              disabled={form.kind === 'bonus'}
              onChange={(e) => setForm({ ...form, missing: e.target.value })}
              placeholder="légendaire"
              className={`${FIELD} w-full disabled:opacity-40`}
            />
          </label>
          <button type="submit" className={`${chip(true)} self-end sm:col-span-2 lg:col-span-5 lg:w-48`}>
            Ajouter
          </button>
        </form>
      </section>
    </div>
  )
}
