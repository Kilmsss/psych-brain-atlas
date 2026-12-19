import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, CircleHelp, Database, Search, X } from 'lucide-react'
import { matches, regions, type Reference } from './model'

export type Modal = { kind:'help' } | { kind:'about' } | { kind:'refs'; ids?: string[]; title?: string }

function Bibliography({ rows }: { rows:Reference[] }) {
  const [q,setQ] = useState('')
  const results = rows.filter(r => matches(q,r.pmid,r.title,r.authors,r.year,r.doi,r.kind,r.journal))
  return <>
    {rows.length > 6 && <label className="search">
      <Search size={16}/><input aria-label="搜索文献" value={q} placeholder="搜索标题、作者、年份、PMID 或 DOI"
        onChange={e=>setQ(e.target.value)}/>
      {q && <button onClick={()=>setQ('')} aria-label="清空文献搜索"><X size={16}/></button>}
    </label>}
    <p className="fine-print">{results.length} 篇文献 · 题录可离线查阅，打开 PubMed 或 DOI 需要联网。</p>
    <ol className="references">
      {results.map(r => <li key={r.pmid}>
        <div className="ref-kind">{r.kind}</div>
        <h3 lang="en">{r.title}</h3>
        <p>{r.authors} · {r.journal} · {r.year}</p>
        <div className="outlinks">
          <a href={`https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/`} rel="noreferrer" target="_blank">
            PMID: {r.pmid}<ArrowUpRight size={13}/></a>
          {r.doi && <a href={`https://doi.org/${r.doi}`} rel="noreferrer" target="_blank">
            DOI: {r.doi}<ArrowUpRight size={13}/></a>}
        </div>
      </li>)}
    </ol>
    {!results.length && <p>没有匹配的题录，请尝试作者姓氏或编号。</p>}
  </>
}

function About() {
  return <div className="copy">
    <h3>SPL/NAC Brain Atlas · 2017 年 1 月版</h3>
    <p>模型源于一位 42 岁健康男性志愿者的 MRI。原作者用 FreeSurfer 分区并手工修订，提供 1 毫米各向同性标签图。这里重建了其中 {regions.length} 个有体素的脑及相关结构标签，左右分计，未包括头颈肌肉等组织。</p>
    <p>本教学版在同一受试者空间内提取并平滑表面。目录按学习需要归类，部分结构可涉及多个系统。颜色表示分区或选中状态，不代表真实色泽、激活强弱或病变。缩写只用于检索，不能代替功能定位。</p>
    <h3>原始分割与近似标注</h3>
    <p>原始标签可在解剖知识卡中查到编号。没有独立分割的脑区以邻近解剖地标或父结构内的局部范围示意。点选带「近似」的节点可查看所用地标。没有把标准空间的功能坐标直接套用到本例。</p>
    <p>这是独立制作的修改版，用于解剖学习和文献导读。不是患者影像、诊断依据或手术导航工具。</p>
    <a href="https://www.openanatomy.org/atlas-pages/atlas-spl-nac-brain.html" target="_blank" rel="noreferrer">
      Open Anatomy 图谱原始说明 <ArrowUpRight size={14}/></a>
    <details><summary>作者、资助信息与开源许可</summary>
      <pre>{document.getElementById('credits')?.textContent}</pre>
    </details>
  </div>
}

export function Dialogs({modal, close, references}: {
  modal:Modal; close:()=>void; references: Record<string, Reference>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={close}
    onClick={e=>{if (e.target === dialog.current) close()}}>
    <div className="dialog-content">
      <header>
        {modal.kind === 'help' ? <CircleHelp/> : modal.kind === 'about' ? <Database/> : <BookOpen/>}
        <h2 id="dialog-title">{modal.kind === 'help' ? '使用帮助' : modal.kind === 'about' ? '数据来源与许可' :
          modal.title ? `${modal.title} · 文献依据` : '文献库'}</h2>
        <button className="small-icon" aria-label="关闭弹窗" onClick={close}><X/></button>
      </header>
      <div className="dialog-body">
        {modal.kind === 'refs' && <Bibliography rows={modal.ids ? modal.ids.map(k=>references[k]) :
          Object.values(references).sort((a,b)=>b.year.localeCompare(a.year))}/>}
        {modal.kind === 'about' && <About/>}
        {modal.kind === 'help' && <div className="copy">
          <h3>观察与定位</h3>
          <p>按住左键拖动旋转，滚轮缩放，右键拖动平移。触摸屏用单指旋转、双指缩放或平移。点右上方位方块可切换六个标准视角。</p>
          <h3>从表面到深部</h3>
          <p>按 <kbd>/</kbd> 搜索中文、英文或缩写，例如「壳核」或「NAc」。选择结果后可单独显示和聚焦。图层旁的眼睛控制显隐；「剥离」开启时，每次点模型会隐藏一个结构，可撤销。</p>
          <p>全脑状态的透明度滑块调节皮层与大脑白质。选中结构或环路后，它调节周围背景。聚焦时选中区域会透过遮挡显示，关闭选择或点「复位」可回到全脑。</p>
          <h3>读懂环路</h3>
          <p>切换至「神经环路」，以习惯回路为例，先关掉连接观察壳核局部，再打开连接，点箭头或右栏条目查阅依据。切换到目标导向时视角保持不变。</p>
          <p>实线箭头表示文献支持的投射方向，虚线表示功能关联，点线表示门脉运输。曲线是示意，不是个体纤维追踪。高亮、连线与名称可分别关闭。</p>
          <h3>快捷键</h3>
          <p><kbd>Esc</kbd> 退出当前工具或关闭详情，<kbd>R</kbd> 复位至全脑，<kbd>Ctrl Z</kbd> 撤销上次显隐。</p>
        </div>}
      </div>
    </div>
  </dialog>
}
