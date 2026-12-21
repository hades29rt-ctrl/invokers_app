import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { usePity, type PityCounter } from './pity'

const drag = { WebkitAppRegion: 'drag' } as CSSProperties
const noDrag = { WebkitAppRegion: 'no-drag' } as CSSProperties

// Libellé court d'un compteur dans l'overlay.
function shortLabel(c: PityCounter): string {
  if (c.kind === 'bonus') return 'Bonus gratuit'
  return c.missing ? `Garanti sans ${c.missing}` : 'Garantie'
}

// Petite fenêtre affichée par-dessus le jeu : progression de chaque garantie et de chaque bonus.
export default function OverlayPage() {
  const pity = usePity()
  const root = useRef<HTMLDivElement>(null)
  const [clickThrough, setClickThrough] = useState(false)

  // Fond transparent pour cette fenêtre.
  useEffect(() => {
    document.documentElement.classList.add('overlay')
    return () => document.documentElement.classList.remove('overlay')
  }, [])

  useEffect(() => {
    return window.invokers?.onOverlayState((s) => setClickThrough(s.clickThrough))
  }, [])

  // La fenêtre s'ajuste à la taille du contenu.
  useEffect(() => {
    const el = root.current
    if (!el || !window.invokers) return
    const send = () => window.invokers?.resizeOverlay(el.offsetWidth, el.offsetHeight)
    const ro = new ResizeObserver(send)
    ro.observe(el)
    send()
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={root} className="w-[320px] select-none p-1.5 text-stone-100" style={drag}>
      <div className="rounded-lg border border-stone-700/80 bg-stone-950/85 p-2.5 shadow-lg">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-serif text-sm text-stone-300">Garanties</span>
          <span className="flex items-center gap-1" style={noDrag}>
            <button
              type="button"
              onClick={() => void window.invokers?.toggleClickThrough()}
              title="Laisser passer les clics vers le jeu (Ctrl+Alt+F11)"
              className={`rounded px-1.5 text-xs ${clickThrough ? 'bg-amber-400 text-stone-950' : 'bg-stone-800 text-stone-300 hover:bg-stone-700'}`}
            >
              clics
            </button>
            <button
              type="button"
              onClick={() => window.invokers?.closeOverlay()}
              aria-label="Fermer l'overlay"
              className="rounded bg-stone-800 px-1.5 text-xs text-stone-300 hover:bg-stone-700"
            >
              ✕
            </button>
          </span>
        </div>

        <ul className="space-y-3">
          {pity.groups.map((g) => (
            <li key={g.id} aria-label={g.name}>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium" style={{ color: g.color }}>
                  {g.name}
                </span>
                <span className="flex shrink-0 gap-1 text-xs" style={noDrag}>
                  <button
                    type="button"
                    onClick={() => pity.addGroup(g.id, -1)}
                    aria-label={`${g.name} : retirer une invocation`}
                    className="rounded bg-stone-800 px-1.5 text-stone-300 hover:bg-stone-700"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    onClick={() => pity.addGroup(g.id, 1)}
                    aria-label={`${g.name} : ajouter une invocation`}
                    className="rounded bg-stone-700 px-2 text-stone-100 hover:bg-stone-600"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={() => pity.addGroup(g.id, 10)}
                    aria-label={`${g.name} : ajouter dix invocations`}
                    className="rounded bg-stone-800 px-1.5 text-stone-300 hover:bg-stone-700"
                  >
                    +10
                  </button>
                </span>
              </div>

              <div className="mt-1 space-y-1.5">
                {g.counters.map((c) => {
                  const current = pity.counts[c.id] ?? 0
                  const remaining = c.threshold - current
                  const next = remaining === 1
                  return (
                    <div key={c.id}>
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
                        <span className="truncate">{shortLabel(c)}</span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span className="tabular-nums text-stone-200">
                            {current} / {c.threshold}
                          </span>
                          {c.kind === 'garantie' && (
                            <button
                              type="button"
                              onClick={() => pity.resetCounter(c.id)}
                              aria-label={`${g.name} : ${c.missing || 'rareté'} obtenu (${c.threshold}), remettre à zéro`}
                              title="Obtenu avant la garantie : remise à zéro"
                              className="rounded bg-stone-800 px-1.5 text-emerald-300 hover:bg-stone-700"
                              style={noDrag}
                            >
                              ✓
                            </button>
                          )}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-stone-800">
                          <div
                            className={`h-1.5 rounded-full ${c.kind === 'bonus' ? 'opacity-60' : ''}`}
                            style={{ width: `${(current / c.threshold) * 100}%`, backgroundColor: g.color }}
                          />
                        </div>
                        <span
                          className={`w-24 shrink-0 text-right text-xs ${next ? 'font-semibold text-amber-300' : 'text-stone-500'}`}
                        >
                          {next ? (c.kind === 'bonus' ? 'gratuit au prochain !' : 'garanti au prochain !') : `reste ${remaining}`}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
