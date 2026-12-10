import React, { useState, useEffect, useRef, useMemo } from 'react';
import defaultBgUrl from '@malvinas/background.jpg';
import iosBgUrl from './assets/default-bg-ios.jpg';
import iconWhatsApp from './assets/icon-whatsapp.jpg';
import iconInstagram from './assets/icon-instagram.jpg';
import iconTikTok from './assets/icon-tiktok.jpg';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { MapPin, RefreshCw, Share2, Navigation, Wifi, Edit3, Search, X } from 'lucide-react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Geolocation } from '@capacitor/geolocation';
import { locationLabel } from './lib/location-label';
import { PrivacyNotice } from './components/PrivacyNotice';
import { ArrivalRecognition } from './components/ArrivalRecognition';
import { arrivalPlace, isInMalvinas, locationShareText } from './lib/islands-arrival';
import { generateArrivalImage } from './lib/arrival-image';
import { ipOnIOS, iosSearchError, reverseOnIOS, searchOnIOS } from './lib/ios-location';

interface ShareDirectPlugin {
  share(options: { pkg: string; base64: string; mimeType: string; text: string }): Promise<void>;
}
const ShareDirect = registerPlugin<ShareDirectPlugin>('ShareDirect');

interface LocationSettingsPlugin {
  isLocationEnabled(): Promise<{ enabled: boolean }>;
  openSettings(): Promise<void>;
}
const LocationSettings = registerPlugin<LocationSettingsPlugin>('LocationSettings');

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}


const queryClient = new QueryClient();

const MONTE_LONGDON_LAT = -51.6685797;
const MONTE_LONGDON_LON = -57.9807795;

type LocationSource = 'gps' | 'ip' | 'manual' | null;

function isPermissionDeniedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  return 'code' in error && (error as { code?: number }).code === 1;
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function formatDegrees(value: number, posLabel: string, negLabel: string): string {
  return value >= 0
    ? `${value.toFixed(4)}° ${posLabel}`
    : `${Math.abs(value).toFixed(4)}° ${negLabel}`;
}

