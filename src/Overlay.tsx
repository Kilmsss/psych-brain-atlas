import { Vector3 } from 'three'
import {
  byId, inSide, keyOf, linkName, nameOf, nodeColors, partRegions, parts,
  surfaces, visible, type Part, type ViewState,
} from './model'
import type { Frame } from './scene'

type Point = { x: number; y: number }
type Pin = Point & {
  key: string; pos: number[]; zh: string; en?: string; color: string; action: () => void
}
type Props = {
  frame: Frame
  state: ViewState
  onPart: (part: Part) => void
  onDetail: (key: string) => void
  onInfo: () => void
}

// Layout in two gutters with collision constraints recalculated in screen
// space. The endpoints stay in 3D; only the text travels to the gutters.
function layout(pins: Pin[], w: number, h: number, topic: boolean) {
  const compact = w < 760
  const top = h < 440 ? 69 : 97
  const bottom = h - (h < 440 ? 71 : 99)
  const byX = [...pins].sort((a,b) => a.x - b.x)
  const center = pins.filter(p => p.x < w/2).length
  const count = Math.min(Math.ceil(pins.length / 2), Math.max(Math.floor(pins.length / 2), center))
  const pad = Math.min(w*.245, compact ? 103 : topic ? 143 : Math.max(124, w*.17))
  return [byX.slice(0,count), byX.slice(count)].flatMap((group, side) => {
    const dir = side ? 1 : -1
    const gap = Math.min(compact ? 39 : 75, (bottom - top) / Math.max(1, group.length-1))
    let last = top - gap
    return group.sort((a,b) => a.y - b.y).map((pin,i) => {
      const tx = side ? w - pad : pad
      const offset = (i-(group.length-1)/2) * (compact ? 23 : 47)
      const ty = Math.min(bottom-(group.length-i-1)*gap, Math.max(last+gap, pin.y+offset))
      last = ty
      const elbow = tx - dir * Math.max(9, Math.min(52, dir*(tx-pin.x)*.37))
      return { ...pin, tx, ty, dir, path: `M${pin.x},${pin.y} L${elbow},${ty} H${tx}` }
    })
  })
}

function markers({frame, state: v, onPart, onDetail, onInfo}: Props): Pin[] {
  if (v.topic) {
    return v.topic.nodes.map((n, i) => {
      const id = n.ids.find(k => inSide(byId.get(k)!, v.side))!
      const pos = surfaces.get(keyOf(id, n.patch))!.anchor
      return { ...frame.project(pos), pos, key: n.key, zh: n.zh, color: nodeColors[i],
        action: () => onDetail(n.key) }
    })
  }
  if (v.selection.length) {
    const list = v.selection.map(id => byId.get(id)!).filter(r => visible(r, v))
    if (!list.length) return []
    const r = list.find(r => r.side === (frame.direction[0] > 0 ? 'R' : 'L')) || list[0]
    const part = v.part && parts[v.part]
    return [{ ...frame.project(r.anchor), pos: r.anchor, key: `${r.id}`,
      zh: v.part || nameOf(r), en: part ? part.en : r.en, color: '#00756e', action: onInfo }]
  }
  const right = v.side === 'R' || (v.side === 'both' && frame.direction[0] > 0)
  const lobeLandmarks: Record<Part, number> = {
    额叶: right ? 2027 : 1027, 顶叶: right ? 2029 : 1029, 颞叶: right ? 2015 : 1015,
    枕叶: right ? 2011 : 1011, 小脑: right ? 366 : 332, 脑干: 61,
  }
  return (Object.keys(parts) as Part[]).flatMap(zh => {
    let r = byId.get(lobeLandmarks[zh])!
    if (!visible(r, v)) {
      const next = partRegions(zh).filter(k => visible(k, v)).sort((a,b) => b.voxels-a.voxels)[0]
      if (!next) return []
      r = next
    }
    return [{ ...frame.project(r.anchor), pos: r.anchor, key: zh, zh, en: parts[zh].en,
      color: parts[zh].color, action: () => onPart(zh) }]
  })
}

