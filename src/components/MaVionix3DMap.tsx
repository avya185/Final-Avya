import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'motion/react';
import { Navigation2, Loader2, Globe2, MousePointerClick } from 'lucide-react';
// @ts-ignore: Ignore missing type declarations for CSS import
import 'maplibre-gl/dist/maplibre-gl.css';

type OfficeLocation = {
  id: string;
  name: string;
  tag: string;
  address: string;
  pincode: string;
  phone: string;
  phoneHref: string;
  email: string;
  lng: number;
  lat: number;
  primary?: boolean;
};

const OFFICES: OfficeLocation[] = [
  {
    id: 'rohini-hq',
    name: 'MaVionix Headquarters',
    tag: 'HQ',
    address: 'A-1/86, Sector-17,Rohini, Delhi',
    pincode: '110085',
    phone: '+91 70651-32579',
    phoneHref: '+917065132579',
    email: 'contactmavionix@gmail.com',
    lng: 77.115725,
    lat: 28.738175,
    primary: true,
  },

];

const PRIMARY = OFFICES.find((o) => o.primary) ?? OFFICES[0];
const OPENFREEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const OPENFREEMAP_TILES_URL = 'https://tiles.openfreemap.org/planet';

type MaplibreMap = any;
type MaplibreMarker = any;

function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    setIsDark(root.classList.contains('dark'));
    const observer = new MutationObserver(() => setIsDark(root.classList.contains('dark')));
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

function useInView<T extends HTMLElement>(rootMargin = '200px') {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!ref.current || inView) return;
    const el = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  return { ref, inView };
}

