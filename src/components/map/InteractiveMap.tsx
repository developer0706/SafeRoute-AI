import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import { BENGALURU_MAX_BOUNDS, KUMARASWAMY_ZONE_BOUNDS } from '../../mock/seedData';
import type {
  AccessibilityFeatureMarker,
  ExplorePOI,
  HazardReport,
  LatLng,
  MapLayerVisibility,
  OsmRoadwaySegment,
  PlacePoint,
  RouteCandidate,
} from '../../types';

export interface InteractiveMapProps {
  center: LatLng;
  zoom?: number;
  flyTo?: { coords: LatLng; zoom?: number; nonce: number } | null;
  userLocation?: LatLng;
  startPoint?: LatLng | null;
  destinationPoint?: LatLng | null;
  routes?: Array<{
    candidate: RouteCandidate;
    isRecommended?: boolean;
    isSelected?: boolean;
  }>;
  reports?: HazardReport[];
  featureMarkers?: AccessibilityFeatureMarker[];
  osmSegments?: OsmRoadwaySegment[];
  osmStreetLabels?: Array<{ id: string; name: string; coordinates: LatLng }>;
  osmBusStops?: Array<{ id: string; name: string; coordinates: LatLng }>;
  osmLandmarks?: PlacePoint[];
  showZoneOutline?: boolean;
  layerVisibility?: MapLayerVisibility;
  explorePois?: ExplorePOI[];
  onSelectPoi?: (poi: ExplorePOI) => void;
  onSelectReport?: (report: HazardReport) => void;
  onUserPan?: () => void;
  onViewportChange?: (center: LatLng, zoom: number) => void;
  pickMode?: boolean;
  onMapPick?: (coords: LatLng) => void;
  className?: string;
  compact?: boolean;
  controlsPosition?: 'bottom-right' | 'top-right';
  testId?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createPinIcon(bgColor: string, glyph: string, ringColor = '#FFFFFF', size = 28): L.DivIcon {
  return L.divIcon({
    className: 'saferoute-pin-wrapper',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bgColor};border:2.5px solid ${ringColor};box-shadow:0 3px 10px rgba(0,0,0,0.22);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:${Math.round(size * 0.44)}px;font-family:system-ui,sans-serif;">${glyph}</div>`,
  });
}

