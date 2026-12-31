import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import axios from 'axios';
import { Plus, Minus, Crosshair, RotateCcw } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store';
import { SCHOOL_NET_GEOJSON_URL } from '../services';
import { School } from '../types';
import { cn, getSchoolNameByLanguage, getSchoolSecondaryNameByLanguage, getSchoolDistrictByLanguage, getSchoolFinancingByLanguage, localizeDistrictValue, localizeFinancingValue } from '../utils';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type SchoolFeature = GeoJSON.Feature<GeoJSON.Point, {
  schoolId: string;
  schoolName: string;
  englishName: string;
  level: string;
  color: string;
}>;

const SCHOOLS_SOURCE_ID = 'schools-source';
const CLUSTERS_LAYER_ID = 'clusters';
const CLUSTER_COUNT_LAYER_ID = 'cluster-count';
const SCHOOL_POINTS_LAYER_ID = 'school-points';
const SCHOOL_HIGHLIGHT_LAYER_ID = 'school-highlight-halo';
const HK_BOUNDS: maplibregl.LngLatBoundsLike = [
  [113.75, 22.15],
  [114.55, 22.62],
];

function getSelectionOffset(): [number, number] {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return [0, -220];
  }
  return [0, -60];
}

const Map: React.FC = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const geojsonData = useRef<any>(null);
  const schoolsById = useRef<Record<string, School>>({});
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [geoToast, setGeoToast] = useState<string | null>(null);
  const mapReady = useRef(false);
  const currentPopup = useRef<maplibregl.Popup | null>(null);
  const hoverPopup = useRef<maplibregl.Popup | null>(null);
  const lastHoveredPopupId = useRef<string | null>(null);
  const selectedSchoolRef = useRef<School | null>(null);
  const lastZoomBucketRef = useRef<number | null>(null);
  const languageRef = useRef<'en' | 'zh'>('en');

  const {
    filteredSchools,
    setSelectedSchool,
    selectedSchool,
    hoveredSchoolId,
    setActiveSchoolNet,
    activeSchoolNet,
    setMapZoom,
    setMapBounds,
    setUserLocation,
    listPanelOpen,
    language,
  } = useStore(
    useShallow((s) => ({
      filteredSchools: s.filteredSchools,
      setSelectedSchool: s.setSelectedSchool,
      selectedSchool: s.selectedSchool,
      hoveredSchoolId: s.hoveredSchoolId,
      setActiveSchoolNet: s.setActiveSchoolNet,
      activeSchoolNet: s.activeSchoolNet,
      setMapZoom: s.setMapZoom,
      setMapBounds: s.setMapBounds,
      setUserLocation: s.setUserLocation,
      listPanelOpen: s.listPanelOpen,
      language: s.language,
    }))
  );

  useEffect(() => {
    selectedSchoolRef.current = selectedSchool;
  }, [selectedSchool]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const schoolFeatures = useMemo<GeoJSON.FeatureCollection<GeoJSON.Point>>(() => {
    schoolsById.current = {};

    const features: SchoolFeature[] = [];
    for (const school of filteredSchools) {
      const id = getSchoolId(school);
      if (!id) continue;

      const lng = parseFloat(school.Longitude || school.longitude || '');
      const lat = parseFloat(school.Latitude || school.latitude || '');
      if (isNaN(lng) || isNaN(lat)) continue;

      schoolsById.current[id] = school;
      features.push({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [lng, lat],
        },
        properties: {
          schoolId: id,
          schoolName: school['School Name'] || '',
          englishName: school['English Name'] || '',
          level: (school['School Level'] || '').toUpperCase(),
          color: getMarkerColor(school['School Level']),
        },
      });
    }

    return {
      type: 'FeatureCollection',
      features,
    };
  }, [filteredSchools]);

  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    try {
      let styleUrl = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
      let retryCount = 0;
      const maxRetries = 2;

      const createMap = (url: string) => {
        const m = new maplibregl.Map({
          container: mapContainer.current!,
          style: url,
          center: [114.1694, 22.3191],
          zoom: 11,
          minZoom: 10,
          maxZoom: 18,
          maxBounds: HK_BOUNDS,
          trackResize: true,
          pitch: 0,
          bearing: 0,
          renderWorldCopies: false,
          dragRotate: false,
          touchPitch: false,
        });
        return m;
      };

      const m = createMap(styleUrl);
      map.current = m;

      m.on('error', (err) => {
        const errorMsg = err?.message || String(err);
        // If it's a style load error and we haven't exceeded retries, try again
        if (
          (errorMsg.includes('projection') || errorMsg.includes('Failed to fetch') || errorMsg.includes('style')) &&
          retryCount < maxRetries
        ) {
          retryCount++;
          console.warn(`Map style load failed (attempt ${retryCount}/${maxRetries}), attempting retry...`);
          setTimeout(() => {
            if (map.current) {
              try {
                // Try to reload the style
                map.current.setStyle(styleUrl);
              } catch (e) {
                console.error('Retry failed:', e);
              }
            }
          }, 1000);
        } else {
          console.error('Map error (non-recoverable):', err);
        }
      });

      m.on('zoomend', () => {
        if (!map.current) return;
        const zoomBucket = Math.floor(map.current.getZoom());
        if (lastZoomBucketRef.current !== zoomBucket) {
          lastZoomBucketRef.current = zoomBucket;
          setMapZoom(zoomBucket);
        }
      });

      const emitBounds = () => {
        if (!map.current) return;
        const b = map.current.getBounds();
        if (b) {
          setMapBounds({
            north: b.getNorth(),
            south: b.getSouth(),
            east: b.getEast(),
            west: b.getWest(),
          });
        }
      };

      m.on('moveend', emitBounds);

      m.on('load', async () => {
        if (!map.current) return;

        try {
          const response = await axios.get(SCHOOL_NET_GEOJSON_URL, { timeout: 20000 });
          const data = response.data;

          if (data?.features) {
            data.features = data.features.map((f: any, i: number) => ({
              ...f,
              id: i,
            }));
          }
          geojsonData.current = data;

          if (!map.current) return;

          map.current.addSource('school-nets', {
            type: 'geojson',
            data,
            generateId: false,
          });

          map.current.addLayer({
            id: 'school-nets-fill',
            type: 'fill',
            source: 'school-nets',
            paint: {
              'fill-color': '#4fd1c5',
              'fill-opacity': [
                'case',
                ['boolean', ['feature-state', 'active'], false],
                0.18,
                0,
              ],
            },
          });

          map.current.addLayer({
            id: 'school-nets-outline',
            type: 'line',
            source: 'school-nets',
            paint: {
              'line-color': '#4fd1c5',
              'line-width': [
                'case',
                ['boolean', ['feature-state', 'active'], false],
                2.2,
                0.75,
              ],
              'line-opacity': [
                'case',
                ['boolean', ['feature-state', 'active'], false],
                0.95,
                0.3,
              ],
            },
          });

          map.current.addLayer({
            id: 'school-nets-labels',
            type: 'symbol',
            source: 'school-nets',
            minzoom: 11.5,
            layout: {
              'text-field': [
                'concat',
                'Net ',
                ['coalesce', ['get', 'NET_ID'], ['get', 'Net_ID'], ['get', 'NET_NO'], ''],
              ],
              'text-font': ['Open Sans Bold'],
              'text-size': 11,
              'text-allow-overlap': false,
            },
            paint: {
              'text-color': '#99f6e4',
              'text-halo-color': '#0c0f14',
              'text-halo-width': 1.5,
              'text-opacity': [
                'case',
                ['boolean', ['feature-state', 'active'], false],
                1,
                0.6,
              ],
            },
          });

          map.current.addSource(SCHOOLS_SOURCE_ID, {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: [],
            },
            cluster: true,
            clusterRadius: 50,
            clusterMaxZoom: 14,
          });

          map.current.addLayer({
            id: CLUSTERS_LAYER_ID,
            type: 'circle',
            source: SCHOOLS_SOURCE_ID,
            filter: ['has', 'point_count'],
            paint: {
              'circle-color': '#113a38',
              'circle-radius': [
                'step',
                ['get', 'point_count'],
                16,
                80,
                20,
                250,
                24,
              ],
              'circle-opacity': 0.88,
              'circle-stroke-color': '#4fd1c5',
              'circle-stroke-width': 2,
            },
          });

          map.current.addLayer({
            id: CLUSTER_COUNT_LAYER_ID,
            type: 'symbol',
            source: SCHOOLS_SOURCE_ID,
            filter: ['has', 'point_count'],
            layout: {
              'text-field': ['get', 'point_count_abbreviated'],
              'text-font': ['Open Sans Bold'],
              'text-size': 12,
            },
            paint: {
              'text-color': '#f8fafc',
            },
          });

          map.current.addLayer({
            id: SCHOOL_HIGHLIGHT_LAYER_ID,
            type: 'circle',
            source: SCHOOLS_SOURCE_ID,
            filter: ['==', ['get', 'schoolId'], ''],
            paint: {
              'circle-color': '#4fd1c5',
              'circle-radius': 16,
              'circle-opacity': 0.25,
              'circle-stroke-color': '#4fd1c5',
              'circle-stroke-width': 2,
              'circle-stroke-opacity': 0.9,
            },
          });

          map.current.addLayer({
            id: SCHOOL_POINTS_LAYER_ID,
            type: 'circle',
            source: SCHOOLS_SOURCE_ID,
            filter: ['!', ['has', 'point_count']],
            paint: {
              'circle-color': ['coalesce', ['get', 'color'], '#64748b'],
              'circle-radius': 7,
              'circle-stroke-color': '#0c0f14',
              'circle-stroke-width': 1.5,
              'circle-opacity': 0.95,
            },
          });

          map.current.on('click', CLUSTERS_LAYER_ID, (e) => {
            if (!map.current || !e.features?.length) return;
            const clusterId = e.features[0].properties?.cluster_id;
            if (clusterId === undefined || clusterId === null) return;

            const source = map.current.getSource(SCHOOLS_SOURCE_ID) as GeoJSONSource;
            source.getClusterExpansionZoom(Number(clusterId)).then((zoom) => {
              if (!map.current) return;
              const coords = e.features?.[0]?.geometry;
              if (!coords || coords.type !== 'Point') return;
              map.current.easeTo({
                center: coords.coordinates as [number, number],
                zoom,
                duration: 400,
              });
            }).catch((err) => {
              console.error('Failed to expand cluster:', err);
            });
          });

          map.current.on('click', SCHOOL_POINTS_LAYER_ID, (e) => {
            if (!map.current || !e.features?.length) return;

            const feature = e.features[0] as maplibregl.MapGeoJSONFeature;
            const schoolId = String(feature.properties?.schoolId || '');
            if (!schoolId) return;

            const school = schoolsById.current[schoolId];
            if (!school) return;

            const coordinates = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
            setSelectedSchool(school);

            if (currentPopup.current) {
              currentPopup.current.remove();
            }
            if (hoverPopup.current) {
              hoverPopup.current.remove();
              hoverPopup.current = null;
            }

            currentPopup.current = new maplibregl.Popup({
              offset: [0, -12],
              closeButton: false,
              closeOnClick: false,
              className: 'school-popup',
            })
              .setLngLat(coordinates)
              .setDOMContent(createPopupContent(school, languageRef.current))
              .addTo(map.current);
          });

          map.current.on('mousemove', SCHOOL_POINTS_LAYER_ID, (e) => {
            if (!map.current) return;
            map.current.getCanvas().style.cursor = 'pointer';
            if (selectedSchoolRef.current || !e.features?.length) return;

            const feature = e.features[0] as maplibregl.MapGeoJSONFeature;
            const schoolId = String(feature.properties?.schoolId || '');
            if (!schoolId) return;

            const coordinates = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
            if (lastHoveredPopupId.current === schoolId && hoverPopup.current) {
              hoverPopup.current.setLngLat(coordinates);
              return;
            }

            const school = schoolsById.current[schoolId];
            if (!school) return;

            lastHoveredPopupId.current = schoolId;
            if (!hoverPopup.current) {
              hoverPopup.current = new maplibregl.Popup({
                offset: [0, -10],
                closeButton: false,
                closeOnClick: false,
                className: 'school-popup',
              });
            }

            hoverPopup.current
              .setLngLat(coordinates)
              .setDOMContent(createPopupContent(school, languageRef.current))
              .addTo(map.current);
          });

          map.current.on('mouseleave', SCHOOL_POINTS_LAYER_ID, () => {
            if (map.current) {
              map.current.getCanvas().style.cursor = '';
            }
            lastHoveredPopupId.current = null;
            if (hoverPopup.current) {
              hoverPopup.current.remove();
              hoverPopup.current = null;
            }
          });

          map.current.on('click', (e) => {
            if (!map.current) return;

            const schoolOrCluster = map.current.queryRenderedFeatures(e.point, {
              layers: [SCHOOL_POINTS_LAYER_ID, CLUSTERS_LAYER_ID],
            });
            if (schoolOrCluster.length > 0) {
              return;
            }

            const netFeatures = map.current.queryRenderedFeatures(e.point, {
              layers: ['school-nets-fill'],
            });
            const topFeature = netFeatures[0];
            if (!topFeature) return;

            const netId =
              topFeature.properties?.NET_ID ||
              topFeature.properties?.Net_ID ||
              topFeature.properties?.NET_NO ||
              null;

            if (netId) {
              setActiveSchoolNet(String(netId));

              const netFeature = geojsonData.current?.features?.find(
                (f: any) => String(f.properties?.NET_ID || f.properties?.Net_ID || f.properties?.NET_NO) === String(netId)
              );
              if (netFeature && map.current) {
                const bounds = new maplibregl.LngLatBounds();
                const geom = netFeature.geometry;
                if (geom.type === 'Polygon') {
                  geom.coordinates[0].forEach((coord: number[]) => bounds.extend(coord as [number, number]));
                } else if (geom.type === 'MultiPolygon') {
                  geom.coordinates.forEach((polygon: number[][][]) =>
                    polygon[0].forEach((coord: number[]) => bounds.extend(coord as [number, number]))
                  );
                }
                if (!bounds.isEmpty()) {
                  map.current.easeTo({
                    center: bounds.getCenter(),
                    zoom: Math.min(Math.max(bounds.getNorthEast().lng - bounds.getSouthWest().lng > 0.05 ? 11 : 13, 10), 16),
                    duration: 800,
                    easing: (t) => 1 - Math.pow(1 - t, 2),
                  });
                }
              }
            }
          });

          mapReady.current = true;
          setIsMapLoaded(true);
          emitBounds();
        } catch (err) {
          console.error('Error in map load:', err);
          mapReady.current = true;
          setIsMapLoaded(true);
        }
      });

      return () => {
        mapReady.current = false;
        setIsMapLoaded(false);
        if (map.current) {
          map.current.remove();
          map.current = null;
        }
      };
    } catch (err) {
      console.error('Error initializing map:', err);
    }
  }, [setMapZoom, setActiveSchoolNet, setSelectedSchool, setMapBounds]);

  useEffect(() => {
    if (!mapContainer.current || !map.current) return;
    const observer = new ResizeObserver(() => {
      map.current?.resize();
    });
    observer.observe(mapContainer.current);
    return () => observer.disconnect();
  }, []);

  const prevActiveNet = useRef<string | null>(null);

  useEffect(() => {
    if (!isMapLoaded || !mapReady.current || !geojsonData.current || !map.current) return;

    if (!map.current.getSource('school-nets')) return;

    geojsonData.current.features.forEach((f: any, i: number) => {
      const netId = f.properties.NET_ID || f.properties.Net_ID || f.properties.NET_NO;
      if (netId === activeSchoolNet || netId === prevActiveNet.current) {
        map.current?.setFeatureState(
          { source: 'school-nets', id: i },
          { active: netId === activeSchoolNet }
        );
      }
    });

    prevActiveNet.current = activeSchoolNet;
  }, [activeSchoolNet, isMapLoaded]);

  useEffect(() => {
    if (!isMapLoaded || !mapReady.current || !map.current) return;
    const source = map.current.getSource(SCHOOLS_SOURCE_ID) as GeoJSONSource | undefined;
    if (!source) return;

    source.setData(schoolFeatures);
  }, [schoolFeatures, isMapLoaded]);

  useEffect(() => {
    if (!isMapLoaded || !selectedSchool || !map.current) return;

    const lng = parseFloat(selectedSchool.Longitude || selectedSchool.longitude || '');
    const lat = parseFloat(selectedSchool.Latitude || selectedSchool.latitude || '');

    if (!isNaN(lng) && !isNaN(lat)) {
      map.current.flyTo({
        center: [lng, lat],
        zoom: Math.max(map.current.getZoom(), 16),
        duration: prefersReducedMotion() ? 0 : 650,
        curve: 1.4,
        easing: (t) => 1 - Math.pow(1 - t, 3),
        offset: getSelectionOffset(),
      });
    }
  }, [selectedSchool, isMapLoaded]);

  useEffect(() => {
    if (!isMapLoaded || !mapReady.current || !map.current) return;
    if (!map.current.getLayer(SCHOOL_HIGHLIGHT_LAYER_ID)) return;
    const targetId = hoveredSchoolId || (selectedSchool ? getSchoolId(selectedSchool) : '');
    map.current.setFilter(SCHOOL_HIGHLIGHT_LAYER_ID, ['==', ['get', 'schoolId'], targetId || '']);
  }, [hoveredSchoolId, selectedSchool, isMapLoaded]);

  useEffect(() => {
    if (!selectedSchool && currentPopup.current) {
      currentPopup.current.remove();
      currentPopup.current = null;
    }
    if (selectedSchool && hoverPopup.current) {
      hoverPopup.current.remove();
      hoverPopup.current = null;
    }
  }, [selectedSchool]);

  const handleZoomIn = () => {
    map.current?.zoomIn({ duration: prefersReducedMotion() ? 0 : 200 });
  };

  const handleZoomOut = () => {
    map.current?.zoomOut({ duration: prefersReducedMotion() ? 0 : 200 });
  };

  const handleResetView = () => {
    setActiveSchoolNet(null);
    map.current?.flyTo({
      center: [114.1694, 22.3191],
      zoom: 11,
      duration: prefersReducedMotion() ? 0 : 600,
    });
  };

  useEffect(() => {
    if (!geoToast) return;
    const timer = setTimeout(() => setGeoToast(null), 3500);
    return () => clearTimeout(timer);
  }, [geoToast]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGeoToast(language === 'zh' ? '此瀏覽器不支援定位功能' : 'Geolocation is not supported by this browser.');
      return;
    }
    if (isLocating) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserLocation({ lat: latitude, lng: longitude });
        map.current?.flyTo({
          center: [longitude, latitude],
          zoom: 15,
          duration: prefersReducedMotion() ? 0 : 700,
        });
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        setGeoToast(
          err.code === err.PERMISSION_DENIED
            ? language === 'zh'
              ? '請允許瀏覽器存取位置權限'
              : 'Location permission denied. Enable access in browser settings.'
            : language === 'zh'
            ? '無法取得目前位置，請稍後再試'
            : 'Unable to determine your location. Please try again.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="w-full h-full relative">
      <div ref={mapContainer} className="w-full h-full" />

      {geoToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-3 z-40 glass-panel rounded-xl px-3.5 py-2 text-xs font-medium text-error max-w-xs"
        >
          {geoToast}
        </div>
      )}

      {/* Floating Interactive Map Controls Dock */}
      <div
        className={cn(
          'fixed bottom-4 z-30 flex flex-col gap-2 transition-all duration-200',
          listPanelOpen ? 'hidden md:flex md:right-[372px]' : 'right-3'
        )}
      >
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={isLocating}
          aria-label={language === 'zh' ? '定位我的位置' : 'Locate me'}
          title={language === 'zh' ? '定位我的位置' : 'Locate me'}
          className="glass-panel w-11 h-11 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-all cursor-pointer active:scale-[0.95] disabled:opacity-60"
        >
          <Crosshair className={cn('w-4 h-4', isLocating && 'animate-spin text-primary')} aria-hidden="true" />
        </button>

        <div className="glass-panel rounded-xl flex flex-col overflow-hidden divide-y divide-white/8">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label={language === 'zh' ? '放大地圖' : 'Zoom in'}
            title={language === 'zh' ? '放大' : 'Zoom in'}
            className="w-11 h-10 sm:w-10 sm:h-9 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-white/6 transition-colors cursor-pointer active:scale-[0.95]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label={language === 'zh' ? '縮小地圖' : 'Zoom out'}
            title={language === 'zh' ? '縮小' : 'Zoom out'}
            className="w-11 h-10 sm:w-10 sm:h-9 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-white/6 transition-colors cursor-pointer active:scale-[0.95]"
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label={language === 'zh' ? '重設香港視角' : 'Reset HK view'}
            title={language === 'zh' ? '重設香港視角' : 'Reset HK view'}
            className="w-11 h-10 sm:w-10 sm:h-9 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-white/6 transition-colors cursor-pointer active:scale-[0.95]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

