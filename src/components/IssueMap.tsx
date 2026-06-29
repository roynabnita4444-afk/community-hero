'use client';

import { useEffect, useRef, useState } from 'react';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';
import { AlertTriangle } from 'lucide-react';
import type { Issue } from '@/types';

interface IssueMapProps {
  issues: Issue[];
  onLocationSelect?: (loc: { lat: number; lng: number; address: string }) => void;
  height?: string;
}

const CATEGORY_EMOJIS: Record<string, string> = {
  pothole: '🕳',
  water_leakage: '💧',
  streetlight: '💡',
  waste_management: '🗑',
  road_damage: '🚧',
  flooding: '🌊',
  other: '⚠️',
};

const SEVERITY_COLORS: Record<string, string> = {
  low: '#22c55e',
  medium: '#f59e0b',
  high: '#ef4444',
  critical: '#7c3aed',
};

export default function IssueMap({ issues, onLocationSelect, height = '500px' }: IssueMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || '';
    if (!apiKey) {
      setErrorMsg('Google Maps API Key (NEXT_PUBLIC_GOOGLE_MAPS_KEY) is missing');
      return;
    }

    setOptions({
      key: apiKey,
      v: 'weekly',
    });

    let mapInstance: google.maps.Map | null = null;
    let activeMarkers: any[] = [];
    let tempMarkerInstance: any = null;

    const initializeMap = async () => {
      try {
        const { Map, InfoWindow } = await importLibrary('maps');
        const { AdvancedMarkerElement } = await importLibrary('marker');
        const { Geocoder } = await importLibrary('geocoding');

        const defaultCenter = { lat: 22.5726, lng: 88.3639 }; // Kolkata
        
        mapInstance = new Map(mapRef.current!, {
          center: defaultCenter,
          zoom: 12,
          mapId: 'DEMO_MAP_ID', // Required for AdvancedMarkerElement
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });

        const infoWindow = new InfoWindow();

        // 1. Add markers for each issue
        issues.forEach((issue) => {
          if (issue.lat === undefined || issue.lng === undefined) return;

          const markerDiv = document.createElement('div');
          markerDiv.style.width = '36px';
          markerDiv.style.height = '36px';
          markerDiv.style.borderRadius = '50%';
          markerDiv.style.border = '3px solid white';
          markerDiv.style.boxShadow = '0 2px 6px rgba(0,0,0,0.3)';
          markerDiv.style.display = 'flex';
          markerDiv.style.alignItems = 'center';
          markerDiv.style.justifyContent = 'center';
          markerDiv.style.fontSize = '18px';
          markerDiv.style.backgroundColor = SEVERITY_COLORS[issue.severity] || '#6b7280';
          markerDiv.textContent = CATEGORY_EMOJIS[issue.category] || '⚠️';

          const marker = new AdvancedMarkerElement({
            map: mapInstance,
            position: { lat: issue.lat, lng: issue.lng },
            content: markerDiv,
            title: issue.title,
          });

          marker.addListener('click', () => {
            const categoryLabel = issue.category.replace('_', ' ');
            const contentString = `
              <div style="padding: 8px; max-width: 220px; font-family: inherit; line-height: 1.4;">
                <h3 style="margin: 0 0 6px 0; font-size: 14px; font-weight: 800; color: #111827;">${issue.title}</h3>
                <div style="margin-bottom: 8px; display: flex; gap: 4px; flex-wrap: wrap;">
                  <span style="display: inline-block; padding: 2px 6px; font-size: 9px; font-weight: 700; border-radius: 9999px; background-color: #eff6ff; color: #1a73e8; border: 1px solid #bfdbfe; text-transform: uppercase;">
                    ${categoryLabel}
                  </span>
                  <span style="display: inline-block; padding: 2px 6px; font-size: 9px; font-weight: 700; border-radius: 9999px; background-color: #fef2f2; color: #ef4444; border: 1px solid #fecaca; text-transform: uppercase;">
                    ${issue.severity}
                  </span>
                </div>
                <p style="margin: 0 0 8px 0; font-size: 12px; color: #4b5563;">
                  Upvotes: <strong>${issue.upvotes}</strong>
                </p>
                <a href="/issue/${issue.id}" style="font-size: 12px; font-weight: 700; color: #1a73e8; text-decoration: none; display: inline-block;">
                  View details →
                </a>
              </div>
            `;
            infoWindow.setContent(contentString);
            infoWindow.open({ anchor: marker, map: mapInstance });
          });

          activeMarkers.push(marker);
        });

        // 2. Click listener for location picking
        if (onLocationSelect) {
          mapInstance.addListener('click', async (e: google.maps.MapMouseEvent) => {
            if (!e.latLng) return;
            const clickedLat = e.latLng.lat();
            const clickedLng = e.latLng.lng();

            // Clear previous temp marker
            if (tempMarkerInstance) {
              tempMarkerInstance.map = null;
            }

            // Create new temp marker
            const tempPin = document.createElement('div');
            tempPin.style.width = '18px';
            tempPin.style.height = '18px';
            tempPin.style.borderRadius = '50%';
            tempPin.style.backgroundColor = '#1a73e8';
            tempPin.style.border = '2px solid white';
            tempPin.style.boxShadow = '0 0 4px rgba(0,0,0,0.5)';

            tempMarkerInstance = new AdvancedMarkerElement({
              map: mapInstance,
              position: { lat: clickedLat, lng: clickedLng },
              content: tempPin,
            });

            // Geocode clicked coordinates
            const geocoder = new Geocoder();
            geocoder.geocode({ location: { lat: clickedLat, lng: clickedLng } }, (results, status) => {
              let formattedAddress = 'Selected Coordinates';
              if (status === 'OK' && results && results[0]) {
                formattedAddress = results[0].formatted_address;
              }

              onLocationSelect({
                lat: clickedLat,
                lng: clickedLng,
                address: formattedAddress,
              });
            });
          });
        }

        setMapLoaded(true);
      } catch (err: any) {
        console.error('Google Maps initialization failed:', err);
        setErrorMsg('Failed to initialize Google Maps');
      }
    };

    initializeMap();

    return () => {
      // Cleanup markers
      activeMarkers.forEach((m) => {
        m.map = null;
      });
      if (tempMarkerInstance) {
        tempMarkerInstance.map = null;
      }
    };
  }, [issues, onLocationSelect]);

  const isClassHeight = height.startsWith('h-');
  const heightStyle = isClassHeight ? undefined : { height };
  const heightClass = isClassHeight ? height : '';

  if (errorMsg) {
    return (
      <div 
        style={heightStyle}
        className={`w-full bg-slate-100 flex flex-col items-center justify-center text-center p-6 border border-gray-200 rounded-3xl ${heightClass}`}
      >
        <AlertTriangle className="w-10 h-10 text-amber-500 mb-2" />
        <p className="text-gray-700 font-bold text-sm">Map Display Error</p>
        <p className="text-xs text-gray-500 max-w-xs mt-1">{errorMsg}</p>
      </div>
    );
  }

  return (
    <div className="relative rounded-none sm:rounded-3xl overflow-hidden border-y sm:border border-gray-150 sm:border-gray-100 shadow-sm">
      {!mapLoaded && (
        <div 
          style={heightStyle}
          className={`absolute inset-0 bg-slate-50 flex flex-col items-center justify-center gap-2 text-gray-400 z-10 ${heightClass}`}
        >
          <div className="w-8 h-8 rounded-full border-4 border-brand border-t-transparent animate-spin" />
          <span className="text-xs font-semibold text-gray-500">Loading map...</span>
        </div>
      )}
      <div ref={mapRef} style={{ ...heightStyle, width: '100%' }} className={heightClass} />
    </div>
  );
}
