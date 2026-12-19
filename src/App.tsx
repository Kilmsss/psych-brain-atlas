import { useEffect, useRef, useState } from 'react'
import {
  BookOpen, Brain, CircleHelp, Layers, Maximize, Minimize, PanelLeftClose,
  PanelLeftOpen, Waypoints,
} from 'lucide-react'
import { Directory } from './Directory'
import { Stage } from './Stage'
import { Dialogs, type Modal } from './Dialogs'
import { Inspector } from './Inspector'
import {
  byId, initialView, inSide, partRegions, regions, visible,
  type Circuit, type Part, type Reference, type ViewState,
} from './model'
import type { AtlasScene, Pick } from './scene'

export default function App({topics, references}: {
  topics:Circuit[]; references:Record<string,Reference>
}) {
  const [view, setView] = useState(initialView)
  const [info, setInfo] = useState(false)
  const [history, setHistory] = useState<number[][]>([])
  const [modal, setModal] = useState<Modal | null>(null)
  const [full, setFull] = useState(false)
  const [collapse, setCollapse] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [resetId, setResetId] = useState(0)
  const scene = useRef<AtlasScene>(null)
  const search = useRef<HTMLInputElement>(null)
  const isCircuit = !!view.topic
  const hasCard = info && (!!view.selection.length || isCircuit)
  const change = (patch:Partial<ViewState>) => setView(old=>({...old,...patch}))
  const reset = () => {
    setView(initialView)
    setInfo(false)
    setHistory([])
    setResetId(i=>i+1)
    setMobileMenu(false)
    requestAnimationFrame(()=>scene.current?.home())
  }
  function openSelection(ids:number[], part:Part|null = null) {
    const side = ids.some(id => inSide(byId.get(id)!,view.side)) && !isCircuit ? view.side : 'both'
    change({
      selection:ids, part, side, topic:null, detail:null, peel:false,
      solo:view.solo && !part, opacity:view.selection.length ? view.opacity : 38,
      hidden:view.hidden.filter(id=>!ids.includes(id)),
    })
    setInfo(true)
    setMobileMenu(false)
  }
  function select(id:number) {
    openSelection([id])
  }
  function topic(next:Circuit) {
    const cameFromLeft = !isCircuit && view.selection.length === 1 && byId.get(view.selection[0])?.side === 'L'
    change({
      topic:next, selection:[], part:null, detail:null, peel:false, solo:false,
      side:isCircuit ? view.side : cameFromLeft ? 'L' : 'R',
      opacity:isCircuit ? view.opacity : 41,
      ...(!isCircuit && { labels:true, highlight:true, links:true }),
    })
    setInfo(true)
    setMobileMenu(false)
  }
  function detail(key:string|null) { change({detail:key}); setInfo(true) }
  function close() {
    if (!isCircuit) change({ selection:[], part:null, solo:false, opacity:100 })
    else change({detail:null})
    setInfo(false)
  }
  function setHidden(next:number[], save = true) {
    if (save) setHistory(old=>[...old.slice(-29), view.hidden])
    change({ hidden:next, selection:[], part:null, solo:false, opacity:view.selection.length ? 100 : view.opacity })
    setInfo(false)
  }
  function toggle(ids:number[]) {
    if (ids.some(id=>view.hidden.includes(id))) {
      setHidden(view.hidden.filter(id=>!ids.includes(id)))
    } else setHidden([...view.hidden,...ids])
  }
  function undo() {
    if (isCircuit || !history.length) return
    setHidden(history[history.length-1], false)
    setHistory(old=>old.slice(0,-1))
  }
  function pick(hit:Pick) {
    if (hit.node) detail(hit.node)
    else if (view.peel) toggle([hit.id])
    else select(hit.id)
  }
  function togglePanel() {
    if (matchMedia('(max-width: 1040px)').matches) setMobileMenu(!mobileMenu)
    else setCollapse(!collapse)
  }
  function switchPage(toCircuit:boolean) {
    if (isCircuit !== toCircuit) {
      if (toCircuit) topic(topics[0])
      else reset()
    }
    setCollapse(false)
    if (matchMedia('(max-width: 1040px)').matches) setMobileMenu(true)
  }
  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',onFull)
    return () => document.removeEventListener('fullscreenchange',onFull)
  }, [])
  useEffect(() => {
    const keydown = (e:KeyboardEvent) => {
      if (modal || e.isComposing || e.target instanceof HTMLInputElement || e.altKey) return
      if (e.key === 'Escape') {
        if (mobileMenu) setMobileMenu(false)
        else if (view.peel) change({peel:false})
        else if (view.detail) detail(null)
        else if (hasCard) close()
      } else if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === 'z') {e.preventDefault();undo()}
      } else if (e.key.toLowerCase() === 'r') reset()
      else if (e.key === '/') {
        e.preventDefault()
        setCollapse(false)
        setMobileMenu(matchMedia('(max-width: 1040px)').matches)
        requestAnimationFrame(()=>search.current?.focus())
      }
    }
    window.addEventListener('keydown',keydown)
    return () => window.removeEventListener('keydown',keydown)
  })
  return <div className="atlas-app">
    <header className="topbar">
      <button className="brand" onClick={reset} aria-label="三维脑图谱首页">
        <span><Brain size={26} strokeWidth={1.7}/></span>
        <strong>三维脑图谱</strong><em>NeuroAtlas</em>
      </button>
      <button className="small-icon panel-toggle" title="切换目录" aria-label="切换目录" onClick={togglePanel}>
        {collapse ? <PanelLeftOpen/> : <PanelLeftClose/>}
      </button>
      <nav aria-label="学习模式">
        <button aria-current={!isCircuit ? 'page' : undefined} onClick={()=>switchPage(false)}><Layers/>解剖结构</button>
        <button aria-current={isCircuit ? 'page' : undefined} onClick={()=>switchPage(true)}><Waypoints/>神经环路</button>
      </nav>
      <div className="top-actions">
        <button onClick={()=>setModal({kind:'refs'})} title="文献库" aria-label="文献库"><BookOpen/><span>文献库</span></button>
        <button onClick={()=>setModal({kind:'help'})} title="使用帮助" aria-label="使用帮助"><CircleHelp/><span>帮助</span></button>
        {document.fullscreenEnabled && <><i className="sep"/><button className="full"
          title={full?'退出全屏':'全屏'} aria-label={full?'退出全屏':'全屏'}
          onClick={()=>full ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
          {full?<Minimize/>:<Maximize/>}
        </button></>}
      </div>
    </header>
    <main className={`${collapse?'collapsed':''} ${mobileMenu?'mobile-menu':''}`}>
      {mobileMenu && <button className="scrim" aria-label="收起目录" onClick={()=>setMobileMenu(false)}/>}
      <Directory key={`${isCircuit}-${resetId}`} state={view} topics={topics} searchRef={search}
        topic={topic} select={select} toggle={toggle}
        only={ids=>{
          setHidden(regions.map(r=>r.id).filter(id=>!ids.includes(id)))
          change({opacity:100,peel:false})
          setMobileMenu(false)
        }}
        about={()=>setModal({kind:'about'})} close={()=>setMobileMenu(false)}/>
      <Stage scene={scene} state={view} change={change} reset={reset} pick={pick}
        part={name=>openSelection(partRegions(name).map(r=>r.id),name)} detail={detail}
        info={hasCard} openInfo={()=>setInfo(true)} undo={undo} canUndo={!!history.length}
        empty={!isCircuit && !regions.some(r=>visible(r,view))}/>
      {hasCard && <Inspector view={view} topics={topics} select={select} choose={detail}
        switchTo={topic} close={close} fit={()=>scene.current?.fit()}
        hide={()=>setHidden([...new Set([...view.hidden,...view.selection])])}
        isolate={()=>change({solo:!view.solo})}
        refs={(ids,title)=>setModal({kind:'refs',ids,title})}/>}
    </main>
    {modal && <Dialogs modal={modal} references={references} close={()=>setModal(null)}/>}
  </div>
}