/** Try GPS geolocation. Resolves with coordinates or rejects on failure. */
async function fetchByGPS(): Promise<{ lat: number; lon: number }> {
  if (Capacitor.getPlatform() === 'ios') {
    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true, timeout: 15000, maximumAge: 0,
    });
    return { lat: pos.coords.latitude, lon: pos.coords.longitude };
  }
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('no-geolocation'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      async (err) => {
        // Keep an explicit "No permitir" decision separate from the global
        // Location switch. In that case the user asked not to grant GPS and
        // the app should continue with the approximate IP location instead
        // of opening Android Settings.
        if (Capacitor.getPlatform() === 'android' && err.code !== 1) {
          try {
            const { enabled } = await LocationSettings.isLocationEnabled();
            if (!enabled) {
              reject(new Error('location-disabled'));
              return;
            }
          } catch {
            // Fall through and preserve the original geolocation error.
          }
        }
        reject(err);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
}

/** Preserve Android/web behavior; iPhone uses the separately reviewed provider. */
async function fetchByIP(): Promise<{ lat: number; lon: number; city: string; country: string }> {
  if (__MALVINAS_IOS_BUILD__ || Capacitor.getPlatform() === 'ios') return ipOnIOS();
  const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error('ip-api-failed');
  const data = await res.json();
  if (typeof data.latitude !== 'number' || typeof data.longitude !== 'number') {
    throw new Error('ip-api-no-coords');
  }
  return {
    lat: data.latitude,
    lon: data.longitude,
    // IP data provides a locality and region, but does not establish a partido/county.
    city: locationLabel({ city: data.city, state: data.region, country: data.country_name, country_code: data.country_code }) ?? '',
    country: data.country_name ?? '',
  };
}

/** Reverse geocode coordinates to a locality and administrative-area label. */
async function reverseGeocode(lat: number, lon: number): Promise<string | null> {
  if (__MALVINAS_IOS_BUILD__ || Capacitor.getPlatform() === 'ios') return reverseOnIOS(lat, lon);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=es`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'MalvinasApp/1.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const a = data.address ?? {};
    return locationLabel(a);
  } catch {
    return null;
  }
}

/** Geocode a city name using OpenStreetMap Nominatim (free, no key). */
async function geocodeCity(query: string): Promise<{ lat: number; lon: number; displayName: string }> {
  if (__MALVINAS_IOS_BUILD__ || Capacitor.getPlatform() === 'ios') return searchOnIOS(query);
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=1`;
  const res = await fetch(url, {
    headers: { 'Accept-Language': 'es', 'User-Agent': 'MalvinasApp/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error('geocode-failed');
  const data = await res.json();
  if (!data.length) throw new Error('not-found');
  return {
    lat: parseFloat(data[0].lat),
    lon: parseFloat(data[0].lon),
    displayName: locationLabel(data[0].address ?? {}) || 'Ubicación seleccionada',
  };
}

async function generateStoryImage(
  backgroundImg: HTMLImageElement | null,
  distanceKm: number,
  locationLabel: string
): Promise<Blob> {
  // Guarantee every web font is rasterised before we draw a single glyph
  await document.fonts.ready;

  const W = 1080, H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width  = W;
  canvas.height = H;

  // alpha:false lets the compositor skip alpha-blending the root layer,
  // which also avoids premultiplied-alpha rounding on fully-opaque fills.
  const ctx = canvas.getContext('2d', { alpha: false })!;

  // Maximum quality for drawImage scaling
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality  = 'high';

  // ── Background ────────────────────────────────────────────────
  if (backgroundImg) {
    const imgAspect    = backgroundImg.naturalWidth / backgroundImg.naturalHeight;
    const canvasAspect = W / H;
    let sx, sy, sw, sh;
    if (imgAspect > canvasAspect) {
      sh = backgroundImg.naturalHeight;
      sw = sh * canvasAspect;
      sx = (backgroundImg.naturalWidth - sw) / 2;
      sy = 0;
    } else {
      sw = backgroundImg.naturalWidth;
      sh = sw / canvasAspect;
      sx = 0;
      sy = (backgroundImg.naturalHeight - sh) / 2;
    }
    ctx.drawImage(backgroundImg, sx, sy, sw, sh, 0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#74ACDF');
    grad.addColorStop(1, '#1a3d6e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Dark overlay — identical opacity to current design
  ctx.fillStyle = 'rgba(0, 20, 60, 0.55)';
  ctx.fillRect(0, 0, W, H);

  // Shared text axis
  ctx.textAlign = 'center';

  // ── "ESTOY A" ──────────────────────────────────────────────────
  ctx.save();
  ctx.fillStyle   = '#FFFFFF';
  ctx.font        = 'bold 88px Georgia, serif';
  ctx.textBaseline = 'top';
  // Wide tracking — Canvas Level 2 (Chrome 99+, Firefox 116+, Safari 17.2+)
  (ctx as any).letterSpacing = '8px';
  ctx.shadowColor   = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur    = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.fillText('ESTOY A', 540, 200);
  ctx.restore();

  // ── Separator line ────────────────────────────────────────────
  ctx.save();
  ctx.strokeStyle = '#74ACDF';
  ctx.lineWidth   = 4;
  ctx.beginPath();
  ctx.moveTo(160, 420);
  ctx.lineTo(920, 420);
  ctx.stroke();
  ctx.restore();

  // ── Distance number ────────────────────────────────────────────
  const formattedDist = distanceKm >= 1000
    ? Math.round(distanceKm).toLocaleString('es-AR')
    : Math.round(distanceKm).toString();

  ctx.save();
  ctx.fillStyle    = '#FFFFFF';
  ctx.font         = 'bold 180px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.shadowColor   = 'rgba(0,0,0,0.60)';
  ctx.shadowBlur    = 22;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;
  ctx.fillText(formattedDist + ' km', 540, 620);
  ctx.restore();

  // ── "de nuestras Islas Malvinas" ──────────────────────────────
  ctx.save();
  ctx.font         = 'bold 80px Arial, sans-serif';
  ctx.fillStyle    = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.shadowColor   = 'rgba(0,0,0,0.50)';
  ctx.shadowBlur    = 10;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.fillText('de nuestras Islas Malvinas', 540, 780);
  ctx.restore();

  // ── Footer: location + date/time ─────────────────────────────
  const now     = new Date();
  const dateStr = now.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

  ctx.save();
  ctx.textBaseline  = 'middle';
  ctx.shadowColor   = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur    = 10;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1;

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font      = '44px Arial, sans-serif';
  ctx.fillText(locationLabel, 540, 1780, 940);

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font      = '38px Arial, sans-serif';
  ctx.fillText(`${dateStr}  ·  ${timeStr}`, 540, 1860);

  ctx.restore();

  // Lossless PNG — no quality argument (PNG is always lossless)
  return new Promise((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('No se pudo exportar la historia'));
    }, 'image/png');
  });
}

async function shareStoryImage(blob: Blob, distanceKm: number) {
  const file = new File([blob], 'malvinas-historia.jpg', { type: 'image/jpeg' });
  const distText = distanceKm >= 1000
    ? Math.round(distanceKm).toLocaleString('es-AR')
    : Math.round(distanceKm).toString();

  if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: 'Las Malvinas son Argentinas',
        text: `Estoy a ${distText} km de Islas Malvinas. Las Malvinas son Argentinas.`,
      });
    } catch {
      // User cancelled — no action needed
    }
  } else {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'malvinas-historia.jpg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

/**
 * Instagram Feed accepts portrait images up to a 4:5 aspect ratio.
 * Keep the complete 9:16 story visible instead of letting Instagram crop
 * its top and bottom when the user chooses Feed.
 */
async function prepareInstagramFeedImage(blob: Blob): Promise<Blob> {
  const sourceUrl = URL.createObjectURL(blob);
  const image = new Image();

  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('No se pudo preparar la imagen para Instagram'));
      image.src = sourceUrl;
    });

    const width = 1080;
    const height = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('No se pudo crear el lienzo para Instagram');

    ctx.fillStyle = '#00143c';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Contain the story inside the 4:5 canvas so no text or footer is lost.
    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const drawnWidth = image.naturalWidth * scale;
    const drawnHeight = image.naturalHeight * scale;
    const left = (width - drawnWidth) / 2;
    const top = (height - drawnHeight) / 2;
    ctx.drawImage(image, left, top, drawnWidth, drawnHeight);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error('No se pudo exportar la imagen para Instagram'));
      }, 'image/jpeg', 0.95);
    });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

