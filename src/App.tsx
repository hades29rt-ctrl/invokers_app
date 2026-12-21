import { useEffect, useState } from 'react'
import BossesPage from './collection/BossesPage'
import ChasePage from './collection/ChasePage'
import CollectionPage from './collection/CollectionPage'
import Layout, { type Page } from './collection/Layout'
import OverlayPage from './collection/OverlayPage'
import PityPage from './collection/PityPage'
import { BOSSES } from './collection/catalog'
import { useChase } from './collection/chase'
import { usePity } from './collection/pity'
import { useCollection } from './collection/useCollection'

export default function App() {
  // L'overlay est la même application ouverte avec #overlay dans une petite fenêtre transparente.
  if (window.location.hash === '#overlay') return <OverlayPage />
  return <MainApp />
}

function MainApp() {
  // La collection est gardée ici pour être partagée entre les pages.
  const collection = useCollection()
  const pity = usePity()
  const chase = useChase()
  const [page, setPage] = useState<Page>('heroes')
  const ownedCount = Object.values(collection.state).filter((e) => e.owned).length

  // Raccourcis clavier globaux (+1 / -1 sur un type d'invocation), envoyés par Electron.
  const { groups, addGroup } = pity
  useEffect(() => {
    return window.invokers?.onPityAdd(({ index, delta }) => {
      const g = groups[index]
      if (g) addGroup(g.id, delta)
    })
  }, [groups, addGroup])

  return (
    <Layout
      page={page}
      onNavigate={setPage}
      ownedCount={ownedCount}
      bossCount={BOSSES.length}
      pityCount={pity.groups.length}
      chaseCount={chase.dungeons.length}
    >
      <div hidden={page !== 'heroes'}>
        <CollectionPage collection={collection} />
      </div>
      <div hidden={page !== 'bosses'}>
        <BossesPage collection={collection} />
      </div>
      <div hidden={page !== 'pity'}>
        <PityPage pity={pity} />
      </div>
      <div hidden={page !== 'chase'}>
        <ChasePage chase={chase} />
      </div>
    </Layout>
  )
}
