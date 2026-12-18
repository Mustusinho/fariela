'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useLanguage } from '@/components/layout/LanguageProvider'
import 'mapbox-gl/dist/mapbox-gl.css'

const styles = {
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
  streets: 'mapbox://styles/mapbox/standard'
}

const ExploreMap = forwardRef(function ExploreMap(
  {
    view,
    initialCenter,
    destinations,
    selectedDestination,
    showMarkers,
    onPointClick,
    onDestinationClick,
    onReady,
    onSatelliteUnavailable,
    onFailure
  },
  ref
) {
  const { t } = useLanguage()
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const mapboxRef = useRef(null)
  const callbacksRef = useRef({
    onPointClick,
    onDestinationClick,
    onReady,
    onSatelliteUnavailable,
    onFailure
  })
  const markersRef = useRef([])
  const start = useRef({ view, initialCenter, focused: Boolean(selectedDestination) })
  const tileFailures = useRef(0)
  const fallbackTimer = useRef(null)

  const [ready, setReady] = useState(false)

  callbacksRef.current = {
    onPointClick,
    onDestinationClick,
    onReady,
    onSatelliteUnavailable,
    onFailure
  }

  useImperativeHandle(
    ref,
    () => ({
      center() {
        return mapRef.current?.getCenter().wrap()
      },
      flyTo(lat, lng, { reducedMotion = false, zoom = 8 } = {}) {
        mapRef.current?.flyTo({
          center: [lng, lat],
          zoom: Math.max(mapRef.current.getZoom(), zoom),
          duration: reducedMotion ? 0 : 1400,
          essential: false
        })
      }
    }),
    []
  )

  useEffect(() => {
    if (!containerRef.current) return
    const controller = new AbortController()
    let sessionEnd
    let active = true
    let map
    const fail = () => {
      if (active) callbacksRef.current.onFailure()
    }
    const timer = setTimeout(fail, 18000)
    const resize = new ResizeObserver(() => map?.resize())
    resize.observe(containerRef.current)

    import('mapbox-gl/esm')
      .then(async (mapboxgl) => {
        if (!active) return
        if (!mapboxgl.supported()) {
          fail()
          return
        }
        const response = await fetch('/api/maps/start', {
          method: 'POST',
          headers: { 'X-Fariela-Map': 'start' },
          signal: controller.signal,
          cache: 'no-store'
        })
        if (!response.ok) return fail()
        const { token } = await response.json()
        if (!active) return
        if (!token?.startsWith('pk.')) return fail()
        // End long-lived sessions before the provider's 12-hour renewal.
        sessionEnd = setTimeout(fail, 11 * 60 * 60 * 1000)
        mapboxRef.current = mapboxgl
        map = new mapboxgl.Map({
          accessToken: token,
          container: containerRef.current,
          style: styles[start.current.view],
          projection: 'globe',
          center: [start.current.initialCenter.lng, start.current.initialCenter.lat],
          zoom: start.current.view === 'streets' ? 11 : start.current.focused ? 8 : 3,
          minZoom: 0.7,
          maxZoom: 20,
          attributionControl: true
        })
        mapRef.current = map
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
        map.on('style.load', () => map.setProjection('globe'))
        map.on('load', () => {
          if (!active) return
          clearTimeout(timer)
          setReady(true)
          callbacksRef.current.onReady()
        })
        // A style can load with labels but no imagery. Allow partial tile failures
        // to recover before switching to the street map at the same location.
        map.on('sourcedata', (event) => {
          if (
            start.current.view === 'satellite' &&
            event.source?.type === 'raster' &&
            event.tile?.state === 'loaded'
          ) {
            tileFailures.current = 0
            clearTimeout(fallbackTimer.current)
            fallbackTimer.current = null
          }
        })
        map.on('error', (event) => {
          const status = event.error?.status
          if (
            start.current.view === 'satellite' &&
            (status === 429 || status >= 500) &&
            (event.source?.type === 'raster' ||
              event.sourceId?.includes('satellite') ||
              event.error?.url?.includes('mapbox.satellite'))
          ) {
            tileFailures.current++
            if (tileFailures.current >= 3 && !fallbackTimer.current) {
              fallbackTimer.current = setTimeout(() => {
                if (active && start.current.view === 'satellite')
                  callbacksRef.current.onSatelliteUnavailable()
              }, 3000)
            }
            return
          }
          if (status === 401 || status === 403 || (status === 404 && !event.tile)) {
            fail()
          }
        })
        map.on('click', (event) => {
          callbacksRef.current.onPointClick({ lat: event.lngLat.lat, lng: event.lngLat.wrap().lng })
        })
      })
      .catch(fail)

    return () => {
      controller.abort()
      clearTimeout(sessionEnd)
      clearTimeout(timer)
      clearTimeout(fallbackTimer.current)
      resize.disconnect()
      active = false
      map?.remove()
      mapRef.current = null
      mapboxRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const mapboxgl = mapboxRef.current
    if (!ready || !map || !mapboxgl) return
    markersRef.current.forEach((marker) => marker.remove())
    markersRef.current = []

    const addMarker = (destination, selected) => {
      if (!Number.isFinite(destination.lat) || !Number.isFinite(destination.lng)) return
      const marker = new mapboxgl.Marker({
        color: selected ? '#1748e8' : '#ffd75d',
        scale: selected ? 1 : 0.65
      })
        .setLngLat([destination.lng, destination.lat])
        .addTo(map)
      const element = marker.getElement()
      element.setAttribute('role', 'button')
      element.setAttribute('tabindex', '0')
      element.setAttribute('aria-label', t('Explore {place}', { place: t(destination.name) }))
      const select = (event) => {
        event.stopPropagation()
        callbacksRef.current.onDestinationClick(destination)
      }
      element.addEventListener('click', select)
      element.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          select(event)
        }
      })
      markersRef.current.push(marker)
    }

    if (showMarkers)
      destinations
        .filter((d) => d.slug !== selectedDestination?.slug)
        .forEach((destination) => addMarker(destination, false))
    if (selectedDestination) addMarker(selectedDestination, true)
    return () => {
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
    }
  }, [destinations, selectedDestination, showMarkers, ready, t])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || view === start.current.view) return
    const recovering = tileFailures.current >= 3
    clearTimeout(fallbackTimer.current)
    fallbackTimer.current = null
    tileFailures.current = 0
    start.current.view = view
    map.setStyle(styles[view], { diff: false })
    if (!recovering && view === 'streets' && map.getZoom() < 10)
      map.easeTo({
        zoom: 11,
        duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650
      })
  }, [view, ready])

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full" aria-label={t('Interactive Earth')} />
      {!ready && (
        <p
          role="status"
          className="absolute bottom-16 left-4 z-30 rounded-xl bg-white px-4 py-2 text-sm"
        >
          {t('Loading Earth…')}
        </p>
      )}
    </div>
  )
})

export default ExploreMap
