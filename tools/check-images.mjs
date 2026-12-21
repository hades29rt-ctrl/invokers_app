// Vérifie que chaque personnage a son image : node tools/check-images.mjs
// Reprend exactement la logique de l'application (src/collection/images.ts).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'src')
const imagesDir = path.join(src, 'assets', 'images')
const readJson = (f) => JSON.parse(readFileSync(path.join(src, f), 'utf8').replace(/^\uFEFF/, ''))

// --- alerte si le dossier a été créé avec une faute (« asset » au lieu de « assets »)
if (existsSync(path.join(src, 'asset'))) {
  console.log("⚠️  Le dossier src\\asset existe : l'application ne lit que src\\assets\\images.\n")
}
if (!existsSync(imagesDir)) {
  console.log(`❌ Dossier introuvable : ${imagesDir}`)
  process.exit(1)
}

// --- personnages : bosses.json + extra-characters.json (mêmes règles que le catalogue)
const bosses = readJson('bosses.json')
const info = readJson('invokers-info.json').characters
const imageMap = readJson('image-map.json')
const extras = existsSync(path.join(src, 'extra-characters.json')) ? readJson('extra-characters.json').characters ?? [] : []

const names = new Set()
for (const cat of bosses.categories) for (const b of cat.bosses) for (const c of b.characters) names.add(c.name)
for (const x of extras) names.add(x.name)

const slugByName = new Map()
for (const [n, v] of Object.entries(info)) if (v.slug) slugByName.set(n, v.slug)
for (const x of extras) if (x.slug) slugByName.set(x.name, x.slug)
const explicit = { ...imageMap, ...Object.fromEntries(extras.filter((x) => x.image).map((x) => [x.name, x.image])) }

// --- fichiers présents
const files = readdirSync(imagesDir).filter((f) => /\.(webp|png|jpe?g)$/i.test(f))
const baseOf = (f) => f.replace(/\.[^.]+$/, '').toLowerCase()
const simplify = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const byFile = new Map(files.map((f) => [f, f]))
const byBase = new Map()
for (const f of files) {
  const base = baseOf(f)
  const short = base.replace(/^s_/, '').replace(/_large.*$/, '')
  for (const k of new Set([base, short])) if (!byBase.has(k)) byBase.set(k, f)
}

function resolve(name) {
  const e = explicit[name]
  if (e) {
    const hit = byFile.get(e) ?? byBase.get(baseOf(e))
    if (hit) return hit
  }
  for (const cand of [simplify(name), slugByName.get(name)].filter(Boolean)) {
    if (byBase.has(cand)) return byBase.get(cand)
    for (const [key, f] of byBase) if (key.startsWith(cand + '-')) return f
  }
  return undefined
}

const used = new Set()
const missing = []
for (const n of [...names].sort((a, b) => a.localeCompare(b, 'fr'))) {
  const f = resolve(n)
  if (f) used.add(f)
  else missing.push(n)
}
const unused = files.filter((f) => !used.has(f))

console.log(`Personnages dans l'application : ${names.size}`)
console.log(`Images dans src\\assets\\images  : ${files.length}`)
console.log(`Personnages avec image         : ${names.size - missing.length}`)
console.log(`Personnages SANS image         : ${missing.length}${missing.length ? ' → ' + missing.join(', ') : ''}`)
console.log(`Images non reliées à un perso  : ${unused.length}${unused.length ? ' → ' + unused.join(', ') : ''}`)
console.log(missing.length === 0 ? '\n✅ À jour : tous les personnages ont leur image.' : '\n⚠️  Il manque des images (voir la liste ci-dessus).')
