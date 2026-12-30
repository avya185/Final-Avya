import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'motion/react';
import { Navigation2, Loader2, Globe2, MousePointerClick } from 'lucide-react';
import type * as LeafletTypes from 'leaflet';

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
    address: 'Rohini, Delhi',
    pincode: '110085',
    phone: '+91 70651-32579',
    phoneHref: '+917065132579',
    email: 'contactmavionix@gmail.com',
    // Precise HQ coordinates: 28°44'17.43"N 77°06'56.61"E
    lng: 77.115725,
    lat: 28.738175,
    primary: true,
  },
  {
    id: 'modinagar-office',
    name: 'MaVionix Office',
    tag: 'Office',
    address: 'Modinagar, Ghaziabad',
    pincode: '201204',
    phone: '+91 70651-32579',
    phoneHref: '+917065132579',
    email: 'contactmavionix@gmail.com',
    lng: 77.5738,
    lat: 28.8386,
  },
];

const PRIMARY = OFFICES.find((o) => o.primary) ?? OFFICES[0];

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

// Fires `onVisible` once when the target element first enters the viewport.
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

export default function MaVionixMap() {
  const isDark = useIsDarkMode();
  const { ref: sectionRef, inView } = useInView<HTMLDivElement>('250px');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletTypes.Map | null>(null);
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [activeOffice, setActiveOffice] = useState<OfficeLocation>(PRIMARY);

  // Lazy-load Leaflet (JS + CSS) once the section is near the viewport, then
  // initialize the map, tile layer, and office markers.
  useEffect(() => {
    if (!inView) return;

    let isMounted = true;

    const initializeMap = async () => {
      try {
        setStatus('loading');

        const [leafletModule] = await Promise.all([
          import('leaflet'),
          import('leaflet/dist/leaflet.css'),
        ]);
        const L = leafletModule.default ?? leafletModule;

        if (!isMounted || !mapContainerRef.current) return;

        const container = mapContainerRef.current as HTMLDivElement & { _leaflet_id?: number | null };
        if (container._leaflet_id) {
          container._leaflet_id = null;
          container.innerHTML = '';
        }

        const map = L.map(container, {
          zoomControl: false,
          attributionControl: false,
        }).setView([PRIMARY.lat, PRIMARY.lng - 0.2], 8);

        L.control.zoom({ position: 'bottomleft' }).addTo(map);
        L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);

        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        injectMarkerStylesOnce();

        OFFICES.forEach((office) => {
          const size = office.primary ? 34 : 26;
          const icon = L.divIcon({
            className: 'leaflet-clear-bg',
            html: `
              <div class="mv-marker" style="width: ${size}px; height: ${size}px;">
                <span class="mv-marker-glow"></span>
                <span class="mv-marker-pulse"></span>
                <span class="mv-marker-dot"></span>
              </div>
            `,
            iconSize: [size, size],
            iconAnchor: [size / 2, size],
          });

          const marker = L.marker([office.lat, office.lng], { icon }).addTo(map);
          marker.on('click', () => {
            setActiveOffice(office);
            map.flyTo([office.lat, office.lng], 15, { duration: 1.5 });
          });
        });

        mapRef.current = map;
        setStatus('ready');

        // Let layout settle, apply theme, then swoop into the HQ location.
        window.setTimeout(() => {
          if (!isMounted) return;
          map.invalidateSize();
          applyTileTheme(mapContainerRef.current, isDarkRef.current);
          map.flyTo([PRIMARY.lat, PRIMARY.lng], 14.5, { duration: 2.5 });
        }, 400);
      } catch (error) {
        console.error('Leaflet initialization failed:', error);
        if (isMounted) setStatus('error');
      }
    };

    initializeMap();

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [inView]);

  // Re-theme tiles live whenever dark mode toggles, without reloading the map.
  useEffect(() => {
    if (status === 'ready' && mapContainerRef.current) {
      applyTileTheme(mapContainerRef.current, isDark);
    }
  }, [isDark, status]);

  const handleRecenter = useCallback((office: OfficeLocation) => {
    setActiveOffice(office);
    mapRef.current?.flyTo([office.lat, office.lng], 15, { duration: 1.5 });
  }, []);

  return (
    <div ref={sectionRef} className="w-full">
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
        <div>
          <h3 className="text-[10px] font-black text-[#582090] dark:text-[#d8b4fe] uppercase tracking-widest leading-none mb-2">
            Find Us On The Map
          </h3>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Our Locations, <span className="text-gradient-royal">Live</span>
          </h2>
        </div>
        <div className="flex gap-2">
          {OFFICES.map((office) => (
            <button
              key={office.id}
              type="button"
              onClick={() => handleRecenter(office)}
              className={`px-3.5 py-2 rounded-sm text-[10px] font-black uppercase tracking-wider border transition-all ${activeOffice.id === office.id
                  ? 'bg-[#6d28d9] text-white border-[#6d28d9] shadow-sm'
                  : 'bg-white dark:bg-[#0b0b13] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[#6d28d9]/60'
                }`}
            >
              {office.tag}
            </button>
          ))}
        </div>
      </div>

      <div className="relative rounded-sm overflow-hidden border border-slate-200/50 dark:border-slate-900 shadow-sm">
        <div className="absolute top-0 left-0 w-full h-[3.5px] bg-[#582090] z-30" />

        <div className="relative h-[380px] sm:h-[460px] lg:h-[560px] bg-[#0b0620]">
          {status !== 'ready' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 text-slate-300">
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
                    Initializing map&hellip;
                  </p>
                </>
              )}
            </div>
          )}

          {/* Core map container */}
          <div
            ref={mapContainerRef}
            className="absolute inset-0 z-0 h-full w-full"
            aria-label="Interactive map of MaVionix office locations"
            role="application"
          />

          {status === 'ready' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="pointer-events-none absolute bottom-3 right-3 z-30 hidden sm:flex items-center gap-1.5 text-[10px] font-bold text-white/70 bg-black/30 backdrop-blur-sm px-2.5 py-1.5 rounded-sm border border-white/10"
            >
            </motion.div>
          )}

          {status === 'ready' && (
            <motion.div
              key={activeOffice.id}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="absolute left-3 right-3 bottom-3 sm:left-4 sm:bottom-4 sm:right-auto sm:w-[320px] z-30 pointer-events-auto"
            >
              <OfficeInfoCard office={activeOffice} />
            </motion.div>
          )}
        </div>

        <div className="bg-[#0b0b13] border-t border-white/5 px-4 py-2 text-[9px] text-slate-400 font-medium flex flex-wrap items-center justify-between gap-2">
          <span>Map data &copy; OpenStreetMap contributors &middot; Rendered with Leaflet</span>
          <span className="text-slate-500">Live pan &amp; zoom</span>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Premium popup / info card