function getMarkerColor(schoolLevel: string): string {
  const level = (schoolLevel || '').toUpperCase();
  if (level.includes('KINDERGARTEN')) return '#f48fb1';
  if (level.includes('PRIMARY')) return '#7dd3fc';
  if (level.includes('SECONDARY')) return '#4fd1c5';
  return '#64748b';
}

function getSchoolId(school: School): string {
  const primary = String(school['School No.'] || school['SCHOOL NO.'] || '').trim();
  if (primary) return primary;

  const englishName = String(school['English Name'] || school['ENGLISH NAME'] || '').trim();
  const localName = String(school['School Name'] || school['中文名稱'] || '').trim();
  const district = String(school['District'] || school['DISTRICT'] || '').trim();
  const level = String(school['School Level'] || school['SCHOOL LEVEL'] || '').trim();
  const lat = String(school['Latitude'] || school['LATITUDE'] || '').trim();
  const lng = String(school['Longitude'] || school['LONGITUDE'] || '').trim();

  const composite = [englishName, localName, district, level, lat, lng].filter(Boolean).join('|');
  return composite || '';
}

function createPopupContent(school: School, lang: 'en' | 'zh'): HTMLDivElement {
  const container = document.createElement('div');
  container.style.padding = '12px 14px';
  container.style.maxWidth = '260px';
  container.style.fontFamily = '"Plus Jakarta Sans", "Noto Sans TC", ui-sans-serif, system-ui, sans-serif';
  container.style.color = '#eef2f6';

  const nameEl = document.createElement('p');
  nameEl.style.fontWeight = '600';
  nameEl.style.margin = '0 0 2px 0';
  nameEl.style.fontSize = '13px';
  nameEl.style.lineHeight = '1.35';
  nameEl.textContent = getSchoolNameByLanguage(school, lang);
  container.appendChild(nameEl);

  const secondaryEl = document.createElement('p');
  secondaryEl.style.fontSize = '11px';
  secondaryEl.style.color = '#9aa5b4';
  secondaryEl.style.margin = '0';
  secondaryEl.textContent = getSchoolSecondaryNameByLanguage(school, lang);
  container.appendChild(secondaryEl);

  const infoEl = document.createElement('p');
  infoEl.style.fontSize = '11px';
  infoEl.style.color = '#64748b';
  infoEl.style.margin = '6px 0 0 0';
  infoEl.textContent = `${localizeDistrictValue(getSchoolDistrictByLanguage(school, 'en'), lang)} · ${localizeFinancingValue(getSchoolFinancingByLanguage(school, 'en'), lang)}`;
  container.appendChild(infoEl);

  return container;
}

export default Map;
