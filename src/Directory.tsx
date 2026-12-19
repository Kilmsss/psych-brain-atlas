import { useMemo, useRef, useState, type RefObject } from 'react'
import {
  ChevronDown, ChevronRight, Database, Eye, EyeOff, Focus, Info, Search,
  SearchX, X,
} from 'lucide-react'
import thumbnails from './data/thumbnails.json'
import {
  byId, categories, findRegions, groups, layers, matches, nameOf, regionColor, regions,
  sideText, type Circuit, type Layer, type Region, type ViewState,
} from './model'

type Props = {
  state: ViewState
  topics: Circuit[]
  searchRef: RefObject<HTMLInputElement | null>
  select: (id: number) => void
  topic: (topic: Circuit) => void
  toggle: (ids: number[]) => void
  only: (ids: number[]) => void
  about: () => void
  close: () => void
}

function EyeToggle({ ids, label, state, toggle }: Pick<Props, 'state' | 'toggle'> & {
  ids: number[]; label: string
}) {
  const n = ids.filter(id => state.hidden.includes(id)).length
  const text = n ? `显示${label}` : `隐藏${label}`
  return <button className={`eye small-icon ${n ? 'muted' : ''}`} title={text} aria-label={text}
    onClick={() => toggle(ids)}>
    {n === ids.length ? <EyeOff/> : <Eye/>}
    {!!n && n !== ids.length && <i/>}
  </button>
}

function Entries({ list, state, select, toggle, results }: Pick<Props, 'state' | 'select' | 'toggle'> & {
  list: Region[]; results?: boolean
}) {
  return <div className={`entries ${results ? 'results' : ''}`}>
    {list.map(r => <div key={r.id} className={'entry' + (state.selection.includes(r.id) ? ' selected' : '')}>
      <button onClick={() => select(r.id)} aria-label={nameOf(r)} title={`${nameOf(r)} · ${r.en}`}>
        <i className="swatch" style={{backgroundColor:regionColor(r)}}/>
        <span>{r.zh}{results && <small>{r.en}</small>}</span>
        {r.side !== 'M' && <em>{sideText[r.side][0]}</em>}
      </button>
      <EyeToggle ids={[r.id]} label={nameOf(r)} state={state} toggle={toggle}/>
    </div>)}
  </div>
}

function AnatomyList(props: Props) {
  const [expanded, setExpanded] = useState<Layer | null>(null)
  const container = useRef<HTMLDivElement>(null)
  return <div className="groups" ref={container}>
    {groups.map(g => {
      const open = expanded === g.key
      const ids = g.regions.map(r => r.id)
      const off = ids.every(id => props.state.hidden.includes(id))
      const sections = [...new Set(g.regions.map(r => r.section))]
      return <div key={g.key} className={`group ${open?'open':''} ${off?'off':''}`}>
        <div className="group-head">
          <button className="group-label" aria-expanded={open} onClick={e => {
            const bar = e.currentTarget
            setExpanded(open ? null : g.key)
            if (!open) requestAnimationFrame(() => {
              if (!container.current) return
              const parent = container.current.closest('.directory-scroll')!
              parent.scrollTo({ top: parent.scrollTop + bar.getBoundingClientRect().top -
                parent.getBoundingClientRect().top - 4 })
            })
          }}>
            <img src={thumbnails[g.key]} alt="" width="45" height="38"/>
            <span>{g.title}</span><small>{ids.length}</small><ChevronRight size={15}/>
          </button>
          <EyeToggle ids={ids} label={g.title} state={props.state} toggle={props.toggle}/>
        </div>
        {open && <div className="sublist">
          <button className="isolate-layer" onClick={() => props.only(ids)}><Focus size={14}/>仅显示此层</button>
          {sections.map(section => sections.length === 1 ?
            <Entries {...props} key={section} list={g.regions}/> :
            <details key={section} open={sections.length < 4 || section === sections[0]}>
              <summary><ChevronRight size={14}/>{section}</summary>
              <Entries {...props} list={g.regions.filter(r => r.section === section)}/>
            </details>)}
        </div>}
      </div>
    })}
  </div>
}

export function Directory(props: Props) {
  const [query, setQuery] = useState('')
  const { state, searchRef, topics } = props
  const q = query.trim()
  const found = useMemo(() => q ? findRegions(q) : [], [q])
  const circuits = useMemo(() => q ? topics.filter(t => matches(q, t.zh,t.en,t.terms,
    categories[t.category],...t.nodes.flatMap(n=>[n.zh,n.en,...n.ids.map(id=>byId.get(id)!.zh)]))) : topics, [q,topics])
  const empty = state.topic ? !circuits.length : q && !found.length
  const allIds = regions.map(r => r.id)
  return <aside className="directory" aria-label={state.topic ? '环路目录' : '结构目录'}>
    <div className="search-row">
      <label className="search">
        <Search size={18}/>
        <input ref={searchRef} type="text" aria-label={state.topic ? '搜索神经环路' : '搜索脑区'}
          placeholder={state.topic ? '搜索环路、脑区或疾病' : '搜索脑区、英文或缩写'}
          value={query} onChange={e=>setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing) return
            if (e.key === 'Escape') { e.stopPropagation(); setQuery(''); e.currentTarget.blur() }
            if (e.key === 'Enter' && q) {
              if (state.topic && circuits.length) props.topic(circuits[0])
              else if (found.length) props.select(found[0].id)
            }
          }}/>
        {query ? <button onClick={() => {setQuery('');searchRef.current?.focus()}} aria-label="清空搜索">
          <X size={15}/></button> : <kbd>/</kbd>}
      </label>
      <button className="small-icon mobile-only" onClick={props.close} aria-label="关闭目录"><X/></button>
    </div>
    {!state.topic && <div className="list-heading">
      <h2>{q ? '搜索结果' : '解剖图层'}</h2>
      {q ? <span>{found.length} 项</span> :
        <button onClick={() => props.toggle(allIds)}>
          {state.hidden.length ? '全部显示' : '全部隐藏'}
        </button>}
    </div>}
    <div className="directory-scroll" key={q}>
      {!state.topic && !q && <AnatomyList {...props}/>}
      {!state.topic && q && !!found.length && <Entries {...props} list={found} results/>}
      {!!empty && <div className="no-results"><SearchX size={25}/><strong>没有匹配的{state.topic ? '环路' : '结构'}</strong>
        <button onClick={() => setQuery('')}>清空搜索</button></div>}
      {!state.topic && q && !!circuits.length && <div className="cross-heading">相关环路</div>}
      {(!!state.topic || q) && Object.entries(categories).map(([key, name]) => {
        const list = circuits.filter(t => t.category === key)
        return !!list.length && <section key={key} className="topic-list">
          {state.topic && <h2>{name} <span>{list.length}</span></h2>}
          {list.map(t => <button key={t.id} title={t.en} onClick={() => props.topic(t)}
            aria-current={state.topic?.id === t.id}>
            <i/>{t.zh}{state.topic?.id === t.id ? <ChevronDown size={16}/> : <ChevronRight size={15}/>}
          </button>)}
        </section>
      })}
    </div>
    <button className="source" onClick={props.about} title="图谱来源与许可">
      <Database size={16}/><span>SPL/NAC 2017</span><em>·</em>
      {regions.length} 个结构<Info size={15}/>
    </button>
  </aside>
}

export const layerName = (region: Region) => layers[region.group]
