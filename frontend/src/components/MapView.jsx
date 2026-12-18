// Komponen peta (Leaflet + OpenStreetMap). File ini dimuat terpisah (lazy)
// supaya halaman yang tidak menampilkan peta tetap ringan.

import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { DEFAULT_CENTER } from '../lib/geo'

const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

// Pin usaha: tetes hijau dengan titik putih; versi terpilih lebih besar dan gelap
function pinIcon(isActive) {
  const size = isActive ? 44 : 34
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    html: `<span class="umkm-pin ${isActive ? 'umkm-pin--active' : ''}" style="width:${size}px;height:${size}px"><span></span></span>`,
  })
}

const userIcon = L.divIcon({
  className: '',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: '<span class="user-dot" aria-hidden="true"></span>',
})

function BaseMap({ center, zoom, interactive = true, children, className = '' }) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      zoomControl={false}
      dragging={interactive}
      touchZoom={interactive}
      doubleClickZoom={interactive}
      scrollWheelZoom={interactive}
      boxZoom={interactive}
      keyboard={interactive}
      attributionControl
      className={`h-full w-full ${className}`}
    >
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} />
      {children}
    </MapContainer>
  )
}

/** Pindahkan peta ke titik tertentu setiap kali `target` berubah. */
function FlyTo({ target, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo(target, zoom ?? map.getZoom(), { duration: 0.6 })
  }, [map, target, zoom])
  return null
}

// ═══════════════════════════════════════════════════════════════════════
// Pemilih titik: peta digeser, pin tetap di tengah
// ═══════════════════════════════════════════════════════════════════════
function CenterReporter({ onChange }) {
  const map = useMapEvents({
    moveend: () => {
      const { lat, lng } = map.getCenter()
      onChange([Number(lat.toFixed(7)), Number(lng.toFixed(7))])
    },
  })
  return null
}

export function LocationPicker({ initial, flyTarget, onChange }) {
  return (
    <div className="relative h-full w-full">
      <BaseMap center={initial ?? DEFAULT_CENTER} zoom={initial ? 18 : 16}>
        <CenterReporter onChange={onChange} />
        <FlyTo target={flyTarget} zoom={18} />
      </BaseMap>
      {/* Pin tetap di tengah; ujung bawahnya menunjuk titik yang disimpan */}
      <span className="pointer-events-none absolute left-1/2 top-1/2 z-[500] -translate-x-1/2 -translate-y-full">
        <span className="umkm-pin umkm-pin--active" style={{ width: 44, height: 44 }}>
          <span />
        </span>
      </span>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Peta kecil di halaman detail usaha (tidak bisa digeser)
// ═══════════════════════════════════════════════════════════════════════
export function StaticPinMap({ point }) {
  return (
    <BaseMap center={point} zoom={17} interactive={false}>
      <Marker position={point} icon={pinIcon(true)} interactive={false} keyboard={false} />
    </BaseMap>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Peta semua usaha
// ═══════════════════════════════════════════════════════════════════════
function FitToPoints({ points, focus }) {
  const map = useMap()
  const hasFitted = useRef(false)
  useEffect(() => {
    if (hasFitted.current || points.length === 0) return
    hasFitted.current = true
    if (focus) map.setView(focus, 18)
    else if (points.length === 1) map.setView(points[0], 17)
    else map.fitBounds(points, { padding: [48, 48], maxZoom: 17 })
  }, [map, points, focus])
  return null
}

export function UmkmMap({ items, initialFocus, userPosition, selectedId, flyTarget, onSelect }) {
  const points = items.map((item) => item.point)

  return (
    <BaseMap center={points[0] ?? DEFAULT_CENTER} zoom={16}>
      <FitToPoints points={points} focus={initialFocus} />
      <FlyTo target={flyTarget} />
      {items.map((item) => (
        <Marker
          key={item.umkm.id}
          position={item.point}
          icon={pinIcon(item.umkm.id === selectedId)}
          zIndexOffset={item.umkm.id === selectedId ? 1000 : 0}
          title={item.umkm.business_name}
          alt={item.umkm.business_name}
          eventHandlers={{ click: () => onSelect(item.umkm.id) }}
        />
      ))}
      {userPosition && <Marker position={userPosition} icon={userIcon} interactive={false} keyboard={false} />}
    </BaseMap>
  )
}
