import { useEffect, useRef } from 'react'
import {
  ArrowLeft, ArrowRight, ArrowRightLeft, BookOpen, ChevronRight, Crosshair, EyeOff,
  Focus, Info, Layers, X,
} from 'lucide-react'
import { layerName } from './Directory'
import {
  approx, byId, categories, getRefs, inSide, linkName, nameOf, nodeColors, parts,
  regionColor, sideText, type Circuit, type Link, type ViewState,
} from './model'

type Props = {
  view: ViewState
  topics: Circuit[]
  select: (id: number) => void
  switchTo: (t: Circuit) => void
  choose: (key: string | null) => void
  refs: (ids: string[], title: string) => void
  close: () => void
  fit: () => void
  isolate: () => void
  hide: () => void
}

function AnatomyCard(props: Props) {
  const {view:v} = props
  const r = byId.get(v.selection[0])!
  const group = v.part ? parts[v.part] : null
  const list = v.selection.map(id => byId.get(id)!).filter(row => inSide(row, v.side))
  const related = props.topics.filter(t => t.nodes.some(n=>n.ids.some(id=>v.selection.includes(id))))
  return <>
    <div className="eyebrow"><span className="swatch" style={{backgroundColor:group?.color || regionColor(r)}}/>
      {group ? '解剖分区' : `${layerName(r)}  /  ${sideText[r.side]}`}</div>
    <h2>{v.part || r.zh}</h2>
    <p className="latin">{group?.en || r.en}</p>
    <div className="anatomy-tools">
      <button onClick={props.isolate} aria-pressed={v.solo}><Focus/>{v.solo ? '退出单显' : '单独显示'}</button>
      <button onClick={props.fit}><Crosshair/>聚焦</button>
      <button onClick={props.hide}><EyeOff/>隐藏</button>
    </div>
    <section className="text-block">
      <h3>位置与功能</h3>
      <p>{group?.note || r.note}</p>
    </section>
    {group ? <section className="text-block">
      <h3>包含结构 <small>{list.length}</small></h3>
      {list.map(row => <button key={row.id} className="related" onClick={() => props.select(row.id)}>
        {nameOf(row)}<ChevronRight size={15}/></button>)}
    </section> : <>
      <dl className="meta">
        <dt>解剖分组</dt><dd>{r.section}</dd>
        <dt>常用检索</dt><dd>{r.abbr}</dd>
        <dt>图谱标签</dt><dd>SPL/NAC · {r.id}</dd>
      </dl>
      {!!related.length && <section className="text-block">
        <h3>相关环路</h3>
        {related.map(t => <button key={t.id} className="related" onClick={() => props.switchTo(t)}>
          {t.zh}<ChevronRight size={15}/></button>)}
      </section>}
    </>}
    <p className="fine-print">结构取自单例 MRI 分割，表面经过平滑。功能描述用于学习，不代表个体功能定位。</p>
  </>
}

function LinkGlyph({type}:{type: Link['type']}) {
  return type === 'projection' ? <ArrowRight size={17}/> : <i className={`glyph ${type}`}/>
}

function CircuitCard({view: v, topics, choose, switchTo, refs, select}: Props) {
  const t = v.topic!
  const node = t.nodes.find(n => n.key === v.detail)
  const link = t.links.find((_, i) => `@${i}` === v.detail)
  const evidence = node || link
  const title = node?.zh || (link ? linkName(t, link) : t.zh)
  const sources = evidence?.refs || getRefs(t)
  const pair = t.id === 'habit' ? 'goal' : t.id === 'goal' ? 'habit' : null
  const compare = pair && topics.find(topic => topic.id === pair)
  const selected = node && byId.get(node.ids.find(id => inSide(byId.get(id)!, v.side))!)!
  return <>
    {evidence ? <button className="back" onClick={() => choose(null)}>
      <ArrowLeft size={15}/>{t.zh}
    </button> : <div className="eyebrow">{categories[t.category]}</div>}
    <h2 className={link ? 'connection-title' : ''}>{title}</h2>
    <p className="latin">{node?.en || link?.basis || t.en}</p>
    <p className="summary">{evidence?.note || t.intro}</p>
    {node && approx(node) && <div className="note-box"><b>近似示意</b>{approx(node)}</div>}
    {link && <div className="note-box"><b>{link.type === 'association' ? '功能关联' : link.type === 'portal' ?
      '血液运输' : '投射方向示意'}</b>
      {link.type === 'association' ? '虚线表示研究中的相关或共同参与，不指定因果方向或直接解剖连接。' :
        link.type === 'portal' ? '点线表示垂体门脉系统内的运输，并非神经轴突。' :
        '箭头表示投射关系。曲线仅连接解剖地标，不是该受试者的实际纤维路径。'}
    </div>}
    <div className="reference-row">
      <button className="refs-button" onClick={() => refs(sources, title)}>
        <BookOpen size={16}/>文献依据 <span>{sources.length}</span>
      </button>
      {compare && !evidence && <button className="compare" onClick={() => switchTo(compare)}>
        <ArrowRightLeft size={15}/>{pair === 'goal' ? '对照目标导向' : '对照习惯'}
      </button>}
    </div>
    {selected && <section className="text-block">
      <h3>对应图谱结构</h3>
      <button className="related" onClick={() => select(selected.id)}>{nameOf(selected)}<Layers size={16}/></button>
      <p>{selected.note}</p>
    </section>}
    {!node && <section className="text-block nodes-block">
      <h3>{link ? '连接两端' : '关键脑区'}<small>{link ? '2' : t.nodes.length}</small></h3>
      {t.nodes.map((n,i) => (!link || [link.from, link.to].includes(n.key)) &&
        <button className="node-row" key={n.key} onClick={() => choose(n.key)}>
          <i className="swatch" style={{background:nodeColors[i]}}/>
          <span>{n.zh}</span>{approx(n) && <small>近似</small>}<ChevronRight size={15}/>
        </button>)}
    </section>}
    {!link && <section className="text-block">
      <h3>{node ? '相关连接' : '连接与证据'}</h3>
      {t.links.map((l,i) => (!node || [l.from,l.to].includes(node.key)) &&
        <button className="edge-row" key={i} onClick={() => choose(`@${i}`)}>
          <LinkGlyph type={l.type}/><span>{linkName(t,l)}<small>{l.basis}</small></span>
          <ChevronRight size={15}/>
        </button>)}
    </section>}
    {!evidence && <>
      <section className="text-block"><h3>精神科关联</h3><p>{t.clinic}</p></section>
      <section className="text-block"><h3>证据边界</h3><p>{t.caveat}</p></section>
      <p className="fine-print"><Info size={13}/>双侧结构以所选一侧示教，中线结构保留。标注不对应实测纤维走行。</p>
    </>}
  </>
}

export function Inspector(props: Props) {
  const ref = useRef<HTMLElement>(null)
  const v = props.view
  useEffect(() => { ref.current?.scrollTo(0,0) }, [v.selection,v.topic,v.detail])
  return <aside className="inspector" aria-label="知识卡">
    <button className="small-icon close-card" aria-label="关闭知识卡" onClick={props.close}><X/></button>
    <article ref={ref}>{v.topic ? <CircuitCard {...props}/> : <AnatomyCard {...props}/>}</article>
  </aside>
}
