import atlas from './data/atlas.json'

export const layers = {
  cortex: '大脑皮层',
  basal: '基底节',
  limbic: '边缘系统',
  dien: '间脑与垂体',
  stem: '脑干',
  cerebellum: '小脑',
  white: '白质与传导束',
  csf: '脑室系统',
}
export type Layer = keyof typeof layers
export type Side = 'L' | 'R' | 'M'
export type Hemisphere = 'both' | 'L' | 'R'
export const sideText = { L: '左侧', R: '右侧', M: '中线' }
export type Surface = {
  id: number
  start: number
  vertices: number
  triangles: number
  anchor: number[]
  voxels: number
}
export type Region = Surface & {
  zh: string
  en: string
  source: string
  abbr: string
  side: Side
  note: string
  group: Layer
  section: string
  lobe: string
}
export type Patch = Surface & { patch: string; method: string }
export const regions = atlas.regions as Region[]
export const patches = atlas.patches as Patch[]
export const scale = atlas.scale
export const byId = new Map(regions.map(r => [r.id, r]))
export const groups = (Object.keys(layers) as Layer[]).map(key => ({
  key, title: layers[key], regions: regions.filter(r => r.group === key),
}))
export const nameOf = (r: Region) => (r.side === 'M' ? '' : sideText[r.side] + ' ') + r.zh
export const keyOf = (id: number, patch?: string) => patch ? `${id}:${patch}` : `${id}`
export const surfaces = new Map<string, Surface>([
  ...regions.map(r => [keyOf(r.id), r] as const),
  ...patches.map(p => [keyOf(p.id, p.patch), p] as const),
])
export const inSide = (r: Region, side: Hemisphere) =>
  side === 'both' || r.side === 'M' || side === r.side
export const isOuter = (r: Region) => !!r.lobe || r.id === 2 || r.id === 41

export const parts = {
  额叶: { en: 'Frontal lobe', color: '#e9a08b', note: '中央沟以前、外侧沟上方的大脑区域。涵盖初级运动皮层、前运动区和前额叶等，参与动作、计划与社会行为。' },
  顶叶: { en: 'Parietal lobe', color: '#83c6b5', note: '中央沟后方的皮层区域。整合躯体感觉、视觉与空间信息，参与注意及动作定向。' },
  颞叶: { en: 'Temporal lobe', color: '#e9bd77', note: '位于外侧沟下方。外侧皮层涉及听觉与语义，内侧海马和杏仁核可在边缘系统中单独查看。' },
  枕叶: { en: 'Occipital lobe', color: '#b6a4db', note: '大脑半球后端的主要视觉加工区域，包括距状沟周围的初级视觉皮层和视觉联合区。' },
  小脑: { en: 'Cerebellum', color: '#89acd0', note: '位于枕叶下方、脑干背侧。除协调动作和姿势外，部分后叶区域还与认知、语言和情绪有关。' },
  脑干: { en: 'Brainstem', color: '#cfad92', note: '由中脑、脑桥与延髓组成，包含上下行传导通路、脑神经核及参与觉醒和生命活动的神经网络。' },
}
export type Part = keyof typeof parts
export const partRegions = (name: Part) => regions.filter(r =>
  name === '小脑' ? r.group === 'cerebellum' : name === '脑干' ? r.group === 'stem' : r.lobe === name)
const deepColors = {
  cortex: ['#e19b95'], basal: ['#c3816a', '#d48591', '#df9967', '#bd8ed6'],
  limbic: ['#cf839f', '#d88474', '#cca073'], dien: ['#a090c6', '#b896ca', '#918dbe'],
  stem: [parts.脑干.color, '#d8ac84'], cerebellum: [parts.小脑.color, '#8cafce', '#85aaca'],
  csf: ['#60b7d9', '#74c5dc'], white: ['#e7d9bf', '#ebdfc4'],
}
export function regionColor(r: Region) {
  const lobe = parts[r.lobe as Part]
  if (lobe) return lobe.color
  const options = deepColors[r.group]
  return options[r.id % options.length]
}
export const nodeColors = ['#cc522c', '#007d82', '#7852bc', '#bd7804', '#306db1', '#bf4583']
export const nodeFills = ['#fa8050', '#2fbaba', '#a888ed', '#f1b745', '#62a3ea', '#e980b0']
export const categories = { behavior: '行为与临床', dopamine: '多巴胺通路', network: '大尺度功能网络' }
export type Evidence = { note: string; refs: string[] }
export type NodeInfo = { zh: string; en: string; ids: number[]; patch?: string; proxy?: string }
export type CircuitNode = NodeInfo & Evidence & { key: string }
export type Link = Evidence & {
  from: string
  to: string
  type: 'projection' | 'association' | 'portal'
  basis: string
  curve?: number
}
export type Circuit = {
  id: string
  category: keyof typeof categories
  zh: string
  en: string
  terms: string
  intro: string
  clinic: string
  caveat: string
  refs: string[]
  nodes: CircuitNode[]
  links: Link[]
}
export type Reference = {
  pmid: string; authors: string; title: string; journal: string
  year: string; doi: string; kind: string
}
export const getRefs = (topic: Circuit) => [...new Set([
  ...topic.refs, ...topic.nodes.flatMap(n => n.refs), ...topic.links.flatMap(l => l.refs),
])]
export const linkName = (topic: Circuit, link: Link) => {
  const name = (k: string) => topic.nodes.find(n => n.key === k)!.zh
  return `${name(link.from)} ${link.type === 'association' ? '–' : '→'} ${name(link.to)}`
}
export const approx = (n: CircuitNode) => n.proxy ||
  (surfaces.get(keyOf(n.ids[0], n.patch)) as Patch | undefined)?.method
export type ViewState = {
  side: Hemisphere
  hidden: number[]
  selection: number[]
  part: Part | null
  solo: boolean
  opacity: number
  tint: boolean
  labels: boolean
  peel: boolean
  topic: Circuit | null
  detail: string | null
  highlight: boolean
  links: boolean
}
export const initialView: ViewState = {
  side: 'both', hidden: [], selection: [], part: null, solo: false, opacity: 100,
  tint: true, labels: true, peel: false, topic: null, detail: null, highlight: true, links: true,
}
export function visible(r: Region, v: ViewState) {
  return inSide(r, v.side) && (!v.solo || v.selection.includes(r.id)) &&
    !v.hidden.includes(r.id) && (v.opacity > 0 || !isOuter(r) || v.selection.includes(r.id) || !!v.topic)
}

const normalize = (value: string) => value.toLowerCase().replace(/[\s_–·-]/g, '')
export function matches(query: string, ...fields: string[]) {
  return query.toLowerCase().trim().split(/\s+/).every(word =>
    fields.some(value => normalize(value).includes(normalize(word))))
}
export function findRegions(query: string) {
  const q = normalize(query)
  const rank = (r: Region) => [r.zh, nameOf(r), r.en, ...r.abbr.split(' ')].some(
    s => normalize(s) === q) ? 0 : 1
  return regions.filter(r => matches(query, nameOf(r), r.en, r.abbr, r.source, r.section,
    String(r.id), layers[r.group], `${sideText[r.side].slice(0, 1)}${r.zh}`))
    .sort((a, b) => rank(a) - rank(b))
}