const SolDeMayo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className}>
    <circle cx="50" cy="50" r="16" fill="#FDB813" />
    <g fill="#FDB813">
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i * 360) / 16;
        const transform = `rotate(${angle} 50 50)`;
        const isWavy = i % 2 !== 0;
        if (isWavy) {
          return <path key={i} d="M48 20 C48 15 52 10 50 5 C48 10 52 15 52 20 Z" transform={transform} />;
        }
        return <path key={i} d="M48.5 20 L50 5 L51.5 20 Z" transform={transform} />;
      })}
    </g>
  </svg>
);

const MalvinasSilhouette = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 326 215" className={className} fill="currentColor">
    <path d="M129.2,32.7c-5.2-4.1-13.8-3.7-18.4,1.8c-2.3,2.8-3.5,6.2-3.5,9.6c0,8.3,1.8,11.1-2.8,17.5c-4.6,6.5-12.9,9.2-20.3,13.8c-7.4,4.6-9.2,8.3-9.2,13.8c0,4.6-2.8,7.4-4.6,12.9c-2.8,7.4-3.7,11.1-5.5,16.6c-2.8,8.3-8.3,11.1-12.9,16.6c-4.6,5.5-11.1,10.1-18.4,12.9c-8.3,3.7-12.9,7.4-12.9,14.8c0,6.5,4.6,11.1,9.2,14.8c5.5,4.6,11.1,8.3,18.4,9.2c8.3,0.9,14.8,2.8,20.3-1.8c6.5-5.5,12.9-10.1,19.4-14.8c6.5-4.6,12.9-10.1,20.3-11.1c8.3-0.9,14.8,0.9,22.1,1.8c8.3,0.9,15.7,2.8,22.1-1.8c6.5-5.5,11.1-11.1,16.6-18.4c4.6-6.5,9.2-12.9,11.1-20.3c1.8-8.3,1.8-15.7,0-23.1c-1.8-8.3-5.5-15.7-11.1-21.2c-6.5-6.5-12.9-10.1-21.2-12.9c-8.3-2.8-15.7-4.6-23.1-4.6C138.4,43.7,133.8,36.4,129.2,32.7z"/>
    <path d="M228.8,32.7c-1.8-6.5-8.3-11.1-14.8-12.9c-7.4-1.8-14.8-2.8-22.1,0c-8.3,2.8-15.7,7.4-21.2,13.8c-6.5,6.5-11.1,14.8-13.8,23.1c-2.8,8.3-3.7,17.5-1.8,25.8c1.8,8.3,5.5,15.7,11.1,22.1c6.5,6.5,13.8,11.1,22.1,14.8c8.3,3.7,16.6,5.5,25.8,5.5c8.3,0,16.6-1.8,24-6.5c7.4-4.6,13.8-10.1,19.4-17.5c4.6-6.5,8.3-14.8,9.2-23.1c0.9-8.3,0-16.6-2.8-24.9c-2.8-8.3-7.4-15.7-13.8-21.2C243.6,37.3,236.2,34.5,228.8,32.7z"/>
  </svg>
);

