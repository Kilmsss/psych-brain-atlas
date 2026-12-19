import {
  Box3, BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, MeshBasicMaterial,
  OrthographicCamera, Quaternion, Raycaster, Scene, ShaderMaterial, Vector2,
  Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  byId, initialView, isOuter, keyOf, nodeFills, regionColor, scale, surfaces, visible,
  type Region, type Surface, type ViewState,
} from './model'

export type XYZ = [number, number, number]
export type Frame = {
  width: number; height: number; direction: XYZ; rotation: Matrix4
  project: (p: number[]) => { x: number; y: number }
}
export type Pick = { id: number; node?: string }
export const directions = {
  左侧: [-1, 0, 0], 右侧: [1, 0, 0], 前面: [0, 0, -1], 后面: [0, 0, 1],
  上面: [0, 1, .0001], 下面: [0, -1, .0001],
} satisfies Record<string, XYZ>
const center = new Vector3(0, -7, 7)
const vertexShader = `
  attribute vec2 tissue;
  varying vec3 normalView;
  varying vec2 shade;
  void main(){
    normalView = normalMatrix * normal;
    shade = tissue;
    vec4 mv = modelViewMatrix * vec4(position,1.);
    gl_Position = projectionMatrix * mv;
  }
`
// Camera-relative softbox lighting, with precomputed local curvature and
// multiscale sulcal occlusion. Deep structures don't inherit the cortical AO.
const fragmentShader = `
  uniform vec3 pigment;
  uniform float surfaceAO;
  uniform float opacity;
  uniform float accent;
  varying vec3 normalView;
  varying vec2 shade;
  void main(){
    vec3 n = normalize(normalView);
    vec3 light = normalize(vec3(-.45,.68,.72));
    float diffuse = clamp(.22 + dot(n,light)*.78,0.,1.);
    float gloss = pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),24.);
    float rim = pow(1.-clamp(n.z,0.,1.), 3.);
    float occ = mix(smoothstep(.17,.66,shade.y),smoothstep(.21,.93,shade.x),surfaceAO);
    float ao = 1.-occ*.71;
    vec3 reflected = pigment*(.39+.74*diffuse+.08*n.y)*ao;
    reflected += vec3(.105*gloss + .09*rim + .018)*ao;
    reflected += accent*rim*pigment*.72;
    gl_FragColor = vec4(reflected,opacity);
    #include <colorspace_fragment>
  }
`

function geometry(data: ArrayBuffer, s: Surface) {
  const coords = new Int16Array(data, s.start, s.vertices * 3)
  const positions = Float32Array.from(coords, x => x / scale)
  const shades = new Uint8Array(data, s.start + s.vertices * 6, s.vertices * 2)
  const indices = new Uint16Array(data, s.start + s.vertices * 8, s.triangles * 3)
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(positions, 3))
  g.setAttribute('tissue', new BufferAttribute(shades, 2, true))
  g.setIndex(new BufferAttribute(indices, 1))
  g.computeVertexNormals()
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

export async function readGeometry() {
  const data = document.getElementById('geometry')!.textContent!.trim()
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0))
  const inflated = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const buffer = await new Response(inflated).arrayBuffer()
  const last = Array.from(surfaces.values()).at(-1)!
  if (last.start + 8*last.vertices + 6*last.triangles !== buffer.byteLength) {
    throw new Error('模型文件不完整，请重新打开完整的图谱文件。')
  }
  return buffer
}

type AtlasMesh = Mesh<BufferGeometry, ShaderMaterial>
type Listener = {
  frame: (frame: Frame) => void
  pick: (item: Pick) => void
  hover: (item: Pick | null, x: number, y: number) => void
  error: (message: string) => void
}

export class AtlasScene {
  private renderer: WebGLRenderer
  private camera = new OrthographicCamera(-100, 100, 100, -100, 1, 1500)
  private controls: OrbitControls
  private layers = {
    inner: new Scene(), cortex: new Scene(), parent: new Scene(),
    corticalNodes: new Scene(), focus: new Scene(), priority: new Scene(),
  }
  private depth = new MeshBasicMaterial({ colorWrite: false })
  private objects = new Map<string, AtlasMesh>()
  private ray = new Raycaster()
  private state: ViewState = initialView
  private width = 0
  private height = 0
  private press: { x: number; y: number; dragged: boolean } | null = null
  private sizeObserver: ResizeObserver
  private frameId = 0
  private hoverId = 0
  private motionId = 0
  private pixelsPerMM = 1
  private muted = new Color('#bacbd3')
  private dead = false

