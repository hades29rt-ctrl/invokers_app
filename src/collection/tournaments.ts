// Tournois de la Poursuite : chacun a son compteur de points et des paliers qui rapportent des ❄.
// Relevé sur l'écran « Tournoi / Taux de change » du jeu.

export interface Milestone {
  points: number
  reward: number // ❄ obtenus en atteignant le palier
}

export interface Tournament {
  id: string
  name: string
  milestones: Milestone[]
  // Donjons dont les runs alimentent ce tournoi (noms de EVENT_DUNGEONS) ; vide = tournoi hors donjons.
  dungeons: string[]
}

const one = (points: number, reward = 10): Milestone[] => [{ points, reward }]
const tiers = (...pts: number[]): Milestone[] => pts.map((points) => ({ points, reward: 10 }))

export const TOURNAMENTS: Tournament[] = [
  { id: 'equiper', name: "S'équiper", milestones: tiers(24000, 48000, 72000), dungeons: [] },
  { id: 'blasons', name: 'Obtention de blasons', milestones: one(36000), dungeons: ['Yskara', 'Hyxxis', 'Galvos', 'Koltmos'] },
  { id: 'aktar', name: "Chasse aux reliques d'Aktar", milestones: one(102000), dungeons: ['Aktar'] },
  { id: 'sakiel', name: 'Chasse aux reliques de Sakiel', milestones: one(102000), dungeons: ['Sakiel'] },
  { id: 'ulgorim', name: "Chasse aux reliques d'Ulgorim", milestones: one(102000), dungeons: ['Ulgorim'] },
  { id: 'arene', name: "Ruée de l'arène", milestones: tiers(36000, 72000, 108000), dungeons: [] },
  { id: 'invocateurs-folie', name: 'Invocateurs en folie', milestones: tiers(200000, 400000), dungeons: [] },
  { id: 'titans-folie', name: 'Titans en folie', milestones: one(180000, 20), dungeons: [] },
  { id: 'booster-invocateurs', name: 'Booster les invocateurs', milestones: one(180000), dungeons: [] },
  { id: 'booster-titans', name: 'Booster les titans', milestones: one(60000), dungeons: [] },
  {
    id: 'essences',
    name: "Recherche d'essences d'Omnissi",
    milestones: one(32000),
    dungeons: ['Omnissi astral', 'Omnissi de la terre', 'Omnissi du feu', "Omnissi de l'eau", 'Omnissi de lumière', "Omnissi de l'obscurité", 'Omnissi du vent'],
  },
  { id: 'campagne', name: 'Défi de campagne', milestones: one(48000), dungeons: [] },
  { id: 'pentiax', name: "Recherche d'étincelles de Pentiax", milestones: one(32000), dungeons: ['Pentiax'] },
  { id: 'sorgott', name: "Chasse aux accessoires de Sorgott", milestones: one(100000), dungeons: ['Sorgott'] },
]

export const tournamentOfDungeon = (dungeonName: string): Tournament | undefined =>
  TOURNAMENTS.find((t) => t.dungeons.includes(dungeonName))

export interface Progress {
  reached: number // paliers atteints
  earned: number // ❄ obtenus
  total: number // ❄ possibles
  next?: Milestone // prochain palier
  toNext: number // points restants avant le prochain palier
  toLast: number // points restants avant le dernier palier
}

export function progressOf(t: Tournament, current: number): Progress {
  const reached = t.milestones.filter((m) => current >= m.points).length
  const next = t.milestones.find((m) => current < m.points)
  const last = t.milestones[t.milestones.length - 1]
  return {
    reached,
    earned: t.milestones.slice(0, reached).reduce((s, m) => s + m.reward, 0),
    total: t.milestones.reduce((s, m) => s + m.reward, 0),
    next,
    toNext: next ? next.points - current : 0,
    toLast: Math.max(0, last.points - current),
  }
}
