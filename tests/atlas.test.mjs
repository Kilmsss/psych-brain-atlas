import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import a from '../src/data/atlas.json' with {type:'json'}
import graph from '../src/data/circuits.json' with {type:'json'}
import papers from '../src/data/references.json' with {type:'json'}

const region = new Map(a.regions.map(r=>[r.id,r]))
const data = readFileSync('assets/atlas.bin')
const surface = (id, patch) => patch ? a.patches.find(p=>p.id===id && p.patch===patch) : region.get(id)

test('分割标签唯一，左右配对、坐标与原始命名一致', () => {
  assert.equal(a.regions.length,236)
  assert.equal(region.size,a.regions.length)
  for (const r of a.regions) {
    assert.ok(r.zh && r.en && r.note && r.source)
    if (r.side === 'M') continue
    assert.ok(r.source.toLowerCase().includes(r.side==='R'?'right':'left'))
    const pair = a.regions.find(s=>s.zh===r.zh && r.side!==s.side)
    assert.ok(pair, r.zh)
    // Even paired labels near the midline can overlap on the x axis.
    if (r.side==='L' && r.voxels>1000) assert.ok(r.anchor[0]<pair.anchor[0],r.zh)
  }
  assert.ok(region.get(35).anchor[1] > region.get(61).anchor[1])
  assert.ok(region.get(1032).anchor[2] < region.get(1011).anchor[2])
  assert.equal(readFileSync('assets/structures.csv','utf8').trim().split('\n').length,237)
})

test('所有实体、教学子区和索引在离线二进制包内完整可读', () => {
  let cursor = 0
  for (const s of [...a.regions,...a.patches]) {
    assert.equal(s.start,cursor)
    assert.ok(s.vertices > 4 && s.triangles > 4 && s.anchor.length===3)
    const min=[Infinity,Infinity,Infinity], max=min.map(n=>-n)
    for(let i=0;i<3*s.vertices;i++){
      const v=data.readInt16LE(cursor+2*i)/a.scale
      min[i%3]=Math.min(v,min[i%3]); max[i%3]=Math.max(v,max[i%3])
    }
    s.anchor.forEach((p,i)=>assert.ok(p>=min[i]-1 && p<=max[i]+1,`anchor #${s.id}`))
    cursor+=s.vertices*8
    for(let i=0;i<s.triangles*3;i++) {
      assert.ok(data.readUInt16LE(cursor)<s.vertices)
      cursor+=2
    }
  }
  assert.equal(cursor, data.length)
})

test('局部着色不是整核替代，壳核后部和尾状核前部分居前连合前后', () => {
  assert.equal(a.patches.length,14)
  for(const p of a.patches) {
    assert.ok(p.voxels>0 && p.voxels<region.get(p.id).voxels && p.method)
  }
  for(const id of [12,51]){
    const pos=surface(id,'post').anchor
    assert.ok(pos[2]>a.ac[2] && Math.abs(pos[0])>Math.abs(region.get(id).anchor[0]))
  }
  for(const id of [11,50]) assert.ok(surface(id,'ant').anchor[2]<a.ac[2])
})

test('15 个主题的每个节点和每条连接均能解析到双侧或中线标签和有效题录', () => {
  assert.equal(new Set(graph.topics.map(t=>t.id)).size,15)
  assert.deepEqual(['behavior','dopamine','network'].map(c=>graph.topics.filter(t=>t.category===c).length),[8,4,3])
  const cited=new Set()
  for (const t of graph.topics) {
    assert.ok(t.clinic && t.intro && t.caveat && t.en && t.zh)
    const nodes=new Set(t.nodes.map(n=>n.key))
    assert.equal(nodes.size,t.nodes.length)
    for(const key of nodes) {
      const n=graph.nodes[key]
      for (const side of ['L','R']) {
        const matches=n.ids.filter(id=>[side,'M'].includes(region.get(id).side))
        assert.equal(matches.length,1,`${key} ${side}`)
        assert.ok(surface(matches[0],n.patch),key)
      }
      assert.ok(t.links.some(l=>l.from===key || l.to===key),key)
    }
    for(const l of t.links){
      assert.ok(nodes.has(l.from) && nodes.has(l.to) && l.from!==l.to)
      assert.ok(['association','projection','portal'].includes(l.type) && l.basis)
      if(t.category==='network') assert.equal(l.type,'association')
      if(l.type==='portal') assert.equal(`${l.from}-${l.to}`,'me-ap')
      if(l.to==='ap') assert.equal(l.type,'portal')
    }
    for(const item of [t,...t.nodes,...t.links]){
      assert.ok(item.refs.length && (item.note || item.intro))
      for(const id of item.refs) {
        const paper=papers[id]
        assert.equal(paper.pmid,id)
        assert.ok(paper.authors && paper.title && paper.journal && paper.kind)
        assert.match(paper.year,/^\d{4}$/)
        if (paper.doi) assert.match(paper.doi,/^10\.\d+\//)
        cited.add(id)
      }
    }
  }
  assert.deepEqual([...cited].sort(),Object.keys(papers).sort())
})
