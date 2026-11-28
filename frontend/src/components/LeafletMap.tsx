'use client';

import React, { useEffect, useRef } from 'react';
import { Pharmacy } from '../lib/types';

interface LeafletMapProps {
  pharmacies: Pharmacy[];
  userLat?: number;
  userLng?: number;
  onSelectPharmacy?: (pharmacy: Pharmacy) => void;
}

export function LeafletMap({
  pharmacies,
  userLat = 34.425,
  userLng = 8.7842,
  onSelectPharmacy,
}: LeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (typeof window === 'undefined' || !mapContainerRef.current) return;

      // Import dynamique de Leaflet côté client
      const L = (await import('leaflet')).default;

      if (!isMounted) return;

      if (!mapInstanceRef.current) {
        const map = L.map(mapContainerRef.current).setView([userLat, userLng], 12);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);

        mapInstanceRef.current = map;
      }

      const map = mapInstanceRef.current;
      map.setView([userLat, userLng], 12);

      // Effacer les anciens marqueurs
      map.eachLayer((layer: any) => {
        if (layer instanceof L.Marker) {
          map.removeLayer(layer);
        }
      });

      // Marqueur utilisateur
      if (userLat && userLng) {
        const userIcon = L.divIcon({
          className: 'user-pin',
          html: `<div style="background-color: #0284c7; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(2,132,199,0.5);"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        L.marker([userLat, userLng], { icon: userIcon })
          .addTo(map)
          .bindPopup('<strong>Votre position actuelle</strong>');
      }

      // Marqueurs pharmacies
      pharmacies.forEach((p) => {
        const isDuty = p.active_duty !== undefined;
        const pinColor = isDuty ? '#6366f1' : '#10b981';

        const pharmaIcon = L.divIcon({
          className: 'pharma-pin',
          html: `<div style="background-color: ${pinColor}; width: 28px; height: 28px; border-radius: 50%; border: 2px solid white; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 16px; box-shadow: 0 2px 6px rgba(0,0,0,0.3);">+</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker([p.latitude, p.longitude], { icon: pharmaIcon }).addTo(map);

        const popupContent = document.createElement('div');
        popupContent.innerHTML = `
          <div style="font-family: inherit; font-size: 12px; min-width: 180px;">
            <strong style="font-size: 14px; color: #0f172a;">${p.name}</strong>
            <p style="margin: 4px 0; color: #475569;">${p.address}, ${p.city}</p>
            <p style="margin: 4px 0; font-weight: bold; color: ${p.realtime_status.isOpen ? '#059669' : '#dc2626'};">
              ${p.realtime_status.statusText}
            </p>
            <a href="tel:${p.phone}" style="display: inline-block; margin-top: 6px; padding: 4px 8px; background: #f1f5f9; color: #0f172a; border-radius: 6px; text-decoration: none; font-weight: 600;">
              📞 ${p.phone}
            </a>
          </div>
        `;

        marker.bindPopup(popupContent);
        marker.on('click', () => {
          if (onSelectPharmacy) onSelectPharmacy(p);
        });
      });
    }

    initMap();

    return () => {
      isMounted = false;
    };
  }, [pharmacies, userLat, userLng, onSelectPharmacy]);

  return (
    <div className="relative w-full h-full min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm z-10">
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
}