  constructor(private canvas: HTMLCanvasElement, data: ArrayBuffer, private events: Listener) {
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' })
    if (!context) throw new Error('当前浏览器未启用 WebGL 2。请用新版 Edge 或 Chrome 打开，并开启图形加速。')
    this.renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    this.renderer.autoClear = false
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    for (const [key, g] of surfaces) {
      const material = new ShaderMaterial({
        vertexShader, fragmentShader,
        uniforms: {
          pigment: { value: new Color() }, surfaceAO: { value: 0 },
          accent: { value: 0 }, opacity: { value: 1 },
        },
      })
      const m = new Mesh(geometry(data, g), material)
      m.name = key
      this.objects.set(key, m)
    }
    this.camera.position.copy(center).add(new Vector3(-470, 85, -96))
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.target.copy(center)
    this.controls.minZoom = .45
    this.controls.maxZoom = 18
    this.controls.zoomSpeed = .87
    this.controls.rotateSpeed = .76
    this.controls.screenSpacePanning = true
    this.controls.update()
    this.controls.addEventListener('change', this.request)
    this.controls.addEventListener('start', this.cancelMotion)
    this.sizeObserver = new ResizeObserver(this.resize)
    this.sizeObserver.observe(canvas)
    this.resize()
    canvas.addEventListener('pointerdown', this.down)
    canvas.addEventListener('pointermove', this.move)
    canvas.addEventListener('pointerup', this.up)
    canvas.addEventListener('pointerleave', this.leave)
    canvas.addEventListener('pointercancel', this.leave)
    canvas.addEventListener('webglcontextlost', this.lost)
  }

  private resize = () => {
    const w = this.width = this.canvas.clientWidth
    const h = this.height = this.canvas.clientHeight
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    const labelMargin = w < 570 ? 36 : w < 830 ? 130 : 244
    const verticalMargin = h < 460 ? 134 : w < 670 ? 149 : 175
    const k = this.pixelsPerMM = Math.max(.1, Math.min((w-labelMargin)/187, (h-verticalMargin)/162))
    const lift = h < 460 ? 8 : w < 670 ? 14 : 35
    this.camera.left = -w / (2*k)
    this.camera.right = w / (2*k)
    this.camera.top = (h/2-lift) / k
    this.camera.bottom = (-h/2-lift) / k
    this.camera.updateProjectionMatrix()
    this.request()
  }

  private place(mesh: AtlasMesh, layer: keyof AtlasScene['layers'], r: Region, color: string,
                alpha: number, fade = 0, emphasis = 0) {
    if (alpha <= 0) return
    const m = mesh.material
    m.uniforms.pigment.value.set(color).lerp(this.muted, fade)
    m.uniforms.opacity.value = alpha
    m.uniforms.surfaceAO.value = layer === 'cortex' || (r.group === 'cerebellum' && layer === 'inner') ? .94 : .04
    m.uniforms.accent.value = emphasis
    m.transparent = alpha < 1
    m.depthWrite = alpha === 1
    this.layers[layer].add(mesh)
  }

