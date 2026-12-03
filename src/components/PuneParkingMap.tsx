import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { ParkingListing } from '../types';

interface PuneParkingMapProps {
  listings: ParkingListing[];
  selectedId?: string | null;
  currentUserId?: string;
  onSelectListing: (listing: ParkingListing) => void;
  heightClass?: string;
}

export function PuneParkingMap({
  listings,
  selectedId,
  currentUserId,
  onSelectListing,
  heightClass = 'h-[420px] lg:h-[560px]',
}: PuneParkingMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [18.5246, 73.8478], // Central Pune (Kasba Peth / Shivajinagar / FC Road)
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    listings.forEach((listing) => {
      const isSelected = listing.id === selectedId;
      const isOwn = Boolean(currentUserId && listing.ownerId === currentUserId);

      const bgClass = isSelected
        ? '#0D9488'
        : isOwn
          ? '#D97706'
          : listing.availability.isOpen
            ? '#0B1F3A'
            : '#64748B';

      const icon = L.divIcon({
        className: 'custom-park-marker',
        html: `<div style="
          background:${bgClass};
          color:#FFFFFF;
          padding:5px 10px;
          border-radius:9999px;
          font-weight:700;
          font-size:12px;
          border:2px solid #FFFFFF;
          box-shadow:0 4px 12px rgba(11,31,58,0.35);
          white-space:nowrap;
          transform:translate(-50%,-50%);
          cursor:pointer;
        ">₹${listing.pricing.fixedHourlyRate}/hr${isOwn ? ' • Yours' : ''}</div>`,
        iconSize: [0, 0],
      });

      const marker = L.marker([listing.lat, listing.lng], { icon });
      marker.bindTooltip(
        `<div style="font-family:Inter,sans-serif;padding:2px 4px;">
          <strong>${listing.title}</strong><br/>
          <span>${listing.locality} • ${listing.dimensions.lengthCm}×${listing.dimensions.widthCm} cm</span>
        </div>`,
        { direction: 'top', offset: [0, -14] }
      );
      marker.on('click', () => {
        onSelectListing(listing);
      });
      marker.addTo(layer);
    });
  }, [listings, selectedId, currentUserId, onSelectListing]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const target = listings.find((l) => l.id === selectedId);
    if (target) {
      map.flyTo([target.lat, target.lng], 14, { duration: 0.6 });
    }
  }, [selectedId, listings]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
      <div ref={containerRef} className={`w-full ${heightClass}`} />
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2">
        <span className="rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-navy-900 shadow backdrop-blur">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-navy-900" />
          Available Space
        </span>
        <span className="rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-teal-700 shadow backdrop-blur">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-teal-600" />
          Selected
        </span>
        <span className="rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-amber-700 shadow backdrop-blur">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-amber-600" />
          Your Own Listing
        </span>
      </div>
    </div>
  );
}