function Connections({state, frame, pins, choose}: {
  state: ViewState; frame: Frame; pins: Pin[]; choose: (key: string) => void
}) {
  const topic = state.topic!
  return topic.links.map((link, i) => {
    const a = pins.find(p => p.key === link.from)!
    const b = pins.find(p => p.key === link.to)!
    const mid = a.pos.map((n,j) => (n + b.pos[j]) / 2)
    const dy = b.pos[1]-a.pos[1], dz = b.pos[2]-a.pos[2]
    const length = Math.max(1, Math.hypot(dz,dy))
    const bend = link.curve ?? Math.min(16, length*.33)
    mid[1] += bend*dz/length
    mid[2] -= bend*dy/length
    const c = frame.project(mid)
    // When small nuclei overlap in projection, bow the schematic connector
    // outside the pins so that its arrowhead remains visible and selectable.
    const dx = b.x-a.x, dys = b.y-a.y
    const gap = Math.hypot(dx,dys)
    if (gap < 47 && gap > .1) {
      const x = (a.x+b.x)/2, y = (a.y+b.y)/2
      const arc = ((c.x-x)*dys - (c.y-y)*dx)/gap
      const delta = Math.max(0, 39 - gap*.36 - Math.abs(arc)) * Math.sign(arc || 1)
      c.x += delta*dys/gap
      c.y -= delta*dx/gap
    }
    const path = `M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`
    const t = gap < 47 ? .5 : .6
    const point = (a: number,b: number,c: number) => (1-t)**2*a + t*t*b + 2*(1-t)*t*c
    const angle = Math.atan2((1-t)*(c.y-a.y)+t*(b.y-c.y),(1-t)*(c.x-a.x)+t*(b.x-c.x))*180/Math.PI
    const id = `@${i}`
    const related = !state.detail || [id, link.from, link.to].includes(state.detail)
    const tint = link.type === 'portal' ? '#a43f70' : link.type === 'association' ? '#525583' : '#106168'
    const dash = link.type === 'association' ? '6 6' : link.type === 'portal' ? '2 5' : undefined
    const action = () => choose(id)
    return <g key={id} className="pathway" opacity={related ? 1 : .36}
      onClick={action} tabIndex={0} role="button" aria-label={linkName(topic, link)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') action() }}>
      <title>{linkName(topic, link)} · {link.basis}</title>
      <path d={path} stroke="white" strokeWidth="5.4" opacity=".86" fill="none"/>
      <path className="link-stroke" d={path} stroke={tint} strokeWidth={id === state.detail ? 3.8 : 2.6}
        strokeDasharray={dash} strokeLinecap="round" fill="none" />
      {link.type === 'projection' && <path d="M-6 -6 L8 0 L-6 6 L-3 0Z" fill={tint}
        transform={`translate(${point(a.x,b.x,c.x)} ${point(a.y,b.y,c.y)}) rotate(${angle})`}/>}
      <path d={path} strokeWidth="16" stroke="transparent" fill="none" pointerEvents="stroke"/>
    </g>
  })
}

export function Overlay(props: Props) {
  const { state: v, frame } = props
  const {width:w, height:h} = frame
  if (!v.labels && (!v.topic || !v.links)) return null
  const pins = markers(props)
  const shown = pins.filter(p => p.x >= 0 && p.y >= 0 && p.x <= w && p.y <= h)
  const labels = v.labels ? layout(shown, w, h, !!v.topic) : []
  return <div className="annotations">
    <svg width={w} height={h} className="lines">
      {v.topic && v.links && <Connections state={v} frame={frame} pins={pins} choose={props.onDetail}/>}
      {labels.map(p => <g key={p.key} fill="none">
        <path d={p.path} stroke="#ffffffb8" strokeWidth="2.8"/>
        <path d={p.path} stroke="#63777e" strokeWidth="1.1"/>
      </g>)}
      {shown.map(p => <g key={p.key} className="anchor" onClick={p.action}>
        <circle cx={p.x} cy={p.y} r={v.detail === p.key ? 10 : 7} fill="#ffffff66"/>
        <circle cx={p.x} cy={p.y} r={v.topic ? 4.8 : 4.2} fill={v.topic ? p.color : '#41575f'} stroke="#fff" strokeWidth="2"/>
      </g>)}
    </svg>
    {labels.map(p => <button key={p.key}
      className={`callout ${p.dir < 0 ? 'leftward' : 'rightward'} ${v.topic || v.selection.length ? 'named' : ''}`}
      style={{ left:p.tx, top:p.ty, maxWidth:Math.min(p.tx, w-p.tx)-2 }}
      onClick={p.action} aria-pressed={v.detail === p.key}>
      <span>{p.zh}</span>
      {p.en && w >= 780 && h >= 475 && <small>{p.en}</small>}
    </button>)}
  </div>
}

// A cube in the same right/superior/posterior frame as the real anatomy.
export function Compass({ frame }: { frame: Frame }) {
  const faces: {depth:number; points:string; x:number; y:number; label:string}[] = []
  const names = [['左','右'],['下','上'],['前','后']]
  for (let axis=0;axis<3;axis++) {
    const coord = frame.direction[axis]
    if (Math.abs(coord) < .005) continue
    const sign = Math.sign(coord)
    const corners = [[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j]) => {
      const vec = new Vector3().setComponent(axis,sign).setComponent((axis+1)%3,i)
        .setComponent((axis+2)%3,j).applyMatrix4(frame.rotation)
      return { x:34+vec.x*18, y:34-vec.y*18 }
    })
    faces.push({depth:Math.abs(coord), points:corners.map(p=>`${p.x},${p.y}`).join(' '),
      x:(corners[0].x+corners[2].x)/2, y:(corners[0].y+corners[2].y)/2,
      label:names[axis][sign > 0 ? 1 : 0]})
  }
  return <svg viewBox="0 0 68 68" width="68" height="68" aria-hidden>
    {faces.map(f => <g key={f.label}>
      <polygon points={f.points} stroke="#82979b" strokeWidth="1.1" strokeLinejoin="round"
        fill={f.depth > .62 ? '#fafdfd' : f.label === '上' ? '#ddf1ee' : '#dce5e8'}/>
      {f.depth > .40 && <text x={f.x} y={f.y} textAnchor="middle" dominantBaseline="central"
        fontSize={f.depth > .7 ? 13 : 9} fontWeight={600} fill="#3c5e66">{f.label}</text>}
    </g>)}
  </svg>
}