  update(next: ViewState) {
    const prev = this.state
    this.state = next
    const { selection, topic, highlight, detail, opacity, side } = next
    this.canvas.classList.toggle('peeling', next.peel)
    for (const scene of Object.values(this.layers)) scene.clear()
    const focus = selection.length || topic
    const endocrineCloseUp = topic?.id === 'tida'
    const relevant = topic?.links.find((_, i) => `@${i}` === detail)
    const nodeOf = new Map<number, number>()
    topic?.nodes.forEach((node, index) => {
      for (const id of node.ids) {
        const s = byId.get(id)!.side
        if (s === 'M' || s === side) nodeOf.set(id, index)
      }
    })
    for (const [key, mesh] of this.objects) {
      const surface = surfaces.get(key)!
      const r = byId.get(surface.id)!
      mesh.userData = { id: r.id }
      if (!topic && !visible(r, next)) continue
      const index = nodeOf.get(r.id)
      const node = index === undefined ? undefined : topic?.nodes[index]
      const base = next.tint ? regionColor(r) : r.group === 'cerebellum' ? '#c58d83' : '#e2ad99'
      if (node && highlight && key === keyOf(r.id, node.patch)) {
        mesh.userData.node = node.key
        const active = !detail || detail === node.key || relevant?.from === node.key || relevant?.to === node.key
        // This is a through-view, not a cut surface. Keep the cortex from
        // occluding a subcortical target and raise the selected node last.
        const raise = detail === node.key || (relevant && active && !isOuter(r))
        const layer = raise ? 'priority' : isOuter(r) ? 'corticalNodes' : 'focus'
        this.place(mesh, layer, r, nodeFills[index!], 1, active ? 0 : .79, active ? 1 : 0)
      } else if (key.includes(':')) {
        continue
      } else if (node && highlight && node.patch && !isOuter(r)) {
        this.place(mesh, 'parent', r, '#a8a9b7', opacity / 100)
      } else if (!topic && selection.includes(r.id)) {
        this.place(mesh, 'focus', r, next.part ? base : '#38b8b2', 1, 0, .9)
      } else if (endocrineCloseUp && (r.group === 'dien' || r.group === 'stem' ||
        [19, 24, 78, 85, 142, 216, 3002, 3003, 3004].includes(r.id))) {
        // Keep the third ventricle, optic chiasm, mammillary bodies and
        // surrounding hypothalamic tissue readable through the temporal lobe.
        this.place(mesh, 'inner', r, base, opacity / 100, .48)
      } else if (focus) {
        this.place(mesh, 'cortex', r, base, opacity / 100 * (endocrineCloseUp ? .18 : 1), topic ? .88 : .64)
      } else if (isOuter(r)) {
        this.place(mesh, 'cortex', r, base, opacity / 100)
      } else {
        this.place(mesh, 'inner', r, base, 1)
      }
    }
    // The habit / goal comparison intentionally keeps the same camera, even
    // after the learner has rotated or zoomed the example.
    const compare = ['habit', 'goal'].includes(topic?.id ?? '') && ['habit', 'goal'].includes(prev.topic?.id ?? '')
    if (topic && topic !== prev.topic && !compare) {
      this.home()
    } else if (topic && side !== prev.side) {
      const d = this.eye()
      this.look([side === 'L' ? -Math.abs(d.x) : Math.abs(d.x), d.y, d.z])
    } else if (!topic && prev.topic && !selection.length) {
      this.home()
    } else if (!topic && next.solo && (!prev.solo || selection !== prev.selection)) {
      this.fit()
    } else if (prev.solo && !next.solo) {
      this.home()
    } else if (!topic && side !== prev.side && side !== 'both') {
      this.look(side === 'L' ? directions.左侧 : directions.右侧)
    } else if (!topic && selection.length === 1 && selection !== prev.selection) {
      const chosen = byId.get(selection[0])!.side
      const sign = chosen === 'R' ? 1 : chosen === 'L' ? -1 : 0
      if (sign*this.eye().x < -.25 || this.camera.zoom > 1.5 || this.controls.target.distanceTo(center) > 35) {
        this.transition(center, new Vector3(sign || -1,.18,-.205),1)
      }
    }
    this.request()
  }

