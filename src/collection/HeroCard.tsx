import { ELEMENT_LABEL, RARITY_LABEL, ROLE_LABEL, type Character } from './catalog'
import RoleIcon from './RoleIcon'
import { MAX_STARS, type Entry } from './useCollection'
import { imageFor } from './images'
import { ELEMENT_DOT, ELEMENT_GRADIENT, RARITY_FRAME } from './styles'

interface Props {
  character: Character
  entry: Entry
  onOpen: () => void
  rank?: number // position dans le classement d'un boss
  bossCount?: number // nombre de boss retenus pour ce personnage
  tier?: string // palier (SS, S, A…) quand le classement vient de la tier list du site
}

export default function HeroCard({ character: c, entry: e, onOpen, rank, bossCount = 0, tier }: Props) {
  const image = imageFor(c.name)
  const label = `${c.name}, ${RARITY_LABEL[c.rarity]}, ${ELEMENT_LABEL[c.element]}${c.role ? `, ${ROLE_LABEL[c.role]}` : ''}${c.exclusive ? ', exclusif du marché' : ''}${
    e.owned ? `, ${e.stars} étoiles, éveil ${e.awakening}, niveau ${e.level}` : ', non possédé'
  }${rank !== undefined ? `, classement ${rank}` : ''}${tier ? `, palier ${tier}` : ''}`

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      className={`group block w-full overflow-hidden rounded-lg border-2 bg-stone-900 text-left transition hover:-translate-y-0.5 hover:bg-stone-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 ${RARITY_FRAME[c.rarity]} ${
        e.owned ? '' : 'opacity-50 grayscale hover:opacity-80'
      }`}
    >
      <div className={`relative block aspect-square w-full bg-gradient-to-b ${ELEMENT_GRADIENT[c.element]} to-stone-900`}>
        {image && (
          <>
            <img
              src={image}
              alt=""
              loading="lazy"
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
            <span
              className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 to-transparent"
              aria-hidden
            />
          </>
        )}
        <span
          className={`absolute left-1.5 top-1.5 h-4 w-4 rounded-full ring-2 ring-black/40 ${ELEMENT_DOT[c.element]}`}
          title={ELEMENT_LABEL[c.element]}
          aria-hidden
        />
        {!image && (
          <span
            className="absolute inset-0 grid place-items-center font-serif text-5xl text-white/60"
            aria-hidden
          >
            {c.name.charAt(0).toUpperCase()}
          </span>
        )}
        {e.awakening > 0 && (
          <span
            className="absolute right-1.5 top-1.5 rounded bg-fuchsia-700/90 px-1.5 text-xs font-medium text-white"
            aria-hidden
          >
            ✦ {e.awakening}
          </span>
        )}
        {c.exclusive && (
          <span
            className="absolute left-1.5 top-7 rounded bg-rose-600 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-white"
            title="Exclusif : disponible uniquement sur le marché"
          >
            Exclu
          </span>
        )}
        {rank !== undefined && (
          <span
            className="absolute left-1/2 top-1.5 -translate-x-1/2 rounded bg-amber-400 px-1.5 text-xs font-semibold text-stone-950"
            aria-hidden
          >
            #{rank}
            {tier ? ` · ${tier}` : ''}
          </span>
        )}
        {c.role && (
          <span
            className="absolute bottom-1.5 left-1.5 grid h-5 w-5 place-items-center rounded bg-black/65 text-stone-200"
            title={ROLE_LABEL[c.role]}
            aria-hidden
          >
            <RoleIcon role={c.role} className="h-3.5 w-3.5" />
          </span>
        )}
        {bossCount > 0 && (
          <span
            className="absolute bottom-1.5 right-1.5 rounded bg-black/65 px-1.5 text-xs text-stone-200"
            aria-hidden
          >
            {bossCount} boss
          </span>
        )}
      </div>
      <div className="px-2 py-1.5">
        <div className="truncate text-center text-sm font-semibold">{c.name}</div>
        <div className="mt-0.5 flex items-center justify-center gap-1.5 text-xs text-stone-400" aria-hidden>
          <span>{e.level > 0 ? e.level : '–'}</span>
          <span className="tracking-tighter">
            {Array.from({ length: MAX_STARS }, (_, i) => (
              <span key={i} className={i < e.stars ? 'text-amber-300' : 'text-stone-700'}>
                ★
              </span>
            ))}
          </span>
        </div>
      </div>
    </button>
  )
}