/** Badge showing how the location was obtained */
function SourceBadge({ source, city }: { source: LocationSource; city: string | null }) {
  if (!source) return null;
  const configs = {
    gps: {
      icon: <Navigation className="w-3 h-3" />,
      label: Capacitor.getPlatform() === 'ios'
        ? (city ? `Ubicación del dispositivo — ${city}` : 'Ubicación del dispositivo')
        : (city ? `GPS preciso — ${city}` : 'GPS preciso'),
      cls: 'bg-emerald-500/20 border-emerald-400/30 text-emerald-300',
    },
    ip: {
      icon: <Wifi className="w-3 h-3" />,
      label: city ? `Aprox. por IP — ${city}` : 'Ubicacion aproximada por IP',
      cls: 'bg-amber-500/20 border-amber-400/30 text-amber-300',
    },
    manual: {
      icon: <Edit3 className="w-3 h-3" />,
      label: city ? `Ubicación ingresada — ${city}` : 'Ubicación ingresada manualmente',
      cls: 'bg-sky-500/20 border-sky-400/30 text-sky-300',
    },
  };
  const cfg = configs[source];
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 text-center text-xs font-medium px-2.5 py-1 rounded-full border [&>svg]:shrink-0 ${cfg.cls}`}>
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

/** Manual entry form — city search or raw lat/lon */
function ManualForm({ onConfirm }: { onConfirm: (lat: number, lon: number, label: string) => void }) {
  const [mode, setMode] = useState<'city' | 'coords'>('city');
  const [cityInput, setCityInput] = useState('');
  const [latInput, setLatInput] = useState('');
  const [lonInput, setLonInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCitySearch = async () => {
    const q = cityInput.trim();
    if (!q) return;
    setBusy(true);
    setError(null);
    try {
      const result = await geocodeCity(q);
      onConfirm(result.lat, result.lon, result.displayName);
    } catch (e: unknown) {
      if (Capacitor.getPlatform() === 'ios') {
        setError(iosSearchError(e));
        return;
      }
      const msg = e && typeof e === 'object' && 'code' in e && e.code === 'not-found'
        ? 'not-found' : e instanceof Error ? e.message : '';
      setError(msg === 'not-found'
        ? 'No se encontró esa ciudad. Intentá con un nombre más específico.'
        : 'Error al buscar. Verificá tu conexion e intentá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  const handleCoordsConfirm = () => {
    // iPhone rejects partial numbers such as "51abc"; preserve Android's parser.
    const parse = Capacitor.getPlatform() === 'ios' ? Number : parseFloat;
    const lat = parse(latInput.trim().replace(',', '.'));
    const lon = parse(lonInput.trim().replace(',', '.'));
    if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      setError('Coordenadas inválidas. Latitud: -90 a 90. Longitud: -180 a 180.');
      return;
    }
    onConfirm(lat, lon, `${lat.toFixed(4)}, ${lon.toFixed(4)}`);
  };

  return (
    <div
      className="w-full bg-black/30 border border-white/15 rounded-2xl p-5 backdrop-blur-md animate-in zoom-in-95 fade-in duration-400"
      data-testid="manual-form"
    >
      <div className="flex items-center gap-2 mb-4">
        <Edit3 className="w-4 h-4 text-[#74ACDF]" />
        <p className="text-white font-semibold text-sm">Ingresar ubicación manualmente</p>
      </div>

      {/* Mode tabs */}
      <div className="flex bg-white/10 rounded-lg p-1 mb-4">
        <button
          onClick={() => { setMode('city'); setError(null); }}
          className={`flex-1 text-xs font-semibold py-1.5 rounded-md transition-all duration-200 ${
            mode === 'city' ? 'bg-[#74ACDF] text-[#00143c]' : 'text-white/60 hover:text-white'
          }`}
        >
          Ciudad
        </button>
        <button
          onClick={() => { setMode('coords'); setError(null); }}
          className={`flex-1 text-xs font-semibold py-1.5 rounded-md transition-all duration-200 ${
            mode === 'coords' ? 'bg-[#74ACDF] text-[#00143c]' : 'text-white/60 hover:text-white'
          }`}
        >
          Coordenadas
        </button>
      </div>

      {mode === 'city' ? (
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Ej: Buenos Aires, Argentina"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCitySearch()}
            data-testid="input-manual-city"
            className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-[#74ACDF]/60 focus:bg-white/15 transition-all"
          />
          <button
            onClick={handleCitySearch}
            disabled={busy || !cityInput.trim()}
            data-testid="button-search-city"
            className="bg-[#74ACDF] hover:bg-[#5a93c7] active:bg-[#4a82b3] disabled:opacity-50 text-[#00143c] px-3 py-2.5 rounded-lg font-bold transition-colors flex items-center gap-1.5"
          >
            {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            inputMode="decimal"
            placeholder="Latitud (-90 a 90)"
            value={latInput}
            onChange={(e) => setLatInput(e.target.value)}
            data-testid="input-manual-lat"
            className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-[#74ACDF]/60 focus:bg-white/15 transition-all"
          />
          <input
            type="text"
            inputMode="decimal"
            placeholder="Longitud (-180 a 180)"
            value={lonInput}
            onChange={(e) => setLonInput(e.target.value)}
            data-testid="input-manual-lon"
            className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-[#74ACDF]/60 focus:bg-white/15 transition-all"
          />
          <button
            onClick={handleCoordsConfirm}
            disabled={!latInput.trim() || !lonInput.trim()}
            data-testid="button-confirm-coords"
            className="bg-[#74ACDF] hover:bg-[#5a93c7] active:bg-[#4a82b3] disabled:opacity-50 text-[#00143c] px-3 py-2.5 rounded-lg font-bold transition-colors"
          >
            OK
          </button>
        </div>
      )}

      {error && (
        <p className="mt-3 text-red-300 text-xs leading-snug" data-testid="manual-form-error">
          {error}
        </p>
      )}
    </div>
  );
}

function MainScreen() {
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [locationSource, setLocationSource] = useState<LocationSource>(null);
  const [locationCity, setLocationCity] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Obteniendo ubicacion GPS...');
  const [loading, setLoading] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
  const [backgroundImg, setBackgroundImage] = useState<HTMLImageElement | null>(null);
  const [generatingStory, setGeneratingStory] = useState(false);
  const [storyBlob, setStoryBlob] = useState<Blob | null>(null);
  const [sharingIOS, setSharingIOS] = useState(false);
  const [shareError, setShareError] = useState('');
  const [storyText, setStoryText] = useState('');
  const isIOS = Capacitor.getPlatform() === 'ios';
  const [storyPreviewUrl, setStoryPreviewUrl] = useState<string | null>(null);
  const retryAfterSettingsRef = useRef(false);
  const fetchLocationRef = useRef<() => void>(() => {});

  /**
   * Fetch location with platform-specific fallbacks:
   * - Native Android: GPS first. If the user denies the permission, use the
   *   approximate IP location. If Android's global Location switch is off,
   *   open its system settings because an ordinary app cannot enable it.
   * - Web: browser GPS, IP-based geolocation, then manual form.
   */
  const fetchLocation = async () => {
    setLoading(true);
    setLocation(null);
    setLocationSource(null);
    setLocationCity(null);
    setShowManualForm(false);
    setStatusMessage('Obteniendo ubicacion GPS...');

    // --- Tier 1: GPS ---
    try {
      const coords = await fetchByGPS();
      setLocation(coords);
      setLocationSource('gps');
      setLocationCity(null);
      setStatusMessage('');
      setLoading(false);
      // Reverse geocode in background — updates city label when ready
      reverseGeocode(coords.lat, coords.lon).then((city) => {
        if (city) setLocationCity(city);
      });
      return;
    } catch (error) {
      if (Capacitor.getPlatform() === 'android') {
        const isDisabled = error instanceof Error && error.message === 'location-disabled';
        if (isDisabled) {
          // Android's permission dialog grants access but cannot enable the
          // device-wide Location switch. Only Android can change this switch,
          // so open the system screen and retry when the app becomes visible.
          setLoading(false);
          setStatusMessage('');
          retryAfterSettingsRef.current = true;
          try {
            await LocationSettings.openSettings();
          } catch (settingsError) {
            retryAfterSettingsRef.current = false;
            console.error('No se pudieron abrir los ajustes de ubicacion:', settingsError);
            setShowManualForm(true);
          }
        } else if (isPermissionDeniedError(error)) {
          // The user selected "No permitir": close the permission flow and
          // continue automatically with the less precise IP approximation.
          setStatusMessage('Buscando ubicacion aproximada...');
          try {
            const ipData = await fetchByIP();
            setLocation({ lat: ipData.lat, lon: ipData.lon });
            setLocationSource('ip');
            setLocationCity(ipData.city || ipData.country || null);
            setStatusMessage('');
            setLoading(false);
          } catch {
            setStatusMessage('');
            setLoading(false);
            setShowManualForm(true);
          }
        } else {
          setLoading(false);
          setStatusMessage('');
          setShowManualForm(true);
        }
        return;
      }

      // GPS failed — try IP next
      setStatusMessage('GPS no disponible. Buscando por IP...');
    }

    // --- Tier 2: IP geolocation ---
    try {
      const ipData = await fetchByIP();
      setLocation({ lat: ipData.lat, lon: ipData.lon });
      setLocationSource('ip');
      setLocationCity(ipData.city || ipData.country || null);
      setStatusMessage('');
      setLoading(false);
      return;
    } catch {
      // IP also failed — show manual form
      setStatusMessage('');
    }

    // --- Tier 3: Manual form ---
    setLoading(false);
    setShowManualForm(true);
  };

  const handleManualConfirm = (lat: number, lon: number, label: string) => {
    setLocation({ lat, lon });
    setLocationSource('manual');
    setLocationCity(label);
    setShowManualForm(false);
  };

  useEffect(() => {
    // An old saved photo must not override the approved iPhone illustration.
    // The development-only preview changes the artwork, not the location provider.
    const previewIOS = import.meta.env.DEV
      && new URLSearchParams(window.location.search).get('preview') === 'iphone';
    const savedBg = isIOS || previewIOS ? null : localStorage.getItem('malvinas-bg');
    const bgSrc = isIOS || previewIOS ? iosBgUrl : savedBg ?? defaultBgUrl;
    setBackgroundUrl(bgSrc);
    const img = new Image();
    img.onload = () => setBackgroundImage(img);
    img.src = bgSrc;
    fetchLocation();
  }, []);

  // Returning from Android's Location settings should resume the same GPS
  // flow automatically, without requiring a second in-app dialog or button.
  fetchLocationRef.current = fetchLocation;
  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return;

    const retryWhenVisible = () => {
      if (
        retryAfterSettingsRef.current &&
        document.visibilityState === 'visible'
      ) {
        retryAfterSettingsRef.current = false;
        fetchLocationRef.current();
      }
    };

    window.addEventListener('focus', retryWhenVisible);
    document.addEventListener('visibilitychange', retryWhenVisible);
    return () => {
      window.removeEventListener('focus', retryWhenVisible);
      document.removeEventListener('visibilitychange', retryWhenVisible);
    };
  }, []);

  const distanceKm = location
    ? haversineDistance(location.lat, location.lon, MONTE_LONGDON_LAT, MONTE_LONGDON_LON)
    : null;
  const formattedDistance = distanceKm !== null
    ? (distanceKm >= 1000 ? Math.round(distanceKm).toLocaleString('es-AR') : Math.round(distanceKm).toString())
    : '--';
  const arrived = location ? isInMalvinas(location.lat, location.lon) : false;
  const place = arrived && location
    ? arrivalPlace(location.lat, location.lon, locationCity)
    : null;
  const arrivalAt = useMemo(() => new Date(), [location]);

  const onCreate = async () => {
    if (!location || distanceKm === null) return;
    setGeneratingStory(true);
    setShareError('');
    try {
      const label = locationCity
        ? locationCity
        : `${formatDegrees(location.lat, 'N', 'S')}  |  ${formatDegrees(location.lon, 'E', 'O')}`;
      const blob = arrived && place
        ? await generateArrivalImage(place, new Date(), isIOS)
        : await generateStoryImage(backgroundImg, distanceKm, label);
      const url = URL.createObjectURL(blob);
      setStoryText(locationShareText(arrived, formattedDistance));
      setStoryBlob(blob);
      setStoryPreviewUrl(url);
    } catch (err) {
      setShareError('No se pudo generar la imagen. Volvé a intentarlo.');
      console.error(err);
    } finally {
      setGeneratingStory(false);
    }
  };

  const onClosePreview = () => {
    if (storyPreviewUrl) URL.revokeObjectURL(storyPreviewUrl);
    setStoryPreviewUrl(null);
    setStoryBlob(null);
    setShareError('');
  };

  // iOS chooses the destination in its own share sheet, not by Android package ID.
  const onShareIOS = async (feed: boolean) => {
    if (!storyBlob || distanceKm === null || sharingIOS) return;
    setSharingIOS(true);
    setShareError('');
    let path: string | undefined;
    try {
      const blob = feed ? await prepareInstagramFeedImage(storyBlob) : storyBlob;
      path = `malvinas-${Date.now()}.${feed ? 'jpg' : 'png'}`;
      const { uri } = await Filesystem.writeFile({
        path, data: await blobToBase64(blob), directory: Directory.Cache,
      });
      await Share.share({
        title: 'Las Malvinas son Argentinas',
        text: storyText,
        files: [uri],
        dialogTitle: 'Compartir imagen',
      });
    } catch (error) {
      const message = String((error as Error)?.message || error);
      if (!/cancel|dismiss/i.test(message)) {
        setShareError('No se pudo compartir la imagen. Volvé a intentarlo.');
        console.error('Error al compartir en iPhone:', error);
      }
    } finally {
      if (path) await Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => {});
      setSharingIOS(false);
    }
  };

  const onShareToApp = async (pkg: string) => {
    if (!storyBlob || distanceKm === null) return;
    const shareText = storyText;
    const isInstagram = pkg === 'com.instagram.android';
    let blobToShare = storyBlob;
    let shareMimeType = 'image/png';
    let shareExtension = 'png';

    if (isInstagram) {
      try {
        blobToShare = await prepareInstagramFeedImage(storyBlob);
        shareMimeType = 'image/jpeg';
        shareExtension = 'jpg';
      } catch (error) {
        console.error('No se pudo adaptar la imagen para Instagram:', error);
      }
    }

    if (Capacitor.isNativePlatform()) {
      try {
        const base64 = await blobToBase64(blobToShare);
        // ShareDirect writes the file, wraps it in a FileProvider URI, and opens the app.
        await ShareDirect.share({ pkg, base64, mimeType: shareMimeType, text: shareText });
      } catch {
        // Fallback: generic share sheet
        try {
          const base64 = await blobToBase64(blobToShare);
          const fileName = `malvinas-historia-${Date.now()}.${shareExtension}`;
          await Filesystem.writeFile({ path: fileName, data: base64, directory: Directory.Cache });
          const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
          await Share.share({ title: 'Las Malvinas son Argentinas', text: shareText, url: uri });
        } catch { /* cancelado */ }
      }
    } else {
      const file = new File([blobToShare], `malvinas-historia.${shareExtension}`, { type: shareMimeType });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Las Malvinas son Argentinas', text: shareText });
        } catch { /* cancelado */ }
      } else {
        const url = URL.createObjectURL(blobToShare);
        const a = document.createElement('a');
        a.href = url; a.download = 'malvinas-historia.jpg'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center overflow-hidden font-sans bg-[#0D1B2A]" style={isIOS ? { paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' } : undefined}>
      {/* Background Layer */}
      {backgroundUrl ? (
        <img src={backgroundUrl} alt="Fondo" className="absolute inset-0 w-full h-full object-cover z-0" />
      ) : (
        <div className="absolute inset-0 w-full h-full z-0 bg-gradient-to-b from-[#74ACDF] to-[#1a3d6e] flex items-center justify-center">
          <MalvinasSilhouette className="w-[55%] text-[#4A8FCE] opacity-30 mix-blend-overlay" />
        </div>
      )}

      {/* Dark Overlay */}
      <div className="absolute inset-0 z-10 bg-[#00143c]/50 backdrop-blur-[2px]" />

      {/* Main UI */}
      <div className="relative z-20 flex flex-col items-center w-full max-w-md px-6 py-10 min-h-[100dvh] justify-between">

        {/* Header — sol e título removidos */}
        <div />

        {/* Hero Data */}
        <div className="flex flex-col items-center justify-center w-full flex-1 my-8 gap-4">

          {/* Status / loading */}
          {loading && (
            <div className="flex flex-col items-center gap-3 animate-in fade-in duration-400" data-testid="status-location">
              <RefreshCw className="w-7 h-7 text-[#74ACDF] animate-spin" />
              <p className="text-white/80 font-medium text-sm">{statusMessage}</p>
            </div>
          )}

          {/* Distance display — shown when we have a location */}
          {!loading && location && arrived && place && (
            <div className="flex w-full flex-col items-center gap-3">
              <ArrivalRecognition place={place} at={arrivalAt} ios={isIOS} />
              <SourceBadge source={locationSource} city={isIOS && place !== 'Puerto Argentino' ? null : place} />
            </div>
          )}
          {!loading && location && !arrived && (
            <div className="flex flex-col items-center text-center animate-in zoom-in-95 fade-in duration-700">
              <div className="flex items-center gap-2 text-[#74ACDF] mb-3 opacity-90">
                <Navigation className="w-4 h-4 -mt-0.5" />
                <span className="text-2xl md:text-3xl font-semibold tracking-[0.2em] uppercase font-sans">
                  Estas a
                </span>
              </div>

              <div className="relative">
                <span
                  className="text-7xl md:text-8xl font-black text-white tracking-tighter font-sans drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
                  data-testid="text-distance"
                >
                  {formattedDistance}
                </span>
                <span className="absolute -right-10 bottom-3 text-2xl font-bold text-[#74ACDF] drop-shadow-md">
                  km
                </span>
              </div>

              <p className="text-xl md:text-2xl text-white mt-4 font-serif italic font-medium drop-shadow-md">
                de las Islas Malvinas
              </p>

              <div className="w-16 h-[3px] bg-[#74ACDF]/60 my-5 rounded-full" />

              <div className="flex w-full flex-col items-center gap-3">
                <SourceBadge source={locationSource} city={locationCity} />
                {/* lat/lon hidden — kept in DOM for data-testid consumers */}
                <span data-testid="text-latitude" className="hidden">{formatDegrees(location.lat, 'N', 'S')}</span>
                <span data-testid="text-longitude" className="hidden">{formatDegrees(location.lon, 'E', 'O')}</span>
              </div>
            </div>
          )}

          {/* Manual form — shown when both GPS and IP fail */}
          {!loading && showManualForm && (
            <div className="w-full flex flex-col items-center gap-4 animate-in fade-in duration-500">
              <div className="flex flex-col items-center gap-2 text-center" data-testid="status-location">
                <MapPin className="w-7 h-7 text-amber-400" />
                <p className="text-white font-semibold text-sm">{isIOS && location ? 'Ingresar otra ubicación' : 'No se pudo detectar tu ubicacion'}</p>
                <p className="text-white/60 text-xs">Ingresala manualmente para continuar</p>
              </div>
              <ManualForm onConfirm={handleManualConfirm} />
              {isIOS && location && (
                <button
                  onClick={() => setShowManualForm(false)}
                  data-testid="button-cancel-manual-location"
                  className="min-h-11 px-4 py-2 text-white/70 text-sm font-semibold underline underline-offset-4"
                >
                  Cancelar
                </button>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col gap-3 animate-in slide-in-from-bottom-8 fade-in duration-700 delay-300 fill-mode-both pb-4">
          {isIOS && !loading && !showManualForm && (
            <button
              onClick={() => setShowManualForm(true)}
              data-testid="button-manual-location"
              className="min-h-11 rounded-xl border border-white/30 px-4 py-3 text-white font-semibold"
            >
              Ingresar ubicación manualmente
            </button>
          )}
          <button
            onClick={fetchLocation}
            disabled={loading}
            data-testid="button-refresh"
            className="w-full relative overflow-hidden group bg-white/10 hover:bg-white/20 active:bg-white/15 text-white border border-white/20 px-6 py-4 rounded-xl font-semibold text-base flex items-center justify-center gap-3 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-md"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin text-[#74ACDF]' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
            {loading ? 'Actualizando...' : 'Actualizar ubicacion'}
          </button>

          <button
            onClick={onCreate}
            disabled={!location || loading || generatingStory}
            data-testid="button-share"
            className="w-full relative overflow-hidden group bg-[#74ACDF] hover:bg-[#5a93c7] active:bg-[#4a82b3] text-[#00143c] px-6 py-4 rounded-xl font-bold text-base flex items-center justify-center gap-3 transition-all duration-300 shadow-[0_4px_20px_rgba(116,172,223,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingStory ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <Share2 className="w-5 h-5 group-hover:-translate-y-1 group-hover:translate-x-1 transition-transform" />
            )}
            {generatingStory ? 'Generando...' : arrived ? 'Compartir reconocimiento' : 'Compartir'}
          </button>
          {shareError && !storyPreviewUrl && (
            <p role="alert" className="text-center text-sm text-white">{shareError}</p>
          )}

          <PrivacyNotice />
        </div>
      </div>

      {/* Story Preview Modal */}
      {storyPreviewUrl && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92 backdrop-blur-sm animate-in fade-in duration-300 p-6 overflow-auto" style={isIOS ? { paddingTop: 'max(24px, env(safe-area-inset-top))', paddingBottom: 'max(24px, env(safe-area-inset-bottom))' } : undefined}>
          <div className="relative flex flex-col items-center gap-5 w-full max-w-xs">

            {/* Close */}
            <button
              onClick={onClosePreview}
              className="absolute -top-1 -right-1 text-white/60 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full p-1.5"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Preview image */}
            <img
              src={storyPreviewUrl}
              alt="Vista previa de la historia"
              className="w-full rounded-2xl shadow-2xl border border-white/10"
              style={{ aspectRatio: '9/16', objectFit: 'cover' }}
            />

            {isIOS ? (
              <div className="w-full flex flex-col gap-3">
                <button disabled={sharingIOS} onClick={() => onShareIOS(false)} className="min-h-12 rounded-xl bg-[#74ACDF] text-[#0D1B2A] font-bold px-4 disabled:opacity-50">
                  {sharingIOS ? 'Preparando…' : 'Compartir historia'}
                </button>
                <button disabled={sharingIOS} onClick={() => onShareIOS(true)} className="min-h-12 rounded-xl border border-white/40 text-white font-semibold px-4 disabled:opacity-50">
                  Compartir para Feed (4:5)
                </button>
                <p className="text-white/70 text-xs text-center">Elegí WhatsApp, Instagram u otra app en el menú de iPhone. Las opciones dependen de las apps instaladas.</p>
                {shareError && <p role="alert" className="text-white text-sm text-center">{shareError}</p>}
              </div>
            ) : (
            <div className="w-full flex gap-4 justify-center">
              {/* WhatsApp */}
              <button
                onClick={() => onShareToApp('com.whatsapp')}
                className="flex flex-col items-center gap-2 group"
                aria-label="Compartir en WhatsApp"
              >
                <span className="w-16 h-16 rounded-2xl overflow-hidden shadow-lg ring-2 ring-white/10 group-active:scale-90 transition-transform duration-150">
                  <img src={iconWhatsApp} alt="WhatsApp" className="w-full h-full object-cover" />
                </span>
                <span className="text-white/80 text-xs font-semibold">WhatsApp</span>
              </button>

              {/* Instagram */}
              <button
                onClick={() => onShareToApp('com.instagram.android')}
                className="flex flex-col items-center gap-2 group"
                aria-label="Compartir en Instagram"
              >
                <span className="w-16 h-16 rounded-2xl overflow-hidden shadow-lg ring-2 ring-white/10 group-active:scale-90 transition-transform duration-150">
                  <img src={iconInstagram} alt="Instagram" className="w-full h-full object-cover" />
                </span>
                <span className="text-white/80 text-xs font-semibold">Instagram</span>
              </button>

              {/* TikTok */}
              <button
                onClick={() => onShareToApp('com.zhiliaoapp.musically')}
                className="flex flex-col items-center gap-2 group"
                aria-label="Compartir en TikTok"
              >
                <span className="w-16 h-16 rounded-2xl overflow-hidden shadow-lg ring-2 ring-white/10 group-active:scale-90 transition-transform duration-150">
                  <img src={iconTikTok} alt="TikTok" className="w-full h-full object-cover" />
                </span>
                <span className="text-white/80 text-xs font-semibold">TikTok</span>
              </button>
            </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MainScreen />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