  private eye() {
    return this.camera.position.clone().sub(this.controls.target).normalize()
  }
  private cancelMotion = () => cancelAnimationFrame(this.motionId)
  private transition(to: Vector3, direction: Vector3, zoom: number) {
    this.cancelMotion()
    const target = this.controls.target.clone()
    const original = this.eye()
    const start = performance.now()
    const zoom0 = this.camera.zoom
    const q = new Quaternion().setFromUnitVectors(original, direction.normalize())
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 395
    const tick = (now: number) => {
      const t = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1
      const f = t*t*(3-2*t)
      const d = original.clone().applyQuaternion(new Quaternion().slerp(q, f))
      this.controls.target.lerpVectors(target, to, f)
      this.camera.position.copy(this.controls.target).addScaledVector(d, 480)
      this.camera.zoom = zoom0 + (zoom - zoom0)*f
      this.camera.updateProjectionMatrix()
      this.controls.update()
      this.request()
      if (t < 1) this.motionId = requestAnimationFrame(tick)
    }
    this.motionId = requestAnimationFrame(tick)
  }
  look(dir: XYZ) {
    this.transition(this.controls.target.clone(), new Vector3(...dir), this.camera.zoom)
  }
  home() {
    const { topic, side } = this.state
    const s = side === 'R' ? 1 : -1
    if (topic?.id === 'tida') {
      this.transition(new Vector3(-2,-20,-14), new Vector3(s,.07,.22), 3.4)
    } else {
      const eye = topic ? new Vector3(s*.69, -.13, -.76) : new Vector3(s, .18, -.205)
      this.transition(center, eye, 1)
    }
  }
  fit() {
    const { priority, focus, corticalNodes } = this.layers
    const items = priority.children.length ? priority.children : [...focus.children,...corticalNodes.children]
    if (!items.length) return this.home()
    const bounds = new Box3()
    for (const mesh of items) bounds.union((mesh as AtlasMesh).geometry.boundingBox!)
    const maxSize = bounds.getSize(new Vector3()).length()
    const k = Math.min(this.width*.82, this.height*.73) / (this.pixelsPerMM * Math.max(8, maxSize))
    this.transition(bounds.getCenter(new Vector3()), this.eye(), Math.min(16, Math.max(1, k)))
  }
  zoom(factor: number) {
    this.cancelMotion()
    this.camera.zoom = Math.max(.45, Math.min(18, this.camera.zoom * factor))
    this.camera.updateProjectionMatrix()
    this.request()
  }
  private request = () => {
    if (!this.frameId && !this.dead) this.frameId = requestAnimationFrame(this.draw)
  }
  private draw = () => {
    this.frameId = 0
    const width = this.width, height = this.height
    if (!width || !height) return
    const gl = this.renderer
    gl.clear()
    for (const scene of Object.values(this.layers)) {
      if (!scene.children.length) continue
      if (scene !== this.layers.inner && scene !== this.layers.cortex) gl.clearDepth()
      if ((scene.children[0] as AtlasMesh).material.transparent) {
        // Only the frontmost surface contributes transparency. Otherwise two
        // hundred nested meshes would obscure every deep nucleus.
        scene.overrideMaterial = this.depth
        gl.render(scene, this.camera)
        scene.overrideMaterial = null
      }
      gl.render(scene, this.camera)
    }
    this.camera.updateMatrixWorld()
    const rotation = new Matrix4().extractRotation(this.camera.matrixWorldInverse)
    const matrix = new Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)
    const project = (p: number[]) => {
      const v = new Vector3().fromArray(p).applyMatrix4(matrix)
      return { x: (1 + v.x)*width/2, y: (1 - v.y)*height/2 }
    }
    this.events.frame({ width, height, rotation, project, direction: this.eye().toArray() as XYZ })
  }
  private pick(e: PointerEvent): Pick | null {
    const rect = this.canvas.getBoundingClientRect()
    this.ray.setFromCamera(new Vector2(
      2*(e.clientX-rect.x)/rect.width - 1, 1-2*(e.clientY-rect.y)/rect.height,
    ), this.camera)
    const first = (scene: Scene) => this.ray.intersectObjects(scene.children, false)[0]?.object
    let hit = first(this.layers.priority) || first(this.layers.focus) || first(this.layers.corticalNodes)
    if (!hit && !this.state.topic) {
      const {inner,cortex} = this.layers
      hit = this.state.opacity <= 40 ? first(inner) || first(cortex)
        : this.ray.intersectObjects([...cortex.children,...inner.children], false)[0]?.object
    }
    return hit ? hit.userData as Pick : null
  }
  private down = (e: PointerEvent) => {
    this.press = { x: e.clientX, y: e.clientY, dragged: e.button !== 0 || !e.isPrimary }
    this.events.hover(null, 0, 0)
  }
  private up = (e: PointerEvent) => {
    if (this.press && !this.press.dragged) {
      const hit = this.pick(e)
      if (hit) this.events.pick(hit)
    }
    this.press = null
  }
  private move = (e: PointerEvent) => {
    if (this.press) {
      if (Math.hypot(e.clientX-this.press.x, e.clientY-this.press.y) > 4) this.press.dragged = true
      return
    }
    if (e.pointerType !== 'mouse') return
    cancelAnimationFrame(this.hoverId)
    this.hoverId = requestAnimationFrame(() => {
      if (!this.press) this.events.hover(this.pick(e), e.offsetX, e.offsetY)
    })
  }
  private leave = () => {
    this.press = null
    cancelAnimationFrame(this.hoverId)
    this.events.hover(null, 0, 0)
  }
  private lost = () => this.events.error('图形上下文已中断。请重新打开图谱，或关闭其他占用显卡的应用。')
  dispose() {
    this.dead = true
    this.cancelMotion()
    cancelAnimationFrame(this.frameId)
    cancelAnimationFrame(this.hoverId)
    this.sizeObserver.disconnect()
    this.controls.dispose()
    this.canvas.removeEventListener('pointerdown', this.down)
    this.canvas.removeEventListener('pointermove', this.move)
    this.canvas.removeEventListener('pointerup', this.up)
    this.canvas.removeEventListener('pointerleave', this.leave)
    this.canvas.removeEventListener('pointercancel', this.leave)
    this.canvas.removeEventListener('webglcontextlost', this.lost)
    for (const obj of this.objects.values()) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
    this.depth.dispose()
    this.renderer.dispose()
  }
}
