import { createRoot } from 'react-dom/client'
import App from './App'
import circuits from './data/circuits.json'
import references from './data/references.json'
import type { Circuit, NodeInfo } from './model'
import './app.css'

const nodes: Record<string, NodeInfo> = circuits.nodes
const topics = circuits.topics.map(t => ({
  ...t, nodes:t.nodes.map(n => ({...nodes[n.key], ...n})),
})) as Circuit[]

createRoot(document.getElementById('root')!).render(
  <App topics={topics} references={references}/>
)
