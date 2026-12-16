import { Mark } from '@/components/layout/Brand'
import { ImageResponse } from 'next/og'
export const runtime = 'edge'
export const alt = 'Fariela — Pick a place. Make it a trip'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 90,
          background: '#f8fafc',
          color: '#111b2e'
        }}
      >
        <div
          style={{ fontSize: 40, marginBottom: 40, display: 'flex', alignItems: 'center', gap: 16 }}
        >
          <Mark />
          Fariela
        </div>
        <div style={{ color: '#1748e8', fontSize: 98, maxWidth: 900 }}>
          Pick a place. Make it a trip.
        </div>
        <div style={{ fontSize: 28, marginTop: 34 }}>
          Travel planning for solo trips and adventures with friends
        </div>
      </div>
    ),
    size
  )
}
