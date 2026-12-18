'use client'

import { Component, forwardRef, useEffect, useRef, useState } from 'react'
import { useLanguage } from '@/components/layout/LanguageProvider'
import { Plus, Minus } from 'lucide-react'

// This wrapper prevents iOS Safari from crashing by polyfilling WebGPU enums
// BEFORE react-globe.gl/globe.gl code runs (they reference GPUShaderStage.*).
function ensureWebGpuEnums() {
  if (typeof window === 'undefined') return

  // minimal enum polyfills (safe; does NOT enable WebGPU, just prevents reference crash)
  window.GPUShaderStage ??= { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 }
  window.GPUBufferUsage ??= {
    MAP_READ: 1,
    MAP_WRITE: 2,
    COPY_SRC: 4,
    COPY_DST: 8,
    INDEX: 16,
    VERTEX: 32,
    UNIFORM: 64,
    STORAGE: 128,
    INDIRECT: 256,
    QUERY_RESOLVE: 512
  }
  window.GPUMapMode ??= { READ: 1, WRITE: 2 }
  window.GPUTextureUsage ??= {
    COPY_SRC: 1,
    COPY_DST: 2,
    TEXTURE_BINDING: 4,
    STORAGE_BINDING: 8,
    RENDER_ATTACHMENT: 16
  }
}

// Keep search usable if a device refuses a second GL context or loses GPU access.
class EarthBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFailure()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function configureEarth(globe, width, height, initialFill) {
  const renderer = globe.renderer()
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4000000 / (width * height)))
  renderer.setPixelRatio(ratio)
  globe.postProcessingComposer().setPixelRatio(ratio)
  // The React wrapper exposes the scene, not the underlying globeMaterial getter.
  globe.scene().traverse(({ material }) => {
    if (!material?.map?.image?.src?.includes('/earth/')) return
    material.specular?.set(0x000000)
    material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    material.map.needsUpdate = true
  })
  for (const light of globe.lights()) {
    if (light.isAmbientLight) light.color.set(0xffffff)
    if (light.isDirectionalLight) light.intensity = 0.8
  }
  const controls = globe.controls()
  controls.minDistance = 150
  controls.maxDistance = 650
  controls.enableDamping = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Fit the whole sphere in the shorter side, including portrait screens.
  const halfField = Math.tan((globe.camera().fov * Math.PI) / 360) * Math.min(1, width / height)
  const altitude = Math.hypot(1, 1 / (initialFill * halfField)) - 1
  globe.pointOfView({ lat: 37, lng: 8, altitude }, 0)
}

export function ZoomControls({ globe }) {
  const { t } = useLanguage()
  function zoom(factor) {
    const api = globe.current
    if (!api) return
    const { altitude } = api.pointOfView()
    api.pointOfView({ altitude: Math.min(5.5, Math.max(0.5, altitude * factor)) })
  }
  return (
    <div className="earth-zoom">
      <button type="button" aria-label={t('Zoom in')} onClick={() => zoom(0.7)}>
        <Plus size={21} />
      </button>
      <button type="button" aria-label={t('Zoom out')} onClick={() => zoom(1 / 0.7)}>
        <Minus size={21} />
      </button>
    </div>
  )
}

const Globe3D = forwardRef(function Globe3D(
  { className = '', fallback, onBlocked, onGlobeReady, initialFill = 0.945, ...props },
  globeRef
) {
  const { t } = useLanguage()
  const wrapRef = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [Globe, setGlobe] = useState(null)
  const [blocked, setBlocked] = useState(false)
  const [ready, setReady] = useState(false)
  const [texture, setTexture] = useState('/earth/earth-detail.jpg')

  useEffect(() => {
    const node = wrapRef.current
    const ro = new ResizeObserver(([{ contentRect }]) => {
      setSize({ width: Math.floor(contentRect.width), height: Math.floor(contentRect.height) })
    })
    ro.observe(node)
    const lost = () => setBlocked(true)
    node.addEventListener('webglcontextlost', lost, true)
    return () => {
      ro.disconnect()
      node.removeEventListener('webglcontextlost', lost, true)
    }
  }, [])

  useEffect(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) {
      setBlocked(true)
      return
    }
    if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 5400) setTexture('/earth/earth-day.jpg')
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    ensureWebGpuEnums()
    let mounted = true
    import('react-globe.gl')
      .then((m) => {
        if (mounted) setGlobe(() => m.default)
      })
      .catch(() => {
        if (mounted) setBlocked(true)
      })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    if (blocked) {
      onBlocked?.()
      return
    }
    if (ready) return
    const timeout = setTimeout(() => setBlocked(true), 20000)
    return () => clearTimeout(timeout)
  }, [blocked, ready, onBlocked])

  useEffect(() => {
    if (!ready || blocked) return
    const globe = globeRef.current
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) globe.resumeAnimation()
      else globe.pauseAnimation()
    })
    observer.observe(wrapRef.current)
    return () => observer.disconnect()
  }, [ready, blocked, globeRef])

  return (
    <div ref={wrapRef} className={className + ' earth-surface'} data-ready={ready && !blocked}>
      {!ready && !blocked && (
        <span className="earth-loader" role="status">
          {t('Loading Earth…')}
        </span>
      )}
      {blocked
        ? fallback
        : Globe &&
          size.width > 0 &&
          size.height > 0 && (
            <EarthBoundary onFailure={() => setBlocked(true)}>
              <Globe
                ref={globeRef}
                {...size}
                animateIn={false}
                globeImageUrl={texture}
                backgroundColor="rgba(0,0,0,0)"
                atmosphereColor="#9ccfff"
                atmosphereAltitude={0.1}
                globeCurvatureResolution={2}
                rendererConfig={{ antialias: true, alpha: true }}
                onGlobeReady={() => {
                  if (!globeRef.current) return
                  configureEarth(globeRef.current, size.width, size.height, initialFill)
                  setReady(true)
                  onGlobeReady?.()
                }}
                {...props}
              />
            </EarthBoundary>
          )}
    </div>
  )
})
export default Globe3D
