'use client'

import { useState, useEffect, useRef, useCallback, Suspense, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Search,
  X,
  MapPin,
  Plane,
  Shield,
  Luggage,
  DollarSign,
  MessageCircle,
  Send,
  Sparkles,
  AlertTriangle,
  Clock,
  CheckCircle,
  ArrowRight,
  Star,
  HelpCircle
} from 'lucide-react'

import BookingCTAs from '@/components/BookingCTAs'
import ExploreMap from '@/components/ExploreMap'
import { fallbackBrief } from '@/lib/brief-fallback'
import { destinations as curatedDestinations } from '@/lib/destinations'
import { trackEvent as recordProductEvent } from '@/lib/events'

import Globe3D, { ZoomControls } from '@/components/Globe3D'
import { featuredDestinations } from '@/lib/db/data'
import { Copy, useLanguage } from '@/components/layout/LanguageProvider'
import PinGuide from '@/components/PinGuide'
import { lookupPin, searchAtlas, locatePin } from '@/lib/atlas.mjs'
import { distanceKm } from '@/lib/location.mjs'
import { localizedCountry } from '@/lib/language.mjs'

// ─── Place name normalization ─────────────────────────────────────────────────
function normalizePlaceName({ name, country, planningEligible = true }) {
  return {
    displayName: name || 'Selected area',
    subtitle: country || '',
    country: country || '',
    isRemoteArea: !planningEligible
  }
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}
function normalize(s) {
  return (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

function briefKey(d, locale) {
  const name = normalize(d?.name)
  const country = normalize(d?.country)
  if (!name || name === 'finding place…' || name === 'finding place...') return null
  return `brief:v5:${locale}:${name}|${country}|${d.lat}|${d.lng}`
}

function curatedBriefFor(destination) {
  const curated = curatedDestinations.find(
    (place) =>
      place.slug === destination?.slug ||
      (normalize(place.name) === normalize(destination?.name) &&
        normalize(place.country) === normalize(destination?.country))
  )
  if (!curated) return null
  return {
    overview: curated.lead,
    safety_tips: [curated.arrival, ...curated.considerations],
    things_to_do: curated.experiences,
    neighborhoods_to_stay: curated.areas,
    source: curated.source,
    sourceLabel: 'Curated planning notes · check current details'
  }
}

// ─── Trip context helpers ─────────────────────────────────────────────────────
const STYLE_LABEL = { budget: 'Budget', comfortable: 'Comfortable', luxury: 'Luxury' }
const TYPE_LABEL = { solo: 'Solo', friend: 'With friend', couple: 'Couple' }
const WINDOW_LABEL = {
  soon: 'Soon',
  summer: 'This summer',
  winter: 'This winter',
  unsure: 'Not sure yet'
}
function getTripContextFromSearchParams(searchParams) {
  return {
    style: searchParams.get('style') || null,
    type: searchParams.get('type') || null,
    window: searchParams.get('window') || null
  }
}

function SectionLabel({ icon: Icon, label, color = 'text-blue-400' }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      {Icon && <Icon className={`w-4 h-4 ${color}`} />}
      <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">{label}</p>
    </div>
  )
}

// ─── PackingPrepChecklist (own state — MUST be defined outside DestinationPanel) ──
function PackingPrepChecklist({ items }) {
  const { t } = useLanguage()
  const [checked, setChecked] = useState(new Set())
  return (
    <ul className="space-y-2">
      {(items || []).map((item, i) => (
        <li key={i}>
          <label className="flex gap-3 items-start bg-gray-50 rounded-xl p-3 text-sm">
            <input
              type="checkbox"
              checked={checked.has(i)}
              onChange={() =>
                setChecked((prev) => {
                  const next = new Set(prev)
                  next.has(i) ? next.delete(i) : next.add(i)
                  return next
                })
              }
              className="mt-1 accent-blue-600"
            />
            <span>{t(item)}</span>
          </label>
        </li>
      ))}
    </ul>
  )
}

function LoadingSkeleton() {
  return (
    <div className="p-5 space-y-3 animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-full" />
      <div className="h-4 bg-gray-200 rounded w-5/6" />
      <div className="h-4 bg-gray-200 rounded w-4/6" />
      <div className="h-20 bg-gray-200 rounded mt-2" />
      <div className="h-4 bg-gray-200 rounded w-3/4" />
      <div className="h-4 bg-gray-200 rounded w-2/3" />
      <div className="h-16 bg-gray-200 rounded" />
    </div>
  )
}

// ─── DestinationPanel ─────────────────────────────────────────────────────────
function DestinationPanel({
  animateArrival,
  destination,
  brief,
  isLoading,
  tripContext,
  onClose,
  onOpenChat,
  onGenerate,
  isMobile,
  onHeightPxChange,
  onChooseCity
}) {
  const { t, locale } = useLanguage()
  const [vh, setVh] = useState(800)
  const closeRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    const previous = document.activeElement
    closeRef.current?.focus()
    const key = (e) => {
      if (e.key === 'Escape' && !document.querySelector('[data-travel-assistant]'))
        onCloseRef.current()
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      if (previous?.isConnected) previous.focus()
    }
  }, [destination?.name])
  const [heightPx, setHeightPx] = useState(0)
  const draggingRef = useRef(false)
  const movedRef = useRef(false)
  const dragHeightRef = useRef(0)
  const startY = useRef(0)
  const startH = useRef(0)

  useEffect(() => {
    const upd = () => setVh(window.innerHeight || 800)
    upd()
    window.addEventListener('resize', upd)
    return () => window.removeEventListener('resize', upd)
  }, [])

  const snapPx = useMemo(
    () => [Math.round(vh * 0.4), Math.round(vh * 0.65), Math.round(vh * 0.9)],
    [vh]
  )

  useEffect(() => {
    if (isMobile) setHeightPx(snapPx[1])
  }, [isMobile, snapPx])

  useEffect(() => {
    if (!isMobile) return
    onHeightPxChange?.(heightPx)
  }, [heightPx, isMobile, onHeightPxChange])

  const { coordinates, nearby, timeZone, country, isRemoteArea } = destination
  const countryName = localizedCountry(country, locale)
  const rawName = destination.displayName || destination.name
  const displayName = rawName === country ? countryName : t(rawName)
  const subtitle = isRemoteArea && coordinates ? coordinates : countryName
  const planName = isRemoteArea && coordinates ? coordinates : destination.name
  const params = new URLSearchParams({ destination: planName })
  if (country) params.set('country', country)
  const planLink = (
    <Link href={'/plan?' + params} className="btn-primary block text-center">
      {t(isRemoteArea && coordinates ? 'Plan from this pin' : 'Plan this trip')}
    </Link>
  )
  const note =
    isRemoteArea && coordinates
      ? t('No city confirmed. Keep the pin or choose a base below.')
      : coordinates
        ? t('Pin at {coordinates}', { coordinates }) +
          (Number.isFinite(destination.km)
            ? ' · ' + t('{distance} km from the centre', {
                distance: destination.km < 1 ? t('Under 1') : Math.round(destination.km)
              })
            : '')
        : t('Check current details before booking.')

  const tripContextLine = [
    tripContext?.style && STYLE_LABEL[tripContext.style],
    tripContext?.type && TYPE_LABEL[tripContext.type],
    tripContext?.window && WINDOW_LABEL[tripContext.window]
  ]
    .filter(Boolean)
    .map((label) => t(label))
    .join(' · ')

  // Brief content — inline JSX (no inner function component, avoids unmount issue)
  const briefContent = brief ? (
    <div className="divide-y divide-gray-50">
      {onGenerate && brief.mode !== 'ai' && (
        <div className="p-3">
          <button className="btn-primary w-full" onClick={onGenerate}>
            {t("Generate AI insights ✨")}
          </button>
        </div>
      )}
      <PinGuide place={destination} brief={brief} onAsk={onOpenChat} />
      {timeZone && (
        <div className="px-5 py-3 bg-blue-50 text-sm text-blue-900">
          <strong>{t('Time zone')}</strong> · {timeZone.replaceAll('_', ' ')}
        </div>
      )}
      {destination.airports?.length > 0 && (
        <div className="px-5 py-4">
          <SectionLabel icon={Plane} label={t("Airports to check")} />
          {destination.airports.map((airport) => (
            <p key={airport.iata} className="text-sm mb-1">
              <strong>{airport.iata}</strong> · {airport.name} ·{' '}
              {airport.km < 1 ? '<1' : Math.round(airport.km)} km
            </p>
          ))}
          <p className="text-xs text-gray-600 mt-2">
            {t('Distances are straight-line. Confirm flights and ground transfers before booking.')}
          </p>
        </div>
      )}
      {nearby?.length > 0 && (
        <div className="px-5 py-4">
          <SectionLabel icon={MapPin} label={t("Other places to explore")} />
          <p className="text-xs text-gray-600 mb-2">{t('Straight-line distance from your pin')}</p>
          {nearby.map((city) => (
            <button
              key={city.lat + ':' + city.lng}
              type="button"
              className="w-full flex items-center justify-between gap-2 min-h-11 py-2 text-sm text-left font-semibold text-primary hover:underline"
              onClick={() => onChooseCity(city)}
            >
              <span>
                {t(city.name)}
                {city.country && city.country !== country && ', ' + localizedCountry(city.country, locale)}
              </span>
              <span className="whitespace-nowrap">
                {city.km < 1 ? '<1' : Math.round(city.km)} km →
              </span>
            </button>
          ))}
        </div>
      )}
      {/* Overview */}
      {brief.mode !== 'checklist' && brief.overview && (
        <div className="px-5 py-4">
          {brief.source && (
            <a
              href={brief.source}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-3 text-xs font-semibold text-primary underline"
            >
              {t(brief.sourceLabel || 'Check the source for current details')} ↗
            </a>
          )}
          {brief.best_time_to_visit && (
            <div className="flex items-start gap-2 mt-3 bg-blue-50 rounded-xl px-3 py-2.5">
              <Clock className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-gray-600 leading-relaxed">{t(brief.best_time_to_visit)}</p>
            </div>
          )}
        </div>
      )}

      {/* Safety */}
      {brief.safety_tips?.length > 0 && (
        <div className="px-5 py-4">
          <SectionLabel icon={Shield} label={t("Arrival & practical checks")} color="text-blue-400" />
          <ul className="space-y-2">
            {brief.safety_tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2.5 bg-blue-50 rounded-xl px-3 py-2.5">
                <Shield className="w-3.5 h-3.5 text-blue-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-700 leading-relaxed">{t(tip)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Things to do */}
      {brief.things_to_do?.length > 0 && (
        <div className="px-5 py-4">
          <SectionLabel icon={Star} label={t('Things to do')} color="text-blue-400" />
          <ol className="space-y-1.5">
            {brief.things_to_do.map((activity, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-gray-600">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                {t(activity)}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Where to stay */}
      {brief.neighborhoods_to_stay?.length > 0 && (
        <div className="px-5 py-4">
          <SectionLabel icon={MapPin} label={t("Where to stay")} color="text-sky-400" />
          <ul className="space-y-2">
            {brief.neighborhoods_to_stay.map((n, i) => (
              <li key={i} className="flex items-start gap-2.5 bg-sky-50 rounded-xl px-3 py-2.5">
                <MapPin className="w-3.5 h-3.5 text-sky-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-700">{t(n)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Watch-outs */}
      {brief.cultural_tips?.length > 0 && (
        <div className="px-5 py-4">
          <SectionLabel
            icon={AlertTriangle}
            label={t('Watch-outs & cultural tips')}
            color="text-amber-500"
          />
          <ul className="space-y-2">
            {brief.cultural_tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2.5 bg-amber-50 rounded-xl px-3 py-2.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-700 leading-relaxed">{t(tip)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Packing checklist */}
      {brief.packing_list?.length > 0 && (
        <div className="px-5 py-4">
          <SectionLabel icon={Luggage} label={t('Packing checklist')} color="text-indigo-400" />
          <PackingPrepChecklist items={brief.packing_list} />
        </div>
      )}

      {/* Budget */}
      {brief.budget_ranges && (
        <div className="px-5 py-4">
          <SectionLabel icon={DollarSign} label={t('Budget (per day)')} color="text-emerald-500" />
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              {
                key: 'budget',
                label: 'Budget',
                value: brief.budget_ranges.low,
                colors: 'bg-green-50 border-green-200 text-green-800',
                highlight: tripContext?.style === 'budget'
              },
              {
                key: 'comfortable',
                label: 'Mid-range',
                value: brief.budget_ranges.mid,
                colors: 'bg-blue-50 border-blue-200 text-blue-800',
                highlight: tripContext?.style === 'comfortable'
              },
              {
                key: 'luxury',
                label: 'Luxury',
                value: brief.budget_ranges.high,
                colors: 'bg-sky-50 border-sky-200 text-sky-800',
                highlight: tripContext?.style === 'luxury'
              }
            ].map(({ key, label, value, colors, highlight }) => (
              <div
                key={key}
                className={`rounded-xl border p-3 ${colors} ${highlight ? 'ring-2 ring-offset-1 ring-blue-400' : ''}`}
              >
                <p className="text-xs font-semibold leading-tight mb-1">{t(label)}</p>
                <p className="text-xs leading-tight">{t(value) || '—'}</p>
              </div>
            ))}
          </div>
          {brief.transport_tips?.length > 0 && (
            <ul className="space-y-1">
              {brief.transport_tips.map((tip, i) => (
                <li key={i} className="text-xs text-gray-500 flex items-start gap-1.5">
                  <span className="text-blue-400 mt-0.5 flex-shrink-0">•</span>
                  {t(tip)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Quick essentials */}
      {brief.quick_faq && (
        <div className="px-5 py-4">
          <SectionLabel icon={HelpCircle} label={t('Quick essentials')} color="text-gray-400" />
          <div className="space-y-2">
            {[
              { icon: '🛂', label: 'Visa & Entry', value: brief.quick_faq.visa },
              { icon: '📱', label: 'SIM Card', value: brief.quick_faq.sim },
              { icon: '🔌', label: 'Plugs', value: brief.quick_faq.plugs },
              { icon: '✈️', label: 'Airport to City', value: brief.quick_faq.airport_to_city }
            ]
              .filter((f) => f.value)
              .map(({ icon, label, value }) => (
                <div key={label} className="bg-gray-50 rounded-xl px-3 py-2.5">
                  <p className="text-xs font-semibold text-gray-800">
                    {icon} {t(label)}
                  </p>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">{t(value)}</p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="px-5 py-4">
        <p className="text-xs text-gray-600 italic leading-relaxed">
          {t('AI guidance is a planning aid only. Always verify visa requirements, safety advisories, and entry rules through official government sources before travel.')}
        </p>
      </div>
    </div>
  ) : (
    <div className="px-5 py-8 text-center text-gray-500 text-sm">
      {t('Failed to load travel brief. Please try again.')}
    </div>
  )

  // ── Desktop panel ──
  if (!isMobile) {
    return (
      <div
        role="region"
        aria-label={t('Destination planning panel')}
        className="destination-drawer bg-white shadow-2xl z-[90] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="relative bg-gradient-to-br from-primary to-blue-900 px-5 pt-5 pb-4 flex-shrink-0">
          <button
            ref={closeRef}
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 bg-white/25 rounded-full flex items-center justify-center hover:bg-white/40 transition-colors"
            aria-label={t("Close panel")}
          >
            <X className="w-5 h-5 text-white" />
          </button>
          <p className="text-white text-xs font-semibold uppercase tracking-wider mb-2">
            {t("Travel planning notes")}
          </p>
          {isLoading ? (
            <div className="animate-pulse">
              <div className="h-7 bg-white/30 rounded w-3/4 mb-2" />
              <div className="h-4 bg-white/30 rounded w-1/2" />
            </div>
          ) : (
            <>
              <div className="flex items-start gap-3 mb-2.5">
                <div className="flex-1 min-w-0">
                  <h2 className="destination-title text-2xl text-white leading-tight">{displayName}</h2>
                  {subtitle && <p className="text-white/85 text-sm mt-0.5">{subtitle}</p>}
                </div>
              </div>
              {tripContextLine && (
                <p className="text-white/75 text-xs font-medium mb-2.5">{tripContextLine}</p>
              )}
              <p className="text-xs text-gray-700 bg-white/90 rounded-xl p-2 mt-2">{note}</p>
            </>
          )}
        </div>

        {/* Scrollable body */}
        <div
          className="flex-1 overflow-y-auto overscroll-contain"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {isLoading ? <LoadingSkeleton /> : briefContent}
          {!destination?.isRemoteArea && (
            <div className="p-4">
              <BookingCTAs destination={destination} compact placement="globe" />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 bg-gray-50 px-4 py-4 flex-shrink-0">
          {planLink}
          {onOpenChat && (
            <button
              onClick={onOpenChat}
              className="mt-3 w-full flex items-center justify-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              {t('Ask AI about {place}', { place: displayName })}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    )
  }

  // ── Mobile bottom sheet ──
  const onHandlePointerDown = (e) => {
    const sheet = e.currentTarget.parentElement
    const visibleHeight = Math.round(sheet.getBoundingClientRect().height)
    sheet.style.maxHeight = 'none'
    setHeightPx(visibleHeight)
    draggingRef.current = true
    movedRef.current = false
    dragHeightRef.current = visibleHeight
    startY.current = e.clientY
    startH.current = visibleHeight
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {}
  }
  const onHandlePointerMove = (e) => {
    if (!draggingRef.current) return
    const delta = startY.current - e.clientY
    if (Math.abs(delta) > 6) movedRef.current = true
    dragHeightRef.current = clamp(startH.current + delta, 240, snapPx[2])
    setHeightPx(dragHeightRef.current)
  }
  const onHandlePointerUp = () => {
    if (!draggingRef.current) return
    draggingRef.current = false
    const nearest = snapPx.reduce(
      (best, v) =>
        Math.abs(v - dragHeightRef.current) < Math.abs(best - dragHeightRef.current) ? v : best,
      snapPx[0]
    )
    setHeightPx(nearest)
  }

  return (
    <div
      role="region"
      aria-label={t('Destination planning panel')}
      style={{ height: heightPx }}
      className={(animateArrival ? 'arrival-sheet ' : '') + "fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-[90] flex flex-col overflow-hidden transition-[height] duration-200 ease-out"}
    >
      {/* Drag handle */}
      <button
        type="button"
        aria-label={t('Expand or collapse destination panel')}
        aria-expanded={heightPx >= snapPx[1]}
        onClick={(e) => {
          e.currentTarget.parentElement.style.maxHeight = 'none'
          if (e.detail > 0 && movedRef.current) {
            movedRef.current = false
            return
          }
          setHeightPx(heightPx < snapPx[1] ? snapPx[1] : snapPx[0])
        }}
        className="py-3 flex-shrink-0"
        style={{ touchAction: 'none' }}
        onPointerDown={onHandlePointerDown}
        onPointerMove={onHandlePointerMove}
        onPointerUp={onHandlePointerUp}
        onPointerCancel={onHandlePointerUp}
      >
        <span className="block w-12 h-1.5 bg-gray-300 rounded-full mx-auto" />
      </button>

      <button
        ref={closeRef}
        onClick={onClose}
        className="absolute top-3 right-4 w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center z-10"
        aria-label={t("Close panel")}
      >
        <X className="w-5 h-5 text-gray-600" />
      </button>

      {/* Header */}
      <div className="px-4 pb-3 flex-shrink-0">
        <p className="text-gray-600 text-xs font-semibold uppercase tracking-wide mb-1">
          {t("Travel planning notes")}
        </p>
        {isLoading ? (
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-1" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
          </div>
        ) : (
          <>
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <h2 className="destination-title text-2xl leading-tight">{displayName}</h2>
                {subtitle && <p className="text-gray-500 text-sm mt-0.5">{subtitle}</p>}
              </div>
            </div>
            {tripContextLine && <p className="text-gray-500 text-xs mt-1.5">{tripContextLine}</p>}
            <p className="text-xs text-gray-700 bg-white/90 rounded-xl p-2 mt-2">{note}</p>
          </>
        )}
      </div>

      {/* Scrollable content */}
      <div
        className="flex-1 overflow-y-auto overscroll-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {isLoading ? <LoadingSkeleton /> : briefContent}
        {!destination?.isRemoteArea && (
          <div className="px-4 py-4">
            <BookingCTAs destination={destination} compact placement="globe" />
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        className="border-t border-gray-100 p-3 bg-gray-50 flex-shrink-0"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
      >
        {planLink}
        {onOpenChat && (
          <button
            onClick={onOpenChat}
            className="mt-2 w-full flex items-center justify-center gap-1.5 text-xs text-blue-600 font-medium"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {t('Ask AI about {place}', { place: displayName })}
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Chat Widget ──────────────────────────────────────────────────────────────
function ChatWidget({ destinationContext, isMobile, panelOpen, panelHeightPx, openTrigger }) {
  const { t, locale } = useLanguage()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const chatButtonRef = useRef(null)
  const chatInputRef = useRef(null)
  useEffect(() => {
    if (!isOpen) return
    chatInputRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        chatButtonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen])

  const [vh, setVh] = useState(800)
  useEffect(() => {
    const upd = () => setVh(window.innerHeight || 800)
    upd()
    window.addEventListener('resize', upd)
    return () => window.removeEventListener('resize', upd)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isOpen])

  // External open trigger (from panel "Ask AI" button)
  useEffect(() => {
    if (openTrigger > 0) setIsOpen(true)
  }, [openTrigger])

  const quickSuggestions = destinationContext
    ? ['Plan my first day', 'How do I get there?', 'What’s nearby?']
    : ['Is it safe?', 'What to pack?', 'Budget tips?', 'Best time?']

  const sendMessage = async (text) => {
    if (!text.trim() || isLoading) return
    const userMessage = { role: 'user', content: text }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setInput('')
    setIsLoading(true)
    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale,
          messages: nextMessages
            .slice(-10)
            .map((m) => ({ ...m, content: m.content.slice(0, 2000) })),
          destinationContext: destinationContext && {
            name: destinationContext.name,
            country: destinationContext.country || '',
            lat: destinationContext.lat,
            lng: destinationContext.lng,
            isRemoteArea: !!destinationContext.isRemoteArea
          }
        })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'The assistant is unavailable. Please retry.')
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data?.response || 'Sorry—try again.' }
      ])
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: error.message || 'The assistant is unavailable. Please retry.'
        }
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const baseRight = 24
  const desktopPanelW = Math.min(460, Math.max(0, window.innerWidth - 440))
  const dynamicRight = !isMobile && panelOpen ? desktopPanelW + baseRight : baseRight

  let dynamicBottom = 24
  if (isMobile && panelOpen && !isOpen) {
    const raw = (panelHeightPx || 0) + 16
    dynamicBottom = clamp(raw, 16, vh - 180)
  }
  const chatWindowBottom = clamp(dynamicBottom + 72, 96, vh - 120)

  return (
    <>
      <button
        ref={chatButtonRef}
        onClick={() => setIsOpen((v) => !v)}
        style={{ right: dynamicRight, bottom: dynamicBottom }}
        className="fixed z-[110] w-14 h-14 bg-gradient-to-r from-primary to-blue-900 rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform"
        aria-label={t(isOpen ? 'Close chat' : 'Open chat')}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <MessageCircle className="w-6 h-6 text-white" />
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          data-travel-assistant=""
          aria-label={t("Travel assistant")}
          style={{ right: dynamicRight, bottom: chatWindowBottom }}
          className="fixed z-[110] w-[calc(100vw-48px)] max-w-sm bg-white rounded-3xl shadow-2xl max-h-[min(540px,calc(100dvh-120px))] flex flex-col overflow-hidden"
        >
          <div className="bg-gradient-to-r from-blue-700 to-blue-900 p-4">
            <h3 className="text-lg font-semibold !text-white">{t("Travel Assistant")}</h3>
            <p className="text-sm text-white">
              {destinationContext?.name
                ? t('Helping with {place}', { place: t(destinationContext.displayName || destinationContext.name) })
                : t('Ask me anything!')}
            </p>
            <p className="text-xs text-white mt-2">
              {t("AI planning assistance. Verify time-sensitive information with official sources.")}
            </p>
          </div>

          <div
            className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0 max-h-[280px] overscroll-contain"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {messages.length === 0 && (
              <div className="text-center text-gray-500 py-6">
                <Sparkles className="w-8 h-8 mx-auto mb-2 text-blue-400" />
                <p className="text-sm">
                  {t("Ask about safety, packing, budgets, and best times to visit.")}
                </p>
              </div>
            )}
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] p-3 rounded-2xl text-sm ${
                    msg.role === 'user'
                      ? 'bg-blue-200 text-blue-900 rounded-br-md'
                      : 'bg-gray-100 text-gray-800 rounded-bl-md'
                  }`}
                >
                  {msg.role === 'assistant' ? t(msg.content) : msg.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 p-3 rounded-2xl rounded-bl-md">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.1s' }}
                    />
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.2s' }}
                    />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {messages.length === 0 && (
            <div className="px-4 pb-2 flex flex-wrap gap-2">
              {quickSuggestions.map((s, i) => (
                <button
                  key={i}
                  disabled={isLoading}
                  onClick={() => sendMessage(t(s))}
                  className="text-xs px-3 py-1.5 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200"
                >
                  {t(s)}
                </button>
              ))}
            </div>
          )}

          <div className="p-4 border-t">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendMessage(input)
              }}
              className="flex gap-2"
            >
              <input
                ref={chatInputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                aria-label={t("Ask the travel assistant")}
                maxLength={2000}
                placeholder={t("Type your question...")}
                className="min-w-0 flex-1 px-4 py-2 rounded-full border-2 border-gray-200 focus:border-blue-400 focus:outline-none text-sm"
              />
              <button
                type="submit"
                aria-label={t("Send question")}
                disabled={isLoading || !input.trim()}
                className="w-10 h-10 bg-primary rounded-full flex items-center justify-center hover:bg-blue-500 disabled:opacity-50"
              >
                <Send className="w-4 h-4 text-white" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

// ─── Main content ─────────────────────────────────────────────────────────────
function GlobePageContent() {
  const { t, locale } = useLanguage()
  const searchParams = useSearchParams()

  const globeRef = useRef(null)
  const mapRef = useRef(null)

  const [blocked, setBlocked] = useState(false)
  const markBlocked = useCallback(() => setBlocked(true), [])
  const [mapFailed, setMapFailed] = useState(false)
  const [satelliteLimited, setSatelliteLimited] = useState(false)
  useEffect(() => {
    if (!satelliteLimited) return
    const timer = setTimeout(() => setSatelliteLimited(false), 8000)
    return () => clearTimeout(timer)
  }, [satelliteLimited])
  const [mapCenter, setMapCenter] = useState({ lat: 37, lng: 8 })
  const [view, setView] = useState('earth')
  const [mapsEnabled, setMapsEnabled] = useState(null)
  const lastView = useRef({ lat: 37, lng: 8 })

  const [canLookup, setCanLookup] = useState(null)
  const [isMobile, setIsMobile] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [searchError, setSearchError] = useState('')
  const [locationMessage, setLocationMessage] = useState('')
  const [reducedMotion, setReducedMotion] = useState(false)
  const [aiAvailable, setAiAvailable] = useState(false)
  const briefRequestId = useRef(0)
  const geoRequestId = useRef(0)
  useEffect(() => {
    fetch('/api/capabilities')
      .then((r) => r.json())
      .then((c) => {
        setMapsEnabled(c.maps === true)
        setAiAvailable(c.ai)
        setCanLookup(c.geocoding !== false)
      })
      .catch(() => {
        setCanLookup(false)
        setMapsEnabled(false)
      })
  }, [])
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const [showMarkers, setShowMarkers] = useState(true)

  const [selectedDestination, setSelectedDestination] = useState(null)
  const detailedMapsAvailable = mapsEnabled && view !== 'earth'
  const [brief, setBrief] = useState(null)
  const [isLoadingBrief, setIsLoadingBrief] = useState(false)
  const [globeReady, setGlobeReady] = useState(false)
  const [panelHeightPx, setPanelHeightPx] = useState(0)
  const previousPlace = useRef(null)
  useEffect(() => {
    if (!selectedDestination || !globeReady || detailedMapsAvailable || blocked) return
    const origin = previousPlace.current
    if (origin === selectedDestination) return
    previousPlace.current = selectedDestination
    if (reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelled = false
    let stop
    import('@/components/earth-flight').then(({ startFlight }) => {
      if (!cancelled && globeRef.current)
        stop = startFlight(globeRef.current, origin, selectedDestination)
    }).catch(() => {
      // Navigation and the place guide remain usable without the decorative animation.
    })
    return () => {
      cancelled = true
      stop?.()
    }
  }, [selectedDestination, globeReady, detailedMapsAvailable, reducedMotion, blocked])

  const [chatOpenTrigger, setChatOpenTrigger] = useState(0)

  const tripContext = useMemo(() => getTripContextFromSearchParams(searchParams), [searchParams])

  const briefCacheRef = useRef(new Map())
  const briefAbortRef = useRef(null)
  const geoAbortRef = useRef(null)

  useEffect(() => {
    briefRequestId.current++
    briefAbortRef.current?.abort()
    setIsLoadingBrief(false)
  }, [locale])
  const getCachedBrief = useCallback((key) => {
    const mem = briefCacheRef.current.get(key)
    if (mem && Date.now() - mem.ts < 86400000) return mem.data
    let ls = null
    try {
      ls = JSON.parse(localStorage.getItem(key) || 'null')
    } catch {}
    if (ls && Date.now() - ls.ts < 86400000) {
      briefCacheRef.current.set(key, ls)
      return ls.data
    }
    return null
  }, [])
  const setCachedBrief = useCallback((key, data) => {
    const payload = { data, ts: Date.now() }
    briefCacheRef.current.set(key, payload)
    try {
      localStorage.setItem(key, JSON.stringify(payload))
    } catch {}
  }, [])
  useEffect(() => {
    const upd = () => setIsMobile(window.innerWidth < 768)
    upd()
    window.addEventListener('resize', upd)
    return () => window.removeEventListener('resize', upd)
  }, [])

  const flyToLocation = useCallback(
    (lat, lng, altitude = 1.5) => {
      lastView.current = { lat, lng }
      if (detailedMapsAvailable) {
        mapRef.current?.flyTo(lat, lng, { reducedMotion, zoom: 8 })
      } else {
        globeRef.current?.pointOfView({ lat, lng, altitude }, reducedMotion ? 0 : 900)
      }
    },
    [detailedMapsAvailable, reducedMotion]
  )

  function changeView(next) {
    if (next === view) return
    if (view === 'earth' || next === 'earth') {
      const center = globeRef.current?.pointOfView() || mapRef.current?.center()
      if (center) lastView.current = { lat: center.lat, lng: center.lng }
      setMapCenter(selectedDestination || lastView.current)
      setGlobeReady(false)
      setBlocked(false)
    }
    setMapFailed(false)
    setSatelliteLimited(false)
    setView(next)
  }

  function sceneReady() {
    setGlobeReady(true)
    const target = selectedDestination
    if (target) flyToLocation(target.lat, target.lng)
    else if (view === 'earth') globeRef.current?.pointOfView(lastView.current)
  }

  const trackEvent = useCallback(
    (event_type, event_data) =>
      recordProductEvent(event_type, { ...event_data, placement: 'globe' }),
    []
  )

  const loadBrief = useCallback(
    async (destination, generate = false) => {
      const id = ++briefRequestId.current
      briefAbortRef.current?.abort()
      setBrief(fallbackBrief(destination?.name))
      if (destination?.isRemoteArea || destination?.planningEligible === false) {
        setBrief({
          ...fallbackBrief(destination.name),
          overview:
            destination.explanation ||
            'General preparation checklist. Confirm access, transport and a suitable place to stay before planning around this area.'
        })
        setIsLoadingBrief(false)
        return
      }
      const local = curatedBriefFor(destination)
      if (!aiAvailable || !generate) {
        setBrief(local || fallbackBrief(destination?.name))
        setIsLoadingBrief(false)
        return
      }
      const key = briefKey(destination, locale)
      if (!key) return
      const cached = getCachedBrief(key)
      if (cached) {
        setBrief({ ...cached, locale })
        setIsLoadingBrief(false)
        return
      }
      const controller = new AbortController()
      briefAbortRef.current = controller
      setIsLoadingBrief(true)
      try {
        const response = await fetch('/api/ai/brief', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            placeName: destination.name,
            locale,
            country: destination.country || '',
            lat: destination.lat,
            lng: destination.lng
          })
        })
        if (!response.ok) throw new Error('Brief unavailable')
        const data = await response.json()
        if (data.mode !== 'ai') throw new Error('Brief unavailable')
        setCachedBrief(key, data)
        if (id === briefRequestId.current) setBrief({ ...data, locale })
      } catch {
        if (id === briefRequestId.current) {
          setBrief(local || fallbackBrief(destination.name))
          setLocationMessage('AI insights unavailable. You can still use the place guide.')
        }
      } finally {
        if (id === briefRequestId.current) setIsLoadingBrief(false)
      }
    },
    [aiAvailable, getCachedBrief, setCachedBrief, locale]
  )

  const selectDestination = useCallback(
    (destination, { track = true } = {}) => {
      setChatOpenTrigger(0)
      setSelectedDestination(destination)
      loadBrief(destination)
      if (track)
        trackEvent('destination_clicked', {
          name: destination?.name,
          country: destination?.country
        })
    },
    [loadBrief, trackEvent]
  )

  const cancelLookup = useCallback(() => {
    geoRequestId.current++
    geoAbortRef.current?.abort()
    setSearching(false)
    setLocationMessage('')
    setSearchResults([])
    setSearchError('')
  }, [])

  useEffect(
    () => () => {
      geoAbortRef.current?.abort()
      briefAbortRef.current?.abort()
    },
    []
  )

  const handleMarkerClick = (point) => {
    if (point === selectedDestination) return
    cancelLookup()
    flyToLocation(point.lat, point.lng)
    selectDestination(point, { track: true })
  }

  const handleGlobeClick = useCallback(
    async ({ lat, lng }) => {
      cancelLookup()
      setSelectedDestination(null)
      setPanelHeightPx(0)
      flyToLocation(lat, lng, 1.8)
      const id = ++geoRequestId.current
      trackEvent('globe_location_selected', {})
      setLocationMessage('Identifying the selected area…')
      const featured = featuredDestinations.find((d) => distanceKm(lat, lng, d.lat, d.lng) < 15)
      const pin = locatePin(lat, lng)
      const show = (place) => {
        if (id !== geoRequestId.current) return
        setLocationMessage('')
        selectDestination({ ...place, lat, lng, coordinates: pin.coordinates })
      }
      if (featured) {
        show({ ...featured, km: distanceKm(lat, lng, featured.lat, featured.lng) })
        return
      }
      if (canLookup) {
        const controller = new AbortController()
        geoAbortRef.current = controller
        const timeout = setTimeout(() => controller.abort(), 4500)
        try {
          const response = await fetch('/api/geocode/reverse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({ lat, lng })
          })
          if (response.ok) {
            const data = await response.json()
            if (data.planningEligible && data.name) {
              show(data)
              return
            }
          }
        } catch {
          // A timeout or unavailable service still leaves the local atlas usable.
        } finally {
          clearTimeout(timeout)
        }
      }
      if (id !== geoRequestId.current) return
      try {
        show(await lookupPin(lat, lng))
      } catch {
        show(pin)
      }
    },
    [canLookup, trackEvent, selectDestination, flyToLocation, cancelLookup]
  )
  const initialPointHandled = useRef(null)
  useEffect(() => {
    const key = searchParams.toString()
    if (initialPointHandled.current === key || canLookup === null) return
    const focus = featuredDestinations.find((d) => d.slug === searchParams.get('focus'))
    if (!focus && !globeReady && !blocked) return
    initialPointHandled.current = key
    if (focus) {
      flyToLocation(focus.lat, focus.lng)
      selectDestination(focus)
      return
    }
    const rawLat = searchParams.get('lat')
    const rawLng = searchParams.get('lng')
    if (rawLat === null || rawLng === null) return
    const lat = Number(rawLat)
    const lng = Number(rawLng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
      return
    handleGlobeClick({ lat, lng })
  }, [
    searchParams,
    globeReady,
    blocked,
    flyToLocation,
    handleGlobeClick,
    canLookup,
    selectDestination
  ])
  const chooseSearchResult = (data) => {
    cancelLookup()
    const destination = {
      id: 'search',
      ...data,
      ...normalizePlaceName(data),
      slug: data.slug || 'search'
    }
    flyToLocation(destination.lat, destination.lng)
    selectDestination(destination)
    setSearchResults([])
    setSearchQuery('')
    setSearchError('')
    setLocationMessage(
      data.planningEligible
        ? ''
        : data.explanation || 'Explore this region: search for a travel city.'
    )
  }
  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim() || searching) return
    cancelLookup()
    trackEvent('destination_search', {})
    const query = normalize(searchQuery).replaceAll(',', '').replace(/^tokio\b/, 'tokyo')
    const local = featuredDestinations.filter((place) => {
      const canonical = place.name + ' ' + place.country
      const translated = t(place.name) + ' ' + localizedCountry(place.country, locale)
      return normalize(canonical).includes(query) || normalize(translated).includes(query)
    })
    if (local.length) {
      if (local.length === 1) handleMarkerClick(local[0])
      else setSearchResults(local.map((d) => ({ ...d, kind: 'featured', planningEligible: true })))
      return
    }
    const unavailable = 'No match found. Try a different spelling or plan by name.'
    const id = ++geoRequestId.current
    const controller = new AbortController()
    geoAbortRef.current = controller
    setSearching(true)
    try {
      const localSearch = async () => {
        const matches = await searchAtlas(searchQuery)
        if (id !== geoRequestId.current) return
        if (!matches.length) setSearchError(unavailable)
        else if (matches.length === 1) chooseSearchResult(matches[0])
        else setSearchResults(matches)
      }
      if (!canLookup) {
        await localSearch()
        return
      }
      const response = await fetch('/api/geocode/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ query: searchQuery.trim() })
      })
      const data = await response.json()
      if (id !== geoRequestId.current) return
      if (!response.ok || !data.length) await localSearch()
      else if (data.length === 1) chooseSearchResult(data[0])
      else setSearchResults(data)
    } catch (e) {
      if (id === geoRequestId.current && e.name !== 'AbortError') setSearchError(unavailable)
    } finally {
      if (id === geoRequestId.current) setSearching(false)
    }
  }

  return (
    <main id="main-content" className={'explorer' + (selectedDestination ? ' has-place' : '')}>
      <section className="explore-sidebar" aria-label={t("Find a destination")}>
        <h1>{t("Explore the globe")}</h1>
        <form onSubmit={handleSearch} className="place-search">
          <input
            aria-label={t("Search city, region or country")}
            maxLength={120}
            required
            type="search"
            value={searchQuery}
            onChange={(e) => {
              cancelLookup()
              setSearchQuery(e.target.value)
            }}
            placeholder={t("City, region or country")}
          />
          <button type="submit" disabled={searching} aria-label={t("Search places")}>
            <Search size={20} aria-hidden="true" />
          </button>
        </form>
        {searchResults.length > 0 && (
          <ul className="place-results" aria-label={t("Place search results")}>
            {searchResults.map((result, i) => (
              <li key={i}>
                <button onClick={() => chooseSearchResult(result)}>
                  {t(result.name)}
                  {result.country ? ', ' + localizedCountry(result.country, locale) : ''} <small>· {t(result.kind)}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div role="status" className="place-status">
          {searching
            ? t('Searching…')
            : t(searchError) ||
              t(locationMessage) ||
              (blocked
                ? t('Choose a city below or search by name.')
                : t('Drag to spin. Zoom in and tap a place to explore.'))}
          {searchError && searchQuery.trim() && (
            <Link href={'/plan?destination=' + encodeURIComponent(searchQuery.trim())}>
              {t("Plan the place I typed →")}
            </Link>
          )}
        </div>
        <div className="featured-heading">
          <h2>{t("Featured places")}</h2>
          {!blocked && (
            <label>
              <input
                type="checkbox"
                checked={showMarkers}
                onChange={(e) => setShowMarkers(e.target.checked)}
              />{' '}
              {t('Markers')}
            </label>
          )}
        </div>
        <div className="featured-list">
          {featuredDestinations.map((d) => (
            <button type="button" key={d.slug} onClick={() => handleMarkerClick(d)}>
              {t(d.name)}
              <small>{localizedCountry(d.country, locale)}</small>
            </button>
          ))}
        </div>
        <div className="map-credit">
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
          >
            Geocoding © OpenStreetMap contributors
          </a>
          {' · '}
          <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">
            GeoNames
          </a>
          {' · Natural Earth · OurAirports'}
          {!detailedMapsAvailable && ' · Earth: NASA'}
        </div>
      </section>
      <div className="explore-scene">
        <div role="group" aria-label={t('Map view')} className="map-modes">
          {['earth', 'satellite', 'streets'].map((mode) => (
            <button
              type="button"
              key={mode}
              disabled={mode !== 'earth' && !mapsEnabled}
              aria-pressed={view === mode}
              onClick={() => changeView(mode)}
            >
              {t(mode[0].toUpperCase() + mode.slice(1))}
            </button>
          ))}
        </div>
        {mapsEnabled === false && (
          <p role="status" className="map-mode-status">
            {t('Satellite and Streets need a Mapbox connection.')}
          </p>
        )}
        <div className="map-viewport">
          {detailedMapsAvailable ? (
            <ExploreMap
              ref={mapRef}
              destinations={featuredDestinations}
              selectedDestination={selectedDestination}
              showMarkers={showMarkers}
              onPointClick={handleGlobeClick}
              onDestinationClick={handleMarkerClick}
              view={view}
              initialCenter={mapCenter}
              onReady={sceneReady}
              onSatelliteUnavailable={() => {
                if (view !== 'satellite') return
                setView('streets')
                setSatelliteLimited(true)
              }}
              onFailure={() => {
                setView('earth')
                setMapFailed(true)
                setGlobeReady(false)
              }}
            />
          ) : (
            <Globe3D
              ref={globeRef}
              className="explore-earth"
              onGlobeReady={sceneReady}
              onBlocked={markBlocked}
              fallback={<div className="earth-fallback">{t("Explore by name")}</div>}
              pointsData={[
                ...(showMarkers
                  ? featuredDestinations.filter((d) => d.slug !== selectedDestination?.slug)
                  : []),
                ...(selectedDestination ? [selectedDestination] : [])
              ]}
              pointColor={(d) => (d === selectedDestination ? '#ffffff' : '#ffd75d')}
              pointAltitude={0.005}
              pointRadius={(d) => (d === selectedDestination ? 1.15 : 0.72)}
              pointsTransitionDuration={0}
              pointLabel={(d) => {
                const label = document.createElement('span')
                label.textContent = [t(d.name), localizedCountry(d.country, locale)].filter(Boolean).join(', ')
                return label
              }}
              onPointClick={handleMarkerClick}
              onGlobeClick={handleGlobeClick}
            />
          )}
          {!blocked && !detailedMapsAvailable && (
            <div className="earth-tools">
              <ZoomControls globe={globeRef} />
            </div>
          )}
          {satelliteLimited && view === 'streets' && (
            <p role="status" className="map-notice" style={{ bottom: 42 }}>
              {t('Satellite imagery is busy. Showing Streets. Try Satellite again later.')}
            </p>
          )}
          {mapFailed && !blocked && (
            <p role="status" className="map-notice">{t('Detailed maps unavailable. Showing Earth.')}</p>
          )}
        </div>
      </div>

      {/* Panel */}
      {selectedDestination && (
        <DestinationPanel
          animateArrival={globeReady && !blocked && !detailedMapsAvailable && !reducedMotion}
          key={[selectedDestination.name, selectedDestination.lat, selectedDestination.lng].join(
            ':'
          )}
          onChooseCity={chooseSearchResult}
          destination={selectedDestination}
          brief={
            brief?.mode === 'ai' && brief.locale !== locale
              ? curatedBriefFor(selectedDestination) || fallbackBrief(selectedDestination.name)
              : brief
          }
          isLoading={isLoadingBrief}
          tripContext={tripContext}
          onClose={() => {
            cancelLookup()
            briefRequestId.current++
            briefAbortRef.current?.abort()
            setSelectedDestination(null)
            setBrief(null)
            setPanelHeightPx(0)
          }}
          onGenerate={
            aiAvailable &&
            !selectedDestination.isRemoteArea &&
            selectedDestination.planningEligible !== false
              ? () => {
                  setLocationMessage('')
                  loadBrief(selectedDestination, true)
                }
              : undefined
          }
          onOpenChat={aiAvailable ? () => setChatOpenTrigger((t) => t + 1) : undefined}
          isMobile={isMobile}
          onHeightPxChange={setPanelHeightPx}
        />
      )}

      {aiAvailable && (
        <ChatWidget
          key={JSON.stringify([
            selectedDestination?.lat,
            selectedDestination?.lng,
            selectedDestination?.name,
            locale
          ])}
          destinationContext={selectedDestination}
          isMobile={isMobile}
          panelOpen={!!selectedDestination}
          panelHeightPx={panelHeightPx}
          openTrigger={chatOpenTrigger}
        />
      )}
    </main>
  )
}

export default function GlobePage() {
  return (
    <Suspense
      fallback={
        <div
          id="main-content"
          className="relative h-[calc(100dvh-76px)] bg-primary flex items-center justify-center"
        >
          <div className="text-center text-white">
            <div className="w-16 h-16 border-4 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p><Copy>Loading Globe…</Copy></p>
          </div>
        </div>
      }
    >
      <GlobePageContent />
    </Suspense>
  )
}