// ---------------------------------------------------------------------------
function OfficeInfoCard({ office }: { office: OfficeLocation }) {
  return (
    // 'w-[calc(100vw-2rem)]' ensures it fits the screen width with a small margin
    <div className="relative rounded-sm bg-white/95 dark:bg-[#0b0b13]/95 backdrop-blur-md border border-purple-200/40 dark:border-purple-900/40 shadow-[0_8px_30px_rgba(109,40,217,0.25)] overflow-hidden w-[calc(100vw-2rem)] sm:w-[320px]">
      <div className="h-[2px] w-full bg-[#582090]" />
      
      <div className="p-2.5 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-sm bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center shrink-0">
          <span className="text-[10px] font-black text-[#582090] dark:text-[#d8b4fe]">
            {office.tag === 'HQ' ? 'HQ' : 'OFF'}
          </span>
        </div>
        
        <div className="min-w-0 flex-1">
          <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
            {office.name}
          </h4>
          <p className="text-[9px] text-slate-500 truncate">{office.address}</p>
        </div>

        <a
          href={buildDirectionsLink(office)}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-sm bg-[#6d28d9] text-white hover:opacity-90 shrink-0"
        >
          <Navigation2 size={12} />
        </a>
      </div>

      {/* Expanded contact info only on larger screens */}
      <div className="hidden sm:block px-4 pb-3 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
        <a href={`tel:${office.phoneHref}`} className="block font-bold hover:text-[#6d28d9]">{office.phone}</a>
        <a href={`mailto:${office.email}`} className="block font-bold hover:text-[#6d28d9] truncate">{office.email}</a>
      </div>
    </div>
  );
}
// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function buildDirectionsLink(office: OfficeLocation) {
  return `https://www.openstreetmap.org/directions?to=${office.lat}%2C${office.lng}`;
}

function applyTileTheme(container: HTMLElement | null, dark: boolean) {
  if (!container) return;
  const pane = container.querySelector('.leaflet-tile-pane') as HTMLElement | null;
  if (pane) {
    pane.style.filter = dark
      ? 'invert(1) hue-rotate(200deg) brightness(0.95) contrast(0.92) saturate(0.55)'
      : 'none';
    pane.style.transition = 'filter 0.3s ease';
  }
}

let markerStylesInjected = false;
function injectMarkerStylesOnce() {
  if (markerStylesInjected) return;
  markerStylesInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    .leaflet-clear-bg { background: transparent !important; border: none !important; }
    .mv-marker { position: relative; cursor: pointer; }
    .mv-marker-glow { position: absolute; inset: -14px; border-radius: 9999px; background: rgba(88,32,144,0.2); pointer-events: none; }
    .mv-marker-pulse { position: absolute; inset: 0; border-radius: 9999px; background: rgba(88,32,144,0.4); animation: mv-pulse 2.2s ease-out infinite; pointer-events: none; }
    .mv-marker-dot { position: absolute; inset: 0; border-radius: 9999px; background: #582090; border: 2px solid #ffffff; box-shadow: 0 0 0 2px rgba(88,32,144,0.35), 0 2px 8px rgba(16,8,32,0.35); }
    @keyframes mv-pulse { 0% { transform: scale(0.6); opacity: 0.9; } 70% { transform: scale(2.4); opacity: 0; } 100% { transform: scale(2.4); opacity: 0; } }
    .maplibregl-ctrl-attrib, .leaflet-control-attribution {
      background: rgba(11,6,32,0.55) !important;
      color: #cbd5e1 !important;
    }
    .leaflet-control-attribution a { color: #c4b5fd !important; }
    .leaflet-control-zoom a {
      background: rgba(11,6,32,0.75) !important;
      color: #e9d5ff !important;
      border-color: rgba(139,92,246,0.35) !important;
    }
    .leaflet-control-zoom a:hover { background: rgba(109,40,217,0.85) !important; color: #fff !important; }
  `;
  document.head.appendChild(style);
}