function createLabelIcon(text: string, variant: 'street' | 'landmark' | 'bus'): L.DivIcon {
  const bg =
    variant === 'bus' ? '#0D9488' : variant === 'landmark' ? '#0F3D2E' : 'rgba(255,255,255,0.92)';
  const fg = variant === 'street' ? '#0F3D2E' : '#FFFFFF';
  const border = variant === 'street' ? '1px solid #CBD5E1' : '1.5px solid #FFFFFF';
  return L.divIcon({
    className: 'saferoute-pin-wrapper',
    iconSize: [140, 22],
    iconAnchor: [70, 11],
    html: `<div style="display:inline-flex;align-items:center;justify-content:center;padding:2px 8px;border-radius:9999px;background:${bg};color:${fg};border:${border};box-shadow:0 2px 6px rgba(15,61,46,0.16);font-size:10px;font-weight:600;white-space:nowrap;max-width:140px;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(text)}</div>`,
  });
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  center,
  zoom = 16,
  flyTo,
  userLocation,
  startPoint,
  destinationPoint,
  routes = [],
  reports = [],
  featureMarkers = [],
  osmSegments = [],
  osmStreetLabels = [],
  osmBusStops = [],
  osmLandmarks = [],
  showZoneOutline = false,
  layerVisibility,
  explorePois = [],
  onSelectPoi,
  onSelectReport,
  onUserPan,
  onViewportChange,
  pickMode = false,
  onMapPick,
  className = 'h-72 w-full',
  compact = false,
  controlsPosition = 'bottom-right',
  testId = 'interactive-map',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const labelLayerRef = useRef<L.LayerGroup | null>(null);

  const [currentZoom, setCurrentZoom] = useState(zoom);

  const onMapPickRef = useRef(onMapPick);
  const onSelectPoiRef = useRef(onSelectPoi);
  const onSelectReportRef = useRef(onSelectReport);
  const onUserPanRef = useRef(onUserPan);
  const onViewportChangeRef = useRef(onViewportChange);

  onMapPickRef.current = onMapPick;
  onSelectPoiRef.current = onSelectPoi;
  onSelectReportRef.current = onSelectReport;
  onUserPanRef.current = onUserPan;
  onViewportChangeRef.current = onViewportChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const bengaluruBounds = L.latLngBounds(
      [BENGALURU_MAX_BOUNDS.south, BENGALURU_MAX_BOUNDS.west],
      [BENGALURU_MAX_BOUNDS.north, BENGALURU_MAX_BOUNDS.east],
    );

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom,
      minZoom: 11,
      maxZoom: 19,
      maxBounds: bengaluruBounds,
      maxBoundsViscosity: 0.75,
      zoomControl: false,
      attributionControl: !compact,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    const labelGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayLayerRef.current = overlayGroup;
    labelLayerRef.current = labelGroup;

    map.on('dragstart', () => {
      onUserPanRef.current?.();
    });

    map.on('moveend zoomend', () => {
      const z = map.getZoom();
      const c = map.getCenter();
      setCurrentZoom(z);
      onViewportChangeRef.current?.({ lat: c.lat, lng: c.lng }, z);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      overlayLayerRef.current = null;
      labelLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (pickMode && onMapPickRef.current) {
        onMapPickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    };
    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickMode]);

  // Fly to requested target when flyTo nonce changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyTo) return;
    map.setView([flyTo.coords.lat, flyTo.coords.lng], flyTo.zoom ?? 16, { animate: true });
  }, [flyTo?.nonce]);

  // Fit bounds when routes change, or center when center prop changes cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routes.length > 0) {
      const allPts: L.LatLngExpression[] = [];
      for (const r of routes) {
        for (const p of r.candidate.geometry) {
          allPts.push([p.lat, p.lng]);
        }
      }
      if (startPoint) allPts.push([startPoint.lat, startPoint.lng]);
      if (destinationPoint) allPts.push([destinationPoint.lat, destinationPoint.lng]);
      if (allPts.length >= 2) {
        map.fitBounds(L.latLngBounds(allPts), { padding: [32, 32], maxZoom: 16 });
        return;
      }
    }

    if (!flyTo) {
      map.setView([center.lat, center.lng], zoom, { animate: false });
    }
  }, [center.lat, center.lng, zoom, routes.length, startPoint?.lat, destinationPoint?.lat]);

  // Render primary overlays
  useEffect(() => {
    const group = overlayLayerRef.current;
    if (!group) return;
    group.clearLayers();

    // 0. Kumaraswamy Layout Detailed Coverage Area outline
    if (showZoneOutline) {
      L.rectangle(
        [
          [KUMARASWAMY_ZONE_BOUNDS.south, KUMARASWAMY_ZONE_BOUNDS.west],
          [KUMARASWAMY_ZONE_BOUNDS.north, KUMARASWAMY_ZONE_BOUNDS.east],
        ],
        {
          color: '#157A54',
          weight: 2,
          dashArray: '6 6',
          fillColor: '#10B981',
          fillOpacity: 0.04,
          interactive: false,
        },
      ).addTo(group);
    }

    // 0b. Detailed OSM footways/sidewalks/steps inside Kumaraswamy Layout
    if (layerVisibility?.accessiblePaths ?? true) {
      for (const seg of osmSegments) {
        if (seg.coordinates.length < 2) continue;
        const pts: L.LatLngExpression[] = seg.coordinates.map((c) => [c.lat, c.lng]);
        const isSteps = seg.kind === 'steps';
        const isFoot = seg.kind === 'footway' || seg.kind === 'sidewalk' || seg.kind === 'pedestrian';
        if (!isFoot && !isSteps) continue;

        L.polyline(pts, {
          color: isSteps ? '#DC2626' : '#0D9488',
          weight: isSteps ? 3 : 2.5,
          opacity: 0.72,
          dashArray: isSteps ? '3 4' : undefined,
        })
          .bindPopup(
            `<div style="min-width:160px;">
              <div style="font-weight:700;font-size:12px;color:#0F3D2E;">${escapeHtml(seg.name)}</div>
              <div style="font-size:11px;color:#4B635B;margin-top:2px;">Type: ${escapeHtml(seg.kind)} · Surface: ${escapeHtml(seg.surface)}</div>
              <div style="font-size:11px;color:#4B635B;">Slope: ${escapeHtml(seg.incline)} · Kerb: ${escapeHtml(seg.kerb)}</div>
            </div>`,
          )
          .addTo(group);
      }
    }

    // 1. Routes
    const orderedRoutes = [...routes].sort(
      (a, b) => Number(Boolean(a.isRecommended)) - Number(Boolean(b.isRecommended)),
    );

    for (const item of orderedRoutes) {
      const pts: L.LatLngExpression[] = item.candidate.geometry.map((g) => [g.lat, g.lng]);
      if (pts.length < 2) continue;

      const isGood = item.isRecommended || item.candidate.label === 'Safer & More Accessible';
      const color = isGood ? '#157A54' : '#D97706';

      L.polyline(pts, {
        color: '#FFFFFF',
        weight: item.isSelected ? 9 : 7,
        opacity: 0.9,
      }).addTo(group);

      L.polyline(pts, {
        color,
        weight: item.isSelected ? 5.5 : 4.5,
        opacity: item.isRecommended ? 0.95 : 0.78,
        dashArray: isGood ? undefined : '7 7',
      }).addTo(group);
    }

    // 2. Blue current location dot
    if (userLocation) {
      L.circle([userLocation.lat, userLocation.lng], {
        radius: 36,
        color: '#2563EB',
        weight: 1,
        fillColor: '#3B82F6',
        fillOpacity: 0.16,
      }).addTo(group);

      L.marker([userLocation.lat, userLocation.lng], {
        icon: L.divIcon({
          className: 'saferoute-pin-wrapper',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          html: '<div style="width:18px;height:18px;border-radius:9999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(37,99,235,0.45);"></div>',
        }),
      })
        .bindPopup('<strong>Your location</strong>')
        .addTo(group);
    }

    // 3. Start & Destination pins
    if (startPoint) {
      L.marker([startPoint.lat, startPoint.lng], {
        icon: createPinIcon('#0F3D2E', 'A', '#FFFFFF', 26),
      })
        .bindPopup('<strong>Start</strong>')
        .addTo(group);
    }
    if (destinationPoint) {
      L.marker([destinationPoint.lat, destinationPoint.lng], {
        icon: createPinIcon('#E11D48', 'B', '#FFFFFF', 28),
      })
        .bindPopup('<strong>Destination</strong>')
        .addTo(group);
    }

    // 4. Community Hazard Reports
    const showVerified = layerVisibility?.verifiedHazards ?? true;
    const showUnverified = layerVisibility?.unverifiedReports ?? true;
    const showResolved = layerVisibility?.resolvedReports ?? false;

    for (const rep of reports) {
      const isResolved = rep.status === 'Resolved';
      const isVerified = rep.status === 'Community Verified' || rep.status === 'Under Review';

      if (isResolved && !showResolved) continue;
      if (!isResolved && isVerified && !showVerified) continue;
      if (!isResolved && !isVerified && !showUnverified) continue;

      const color = isResolved
        ? '#10B981'
        : isVerified
          ? rep.severity === 'critical'
            ? '#DC2626'
            : '#EA580C'
          : '#CA8A04';
      const glyph = isResolved ? '✓' : isVerified ? '!' : '?';

      const marker = L.marker([rep.coordinates.lat, rep.coordinates.lng], {
        icon: createPinIcon(color, glyph, '#FFFFFF', 26),
      });

      marker.bindPopup(
        `<div style="min-width:170px;">
          <div style="font-weight:700;font-size:13px;color:#0F3D2E;">${escapeHtml(rep.category)}</div>
          <div style="font-size:11px;color:#4B635B;margin-top:2px;">${escapeHtml(rep.locationPhrase)}</div>
          <div style="font-size:11px;margin-top:4px;">Status: <strong>${escapeHtml(rep.status)}</strong>${rep.isDemo ? ' · Demo data' : ''}</div>
        </div>`,
      );
      marker.on('click', () => {
        if (onSelectReportRef.current) onSelectReportRef.current(rep);
      });
      marker.addTo(group);
    }

    // 5. Accessibility infrastructure markers
    for (const feat of featureMarkers) {
      if (feat.type === 'ramp' && !(layerVisibility?.ramps ?? true)) continue;
      if (feat.type === 'crossing' && !(layerVisibility?.crossings ?? true)) continue;
      if (feat.type === 'construction' && !(layerVisibility?.construction ?? true)) continue;
      if (feat.type === 'accessible_path' && !(layerVisibility?.accessiblePaths ?? true)) continue;
      if (feat.type === 'bus_stop' && !(layerVisibility?.busStops ?? true)) continue;
      if (feat.type === 'street_lamp' && !(layerVisibility?.streetLamps ?? false)) continue;

      const palette: Record<AccessibilityFeatureMarker['type'], [string, string]> = {
        ramp: ['#0D9488', 'R'],
        crossing: ['#157A54', 'C'],
        accessible_path: ['#059669', 'P'],
        construction: ['#D97706', 'W'],
        steps: ['#DC2626', 'S'],
        bus_stop: ['#0284C7', 'B'],
        street_lamp: ['#EAB308', 'L'],
      };
      const [bg, glyph] = palette[feat.type];
      L.marker([feat.coordinates.lat, feat.coordinates.lng], {
        icon: createPinIcon(bg, glyph, '#ECFDF5', feat.type === 'street_lamp' ? 18 : 24),
      })
        .bindPopup(
          `<div style="min-width:165px;">
            <div style="font-weight:700;font-size:12px;color:#0F3D2E;">${escapeHtml(feat.label)}</div>
            <div style="font-size:11px;color:#4B635B;margin-top:2px;">${escapeHtml(feat.details)}</div>
            <div style="font-size:10px;color:#157A54;margin-top:4px;">Source: ${feat.source === 'osm' ? 'OpenStreetMap' : 'Demo data'}</div>
          </div>`,
        )
        .addTo(group);
    }

    // 6. Explore POIs
    for (const poi of explorePois) {
      const marker = L.marker([poi.coordinates.lat, poi.coordinates.lng], {
        icon: createPinIcon('#0F3D2E', '★', '#FDE047', 28),
      });
      marker.bindPopup(
        `<div style="min-width:160px;">
          <div style="font-weight:700;font-size:13px;">${escapeHtml(poi.name)}</div>
          <div style="font-size:11px;color:#4B635B;">${escapeHtml(poi.accessibilityNote)}</div>
        </div>`,
      );
      marker.on('click', () => {
        if (onSelectPoiRef.current) onSelectPoiRef.current(poi);
      });
      marker.addTo(group);
    }
  }, [
    routes,
    userLocation,
    startPoint,
    destinationPoint,
    reports,
    featureMarkers,
    osmSegments,
    showZoneOutline,
    layerVisibility,
    explorePois,
  ]);

  // Render street labels, landmark labels, and bus stops at zoom >= 16
  useEffect(() => {
    const labelGroup = labelLayerRef.current;
    if (!labelGroup) return;
    labelGroup.clearLayers();

    if (currentZoom < 16 || compact) return;

    if (layerVisibility?.busStops ?? true) {
      for (const stop of osmBusStops.slice(0, 8)) {
        L.marker([stop.coordinates.lat, stop.coordinates.lng], {
          icon: createLabelIcon(`Bus: ${stop.name}`, 'bus'),
          interactive: false,
        }).addTo(labelGroup);
      }
    }

    for (const lm of osmLandmarks.slice(0, 6)) {
      L.marker([lm.lat, lm.lng], {
        icon: createLabelIcon(lm.name, 'landmark'),
        interactive: false,
      }).addTo(labelGroup);
    }

    for (const st of osmStreetLabels.slice(0, 6)) {
      L.marker([st.coordinates.lat, st.coordinates.lng], {
        icon: createLabelIcon(st.name, 'street'),
        interactive: false,
      }).addTo(labelGroup);
    }
  }, [currentZoom, compact, osmBusStops, osmLandmarks, osmStreetLabels, layerVisibility?.busStops]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleLocate = () => {
    const target = userLocation ?? center;
    mapRef.current?.setView([target.lat, target.lng], 16, { animate: true });
  };

  const controlsPosClass =
    controlsPosition === 'top-right' ? 'right-3 top-20' : 'right-3 bottom-3';

  return (
    <div
      data-testid={testId}
      className={`relative overflow-hidden bg-[#ECFDF5] saferoute-map ${className}`}
    >
      <div
        ref={containerRef}
        className={`w-full h-full ${pickMode ? 'cursor-crosshair' : ''}`}
        aria-label="Interactive Bengaluru SafeRoute walking map"
      />

      {pickMode && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-[400] bg-[#0F3D2E] text-white text-xs font-medium px-3 py-1.5 rounded-full shadow-md whitespace-nowrap">
          Tap anywhere on the map to pin location
        </div>
      )}

      {!compact && (
        <div className={`absolute ${controlsPosClass} z-[400] flex flex-col gap-1.5`}>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in map"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/95 text-[#0F3D2E] border border-[#E2DDD5] shadow-sm hover:bg-[#ECFDF5] transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out map"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/95 text-[#0F3D2E] border border-[#E2DDD5] shadow-sm hover:bg-[#ECFDF5] transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleLocate}
            aria-label="Locate me on map"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/95 text-[#2563EB] border border-[#E2DDD5] shadow-sm hover:bg-[#ECFDF5] transition-colors"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