export default function MaVionix3DMap() {
  const isDark = useIsDarkMode();
  const { ref: sectionRef, inView } = useInView<HTMLDivElement>('250px');
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MaplibreMap | null>(null);
  const markersRef = useRef<MaplibreMarker[]>([]);
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  
  const mapInitialized = useRef(false);

  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [activeOffice, setActiveOffice] = useState<OfficeLocation>(PRIMARY);

  useEffect(() => {
    injectMarkerStylesOnce();
  }, []);

  useEffect(() => {
    if (!inView || mapInitialized.current || !mapContainerRef.current) return;
    
    let map: MaplibreMap | null = null;
    let readyTimeout: number | undefined;
    mapInitialized.current = true;
    setStatus('loading');

    (async () => {
      try {
        const maplibregl = (await import('maplibre-gl')).default;

        map = new maplibregl.Map({
          container: mapContainerRef.current!,
       
          style: OPENFREEMAP_STYLE_URL,
          center: [20, 15],
          zoom: 1.1,
          pitch: 0,
          bearing: 0,
          maxPitch: 75,
          attributionControl: { compact: true },
     
          canvasContextAttributes: { antialias: true, alpha: true },
          dragRotate: true,
          pitchWithRotate: true,
          cooperativeGestures: true,
        });

        map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
        map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

       
        readyTimeout = window.setTimeout(() => {
          setStatus((current) => (current === 'ready' ? current : 'error'));
        }, 12000);

        map.on('error', (e: any) => {
          console.error('MaVionix 3D map error', e?.error || e);
        });

        map.on('load', () => {
          window.clearTimeout(readyTimeout);

        
          map!.setProjection({ type: 'globe' } as any);
          const styleLayers = map!.getStyle().layers || [];
          let labelLayerId: string | undefined;
          for (const layer of styleLayers) {
            if (layer.type === 'symbol' && (layer as any).layout?.['text-field']) {
              labelLayerId = layer.id;
              break;
            }
          }
          map!.addSource('openfreemap-buildings', {
            type: 'vector',
            url: OPENFREEMAP_TILES_URL,
          });
          map!.addLayer(
            {
              id: '3d-buildings',
              source: 'openfreemap-buildings',
              'source-layer': 'building',
              type: 'fill-extrusion',
              minzoom: 14,
              filter: ['!=', ['get', 'hide_3d'], true],
              paint: {
                'fill-extrusion-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'render_height'],
                  0, '#5b21b6',
                  50, '#7c3aed',
                  150, '#a78bfa',
                ],
                'fill-extrusion-height': [
                  'interpolate', ['linear'], ['zoom'],
                  14, 0,
                  16, ['get', 'render_height'],
                ],
                'fill-extrusion-base': [
                  'interpolate', ['linear'], ['zoom'],
                  14, 0,
                  16, ['coalesce', ['get', 'render_min_height'], 0],
                ],
                'fill-extrusion-opacity': 0.85,
              },
            } as any,
            labelLayerId
          );

          applyTileTheme(map!, isDarkRef.current);
          setStatus('ready');

          setTimeout(() => {
            if (map) map.resize();
          }, 150);

          let userInteracted = false;
          const spinStep = () => {
            if (userInteracted) return;
            const c = map!.getCenter();
            map!.easeTo({ center: [c.lng + 0.6, c.lat], duration: 60, easing: (t: number) => t });
          };
          const spinTimer = window.setInterval(spinStep, 60);

          const stopSpin = () => {
            userInteracted = true;
            window.clearInterval(spinTimer);
          };
          
          map!.once('dragstart', stopSpin);
          map!.once('wheel', stopSpin);
          map!.once('touchstart', stopSpin);

          window.setTimeout(() => {
            stopSpin();
            map!.flyTo({
              center: [PRIMARY.lng, PRIMARY.lat],
              zoom: 16.8,
              pitch: 58,
              bearing: -18,
              duration: 4200,
              curve: 1.6,
              essential: true,
            });

            map!.once('moveend', () => {
              if (map!.getPitch() < 45) {
                map!.easeTo({ pitch: 58, bearing: -18, duration: 600 });
              }
            });
          }, 2600);

          OFFICES.forEach((office) => {
            const el = buildMarkerElement(office.primary);
            el.addEventListener('click', () => {
              setActiveOffice(office);
              map!.flyTo({
                center: [office.lng, office.lat],
                zoom: 16.8,
                pitch: 58,
                bearing: -18,
                duration: 1800,
                essential: true,
              });
            });
            const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
              .setLngLat([office.lng, office.lat])
              .addTo(map!);
            markersRef.current.push(marker);
          });
        });

        mapRef.current = map;
      } catch (err) {
        console.error('MaVionix 3D map failed to initialize', err);
        setStatus('error');
      }
    })();

    return () => {
      if (readyTimeout) window.clearTimeout(readyTimeout);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      mapInitialized.current = false;
    };
  }, [inView]);

  useEffect(() => {
    if (mapRef.current && status === 'ready') {
      applyTileTheme(mapRef.current, isDark);
    }
  }, [isDark, status]);

  const handleRecenter = useCallback((office: OfficeLocation) => {
    setActiveOffice(office);
    mapRef.current?.flyTo({
      center: [office.lng, office.lat],
      zoom: 16.8,
      pitch: 58,
      bearing: -18,
      duration: 1800,
      essential: true,
    });
  }, []);

  return (
    <div ref={sectionRef} className="w-full">
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
        <div>
          <h3 className="text-[10px] font-black text-[#582090] dark:text-[#d8b4fe] uppercase tracking-widest leading-none mb-2">
            Find Us On The Map
          </h3>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Our Locations, <span className="text-gradient-royal">Live</span> in 3D
          </h2>
        </div>
        <div className="flex gap-2">
          {OFFICES.map((office) => (
            <button
              key={office.id}
              type="button"
              onClick={() => handleRecenter(office)}
              className={`px-3.5 py-2 rounded-sm text-[10px] font-black uppercase tracking-wider border transition-all ${
                activeOffice.id === office.id
                  ? 'bg-[#6d28d9] text-white border-[#6d28d9] shadow-sm'
                  : 'bg-white dark:bg-[#0b0b13] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[#6d28d9]/60'
              }`}
            >
              {office.tag}
            </button>
          ))}
        </div>
      </div>

      <div className="relative rounded-sm overflow-hidden border border-slate-200/50 dark:border-slate-900 shadow-sm flex flex-col">
        <div className="absolute top-0 left-0 w-full h-[3.5px] bg-[#582090] z-30" />

        <div className="relative h-[380px] sm:h-[460px] lg:h-[560px] bg-[#0b0620] w-full">
  
          <div className="mv-cosmos-bg" aria-hidden="true" />

          {status !== 'ready' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-300 z-10">
              {status === 'error' ? (
                <>
                  <Globe2 size={30} className="text-purple-300/70" />
                  <p className="text-xs font-bold text-slate-300">Map preview unavailable right now.</p>
                  <a
                    href={buildDirectionsLink(PRIMARY)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-black uppercase tracking-wider text-purple-300 hover:text-purple-200 underline"
                  >
                    Open in external maps
                  </a>
                </>
              ) : (
                <>
                  <Loader2 size={26} className="animate-spin text-purple-300" />
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                    Initializing 3D globe&hellip;
                  </p>
                </>
              )}
            </div>
          )}

        
          <div
            ref={mapContainerRef}
            className="absolute inset-0"
            style={{ width: '100%', height: '100%', minHeight: '380px' }}
            aria-label="Interactive 3D map of MaVionix office locations"
            role="application"
          />

          {status === 'ready' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="pointer-events-none absolute bottom-3 right-3 z-20 hidden lg:flex items-center gap-1.5 text-[11px] font-bold text-white/80 bg-black/45 backdrop-blur-sm px-2.5 py-1.5 rounded-lg border border-white/10"
            >
              <MousePointerClick size={12} />
              Drag to rotate &bull; Ctrl/two fingers to zoom &bull; Shift+drag to tilt
            </motion.div>
          )}

          {status === 'ready' && (
            <motion.div
              key={activeOffice.id}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="absolute left-3 right-3 bottom-3 sm:left-4 sm:bottom-4 sm:right-auto sm:w-[320px] z-20"
            >
              <OfficeInfoCard office={activeOffice} />
            </motion.div>
          )}
        </div>

        <div className="bg-[#0b0b13] border-t border-white/5 px-4 py-2 text-[9px] text-slate-400 font-medium flex flex-wrap items-center justify-between gap-2 w-full">
          <span>OpenFreeMap &copy; OpenMapTiles &middot; Data from OpenStreetMap</span>
          <span className="text-slate-500">3D globe &bull; live buildings &bull; pan / zoom / rotate</span>
        </div>
      </div>
    </div>
  );
}

