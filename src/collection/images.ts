// Portraits des personnages : src/assets/images/*.webp, rattachés aux personnages par image-map.json.
import imageMap from '../image-map.json'
import { EXTRA_IMAGES } from './catalog'

const files = import.meta.glob('../assets/images/*.{webp,png,jpg,jpeg}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const baseOf = (file: string) => file.replace(/\.[^.]+$/, '').toLowerCase()

// nom de fichier -> adresse utilisable dans l'application (y compris dans le .exe)
const urlByFile = new Map<string, string>()
// nom sans extension -> adresse : permet de retrouver « aumnis.png » quand le fichier indiqué est « aumnis.webp »
const urlByBase = new Map<string, string>()
for (const [path, url] of Object.entries(files)) {
  const file = path.split('/').pop() as string
  urlByFile.set(file, url)
  urlByBase.set(baseOf(file), url)
}

const fileByName: Record<string, string> = { ...(imageMap as Record<string, string>), ...EXTRA_IMAGES }

// Renvoie l'adresse du portrait, ou undefined si le personnage n'a pas d'image.
export function imageFor(name: string): string | undefined {
  const file = fileByName[name]
  if (!file) return undefined
  return urlByFile.get(file) ?? urlByBase.get(baseOf(file))
}
