import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  ArrowRight, Blend, BookOpen, Check, ChevronDown, Eraser, Focus, Highlighter, LoaderCircle,
  Minus, Mouse, Palette, Plus, RotateCcw, Scan, Tag, Undo2, Waypoints, X,
} from 'lucide-react'
import { byId, nameOf, type Part, type ViewState } from './model'
import { AtlasScene, directions, readGeometry, type Frame, type Pick } from './scene'
import { Compass, Overlay } from './Overlay'

type Props = {
  scene: RefObject<AtlasScene | null>
  state: ViewState
  change: (value: Partial<ViewState>) => void
  pick: (item: Pick) => void
  part: (value: Part) => void
  detail: (key: string) => void
  reset: () => void
  canUndo: boolean
  undo: () => void
  info: boolean
  openInfo: () => void
  empty: boolean
}

export function Stage(props: Props) {
  const { scene, state: v, change } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props)
  latest.current = props
  const [frame, setFrame] = useState<Frame>()
  const [error, setError] = useState('')
  const [hover, setHover] = useState<{ name:string; x:number; y:number }>()
  const [popup, setPopup] = useState<'opacity' | 'view' | null>(null)
  const topic = v.topic
  const focus = !!(topic || v.selection.length)

  useEffect(() => {
    let stopped = false
    readGeometry().then(data => {
      if (stopped) return
      const instance = new AtlasScene(canvas.current!, data, {
        frame: setFrame,
        pick: hit => latest.current.pick(hit),
        hover: (item, x, y) => {
          if (!item) return setHover(undefined)
          const node = latest.current.state.topic?.nodes.find(n => n.key === item.node)
          const prefix = latest.current.state.peel ? '隐藏 · ' : ''
          setHover({ name: prefix + (node?.zh || nameOf(byId.get(item.id)!)), x, y })
        },
        error: setError,
      })
      scene.current = instance
      instance.update(latest.current.state)
    }).catch(reason => {
      if (!stopped) setError((reason as Error).message || '模型解压失败，请使用新版浏览器。')
    })
    return () => { stopped = true; scene.current?.dispose(); scene.current = null }
  }, [scene])
  useEffect(() => { scene.current?.update(v); setHover(undefined) }, [scene, v])
  useEffect(() => {
    if (!popup) return
    const hide = (e: PointerEvent) => {
      if (!(e.target as Element).closest('[data-popup]')) setPopup(null)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setPopup(null)
      }
    }
    window.addEventListener('pointerdown', hide)
    window.addEventListener('keydown', esc, true)
    return () => { window.removeEventListener('pointerdown', hide); window.removeEventListener('keydown', esc, true) }
  }, [popup])

  return <section className="stage" aria-label="三维解剖工作区">
    <div className="stage-halo" />
    <canvas className="brain-canvas" ref={canvas} aria-label="三维人脑模型，拖动旋转、滚轮缩放、右键拖动平移" />
    {error ? <div className="stage-message" role="alert"><strong>无法显示三维模型</strong>
      <p>{error}</p><button className="primary" onClick={() => location.reload()}>重新加载</button>
    </div> : !frame ? <div className="stage-message loading" role="status">
      <LoaderCircle size={23} className="spin"/>正在载入本地图谱
    </div> : <>
      {props.empty ? <div className="stage-message">
        <strong>当前没有可见结构</strong>
        <button className="primary" onClick={props.reset}>显示全脑</button>
      </div> : <Overlay state={v} frame={frame} onDetail={props.detail} onPart={props.part} onInfo={props.openInfo}/>}
      <div className="stage-options">
        <div className="side-toggle" role="group" aria-label={topic ? '环路标注侧' : '半球显示'}>
          {topic && <span>标注侧</span>}
          {(['both', 'L', 'R'] as const).map(s => s === 'both' && topic ? null :
            <button key={s} aria-pressed={v.side === s} onClick={() => {
              if (v.side === s) return
              const keep = v.selection.some(id => {
                const r = byId.get(id)!
                return s === 'both' || r.side === s || r.side === 'M'
              })
              change({ side:s, ...(keep ? {} : { selection:[], part:null, solo:false }) })
            }}>{s === 'both' ? '全脑' : (s === 'L' ? '左' : '右') + (topic ? '侧' : '半球')}</button>)}
        </div>
        {focus && !props.info && <button className="info-restore" onClick={props.openInfo}>
          <BookOpen size={16}/>{topic?.zh || '结构详情'}
        </button>}
      </div>
      <div className="compass" data-popup>
        <button className="cube" onClick={() => setPopup(popup === 'view' ? null : 'view')}
          title="选择标准视角" aria-label="选择标准视角" aria-expanded={popup === 'view'}>
          <Compass frame={frame}/><ChevronDown size={13}/>
        </button>
        {popup === 'view' && <div className="view-menu pop">
          {(Object.keys(directions) as (keyof typeof directions)[]).map(k =>
            <button key={k} onClick={() => { scene.current?.look(directions[k]); setPopup(null) }}>{k}观</button>)}
        </div>}
      </div>
      <div className="zoom-track">
        <button aria-label="放大" title="放大" onClick={() => scene.current?.zoom(1.24)}><Plus/></button>
        <button aria-label="缩小" title="缩小" onClick={() => scene.current?.zoom(1/1.24)}><Minus/></button>
        <button aria-label="恢复初始视角" title="恢复初始视角，保留图层和选择" onClick={() => scene.current?.home()}><Scan/></button>
      </div>
      {hover && <span className="hover-tip" style={{
        left:Math.min(hover.x+13, frame.width-182), top:Math.max(5,hover.y-45),
      }}>{hover.name}</span>}
      {topic && v.links && <div className="path-legend">
        {topic.links.some(l => l.type === 'projection') && <span><ArrowRight/>投射示意</span>}
        {topic.links.some(l => l.type === 'association') && <span><i/>功能关联</span>}
        {topic.links.some(l => l.type === 'portal') && <span><i className="portal"/>门脉运输</span>}
      </div>}
      {v.peel && <button className="peel-tip" onClick={() => change({peel:false})}>
        点击结构将其隐藏 <X size={14}/>
      </button>}
      <div className="viewer-actions">
        <div className="toolstrip" role="toolbar" aria-label="模型操作">
          {topic && <>
            <button onClick={() => change({highlight:!v.highlight})} aria-label="局部高亮"
              aria-pressed={v.highlight} title="局部高亮"><Highlighter/><span>高亮</span></button>
            <button onClick={() => change({links:!v.links})} aria-label="连接示意"
              aria-pressed={v.links} title="连接示意"><Waypoints/><span>连接</span></button>
          </>}
          <button title="名称标签" aria-label="名称标签" aria-pressed={v.labels}
            onClick={() => change({ labels:!v.labels })}><Tag/><span>标签</span></button>
          {!topic && <button title="切换分区色与自然色" aria-label="分区着色" aria-pressed={v.tint}
            onClick={() => change({ tint:!v.tint })}><Palette/><span>分区色</span></button>}
          <div className="blend" data-popup>
            <button aria-label="透明度" title="调整透明度" aria-expanded={popup === 'opacity'}
              onClick={() => setPopup(popup === 'opacity' ? null : 'opacity')}>
              <Blend/><span>透明度</span>
            </button>
            {popup === 'opacity' && <div className="pop opacity-menu">
              <label htmlFor="opacity">{focus ? '背景不透明度' : '皮层与大脑白质不透明度'}<output>{v.opacity}%</output></label>
              <input type="range" id="opacity" min="0" max="100" value={v.opacity}
                onChange={e => change({opacity:Number(e.target.value)})}/>
              <div>{[0,30,65,100].map(n => <button key={n} onClick={() => change({opacity:n})}
                aria-pressed={v.opacity === n}>{n === v.opacity && <Check size={12}/>}{n}%</button>)}</div>
            </div>}
          </div>
          <i className="sep"/>
          {topic ? <button title="聚焦回路" aria-label="聚焦回路" onClick={() => scene.current?.fit()}>
            <Focus/><span>聚焦</span>
          </button> : <>
            <button title="点选并隐藏结构" aria-label="剥离" aria-pressed={v.peel}
              onClick={() => change({peel:!v.peel})}><Eraser/><span>剥离</span></button>
            <button title="撤销上次显隐" aria-label="撤销上次显隐" disabled={!props.canUndo} onClick={props.undo}><Undo2/></button>
          </>}
          <button title="复位至全脑解剖" aria-label="复位" onClick={props.reset}><RotateCcw/><span>复位</span></button>
        </div>
        <div className="gesture-guide"><Mouse size={14}/> 拖动旋转 <b/> 滚轮缩放 <b/> 右键平移</div>
      </div>
    </>}
  </section>
}