function OfficeInfoCard({ office }: { office: OfficeLocation }) {
  return (
    <div className="relative rounded-sm bg-white/95 dark:bg-[#0b0b13]/95 backdrop-blur-md border border-purple-200/40 dark:border-purple-900/40 shadow-[0_8px_30px_rgba(109,40,217,0.25)] overflow-hidden">
      <div className="h-[3px] w-full bg-[#582090]" />
      <div className="p-4 flex gap-3">
        <img
          src="/mavionix-logo.png"
          alt="MaVionix logo"
          className="w-10 h-10 rounded-sm object-contain bg-white shrink-0 border border-purple-100 dark:border-purple-900/50 shadow-sm"
        />
        <div className="min-w-0">
          <p className="text-[8.5px] font-black uppercase tracking-widest text-[#582090] dark:text-[#d8b4fe]">
            {office.tag}
          </p>
          <h4 className="text-sm font-black text-slate-900 dark:text-white leading-tight truncate">
            {office.name}
          </h4>
        </div>
      </div>

      <div className="px-4 pb-4 space-y-2 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
        <p className="leading-snug">
          {office.address} &ndash; {office.pincode}
        </p>
        <a
          href={`tel:${office.phoneHref}`}
          className="block font-bold text-slate-800 dark:text-slate-200 hover:text-[#6d28d9] dark:hover:text-purple-300 transition-colors"
        >
          {office.phone}
        </a>
        <a
          href={`mailto:${office.email}`}
          className="block font-bold text-slate-800 dark:text-slate-200 hover:text-[#6d28d9] dark:hover:text-purple-300 transition-colors truncate"
        >
          {office.email}
        </a>

        <a
          href={buildDirectionsLink(office)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 px-3 py-2 rounded-sm bg-[#6d28d9] text-white text-[10px] font-black uppercase tracking-wider hover:opacity-90 transition-opacity"
        >
          <Navigation2 size={12} />
          Get Directions
        </a>
      </div>
    </div>
  );
}

function buildDirectionsLink(office: OfficeLocation) {
  return `https://www.google.com/maps/dir/?api=1&destination=${office.lat},${office.lng}`;
}

function applyTileTheme(map: MaplibreMap, dark: boolean) {
 
  const canvas = map?.getCanvas?.();
  if (canvas) {
    canvas.style.filter = dark
      ? 'brightness(0.55) saturate(0.8) hue-rotate(-8deg)'
      : 'none';
  }
}

let markerIdCounter = 0;

function buildMarkerElement(primary?: boolean) {
  const id = `mv-pin-${markerIdCounter++}`;
  const w = primary ? 42 : 34;
  const h = primary ? 56 : 45;

  const wrapper = document.createElement('div');
  wrapper.className = 'mv-marker';
  wrapper.style.cssText = `
    position: relative;
    width: ${w}px;
    height: ${h}px;
    cursor: pointer;
  `;

 
  wrapper.innerHTML = `
    <span class="mv-marker-ground"></span>
    <span class="mv-marker-pulse"></span>
    <svg
      class="mv-marker-pin"
      width="${w}" height="${h}" viewBox="0 0 42 56"
      xmlns="http://www.w3.org/2000/svg"
      style="position:absolute; left:50%; bottom:0; transform:translateX(-50%); filter: drop-shadow(0 6px 10px rgba(0,0,0,0.45));"
    >
      <defs>
        <linearGradient id="${id}-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${primary ? '#9333ea' : '#7c3aed'}"/>
          <stop offset="55%" stop-color="${primary ? '#6d28d9' : '#5b21b6'}"/>
          <stop offset="100%" stop-color="#3b0764"/>
        </linearGradient>
        <linearGradient id="${id}-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="M21 0C9.4 0 0 9.3 0 20.7 0 36.1 21 56 21 56s21-19.9 21-35.3C42 9.3 32.6 0 21 0z" fill="url(#${id}-body)"/>
      <path d="M21 0C9.4 0 0 9.3 0 20.7c0 3.9 1.6 8.2 4 12.4C4.3 21.6 12.4 12 21 4.4c4.3-3.8 9-4.4 9-4.4H21z" fill="url(#${id}-sheen)"/>
      <circle cx="21" cy="20.5" r="14" fill="rgba(11,6,32,0.35)"/>
      <circle cx="21" cy="20.5" r="14" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.5"/>
      <g transform="translate(21 20.5)" stroke="#ffffff" stroke-width="1.6" fill="none" stroke-linecap="round">
        <rect x="-6" y="-6" width="12" height="12" rx="2"/>
        <rect x="-2.5" y="-2.5" width="5" height="5" rx="0.5" fill="#ffffff" stroke="none"/>
        <path d="M0 -6v-3M0 6v3M-6 0h-3M6 0h3M-4.2 -4.2l-2.1 -2.1M4.2 -4.2l2.1 -2.1M-4.2 4.2l-2.1 2.1M4.2 4.2l2.1 2.1"/>
      </g>
    </svg>
  `;

  injectMarkerStylesOnce();
  return wrapper;
}

let markerStylesInjected = false;
function injectMarkerStylesOnce() {
  if (markerStylesInjected) return;
  markerStylesInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    .mv-marker { transition: transform 0.15s ease; }
    .mv-marker:hover { transform: translateY(-2px); }
    .mv-marker-pin { transition: filter 0.15s ease; }
    .mv-marker-ground {
      position: absolute;
      left: 50%;
      bottom: -3px;
      width: 20px;
      height: 7px;
      transform: translateX(-50%);
      border-radius: 50%;
      background: rgba(16, 8, 32, 0.25);
      pointer-events: none;
    }
    .mv-marker-pulse {
      position: absolute;
      left: 50%;
      bottom: -4px;
      width: 10px;
      height: 10px;
      margin-left: -5px;
      border-radius: 9999px;
      background: rgba(124,58,237,0.5);
      animation: mv-pulse 2.2s ease-out infinite;
      pointer-events: none;
    }
    @keyframes mv-pulse {
      0% { transform: scale(0.6); opacity: 0.9; }
      70% { transform: scale(3.4); opacity: 0; }
      100% { transform: scale(3.4); opacity: 0; }
    }
    .maplibregl-ctrl-attrib, .maplibregl-ctrl-attrib.maplibregl-compact {
      background: rgba(11,6,32,0.55) !important;
      color: #cbd5e1 !important;
    }
    .maplibregl-ctrl-attrib a { color: #c4b5fd !important; }

    /* The actual cosmos picture, sitting BEHIND the map canvas (z-index 0,
       while the canvas is an unstyled absolute element that paints above it
       in normal DOM order). Because the canvas has no opaque sky fill and a
       transparent WebGL context, this image only becomes visible in the
       "empty" space around the globe - never over the streets/city. */
    .mv-cosmos-bg {
      position: absolute;
      inset: 0;
      z-index: 0;
      background-image: url('/cosmos-bg.svg');
      background-size: cover;
      background-position: center;
      animation: mv-cosmos-drift 60s ease-in-out infinite alternate;
    }

    @keyframes mv-cosmos-drift {
      0% { background-position: 48% 46%; }
      100% { background-position: 52% 54%; }
    }

    @media (prefers-reduced-motion: reduce) {
      .mv-cosmos-bg { animation: none; }
    }
  `;
  document.head.appendChild(style);
}