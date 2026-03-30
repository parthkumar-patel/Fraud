import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Crosshair,
  LocateFixed,
  MapPinned,
  Minus,
  Move,
  Plus,
  RotateCcw,
  Search,
  Undo2,
} from 'lucide-react-native';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';
import {
  buildSquarePolygon,
  centroid,
  getStoredPoints,
  GEOFENCE_GEOCODE_COUNTRY,
  inferCenterFromPolygon,
  isPolygonLargeEnough,
  type LngLat,
  type PolygonGeometry,
  readCoordinatesFromEvent,
  REC_NORTH_CENTER,
  scalePolygon,
  shiftPolygon,
  lngLatInBbox,
  sortGeocodeResultsByProximity,
  toPolygon,
  VANCOUVER_METRO_BBOX,
} from '@/lib/challengeGeofence';
import { useAuthStore } from '@/store/authStore';
import { useChallengeCreationStore } from '@/store/challengeCreationStore';

type GeofenceEditorMode = 'draw' | 'move';

type SearchResult = {
  id: string;
  name: string;
  placeName: string;
  center: LngLat;
};

type MapboxModule = {
  setAccessToken: (token: string) => void;
  MapView: ComponentType<Record<string, unknown>>;
  Camera: ComponentType<Record<string, unknown>>;
  ShapeSource: ComponentType<Record<string, unknown>>;
  LineLayer: ComponentType<Record<string, unknown>>;
  FillLayer: ComponentType<Record<string, unknown>>;
  PointAnnotation: ComponentType<Record<string, unknown>>;
};

const BUFFER_OUTLINE_STYLE = {
  lineColor: COLORS.brand.gold,
  lineOpacity: 0.35,
  lineDasharray: [2, 2],
  lineWidth: 2,
};

const BUFFER_FILL_STYLE = {
  fillColor: COLORS.brand.gold,
  fillOpacity: 0.06,
};

const DRAFT_OUTLINE_STYLE = {
  lineColor: COLORS.brand.gold,
  lineWidth: 3,
  lineOpacity: 0.95,
  lineDasharray: [3, 2],
};

const DRAFT_FILL_STYLE = {
  fillColor: COLORS.brand.gold,
  fillOpacity: 0.18,
};

export default function CreateChallengeStep2Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { user } = useAuthStore();
  const draft = useChallengeCreationStore((state) => state.draft);
  const updateDraft = useChallengeCreationStore((state) => state.updateDraft);

  const initialPoints = useMemo(
    () => getStoredPoints(draft.geofencePolygon),
    [draft.geofencePolygon],
  );
  const [points, setPoints] = useState<LngLat[]>(() => initialPoints);
  const [cameraVersion, setCameraVersion] = useState(0);
  const [cameraCenter, setCameraCenter] = useState<LngLat>(() =>
    inferCenterFromPolygon(draft.geofencePolygon, REC_NORTH_CENTER),
  );
  const [editorMode, setEditorMode] = useState<GeofenceEditorMode>(
    initialPoints.length >= 3 ? 'move' : 'draw',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [controlsExpanded, setControlsExpanded] = useState(false);
  /** Device GPS for nearby-first geocode (never persisted). */
  const [userDeviceLocation, setUserDeviceLocation] = useState<LngLat | null>(null);

  const avatarUrl = user?.user_metadata?.['avatar_url'];
  const userInitial = (user?.email ?? 'U').charAt(0).toUpperCase();
  const mapboxToken = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '';

  useEffect(() => {
    updateDraft({
      geofencePolygon: points.length >= 3 ? toPolygon(points) : null,
      geofenceName: draft.geofenceName ?? (points.length >= 3 ? 'Custom Zone' : null),
    });
  }, [draft.geofenceName, points, updateDraft]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) return;
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (cancelled) return;
        setUserDeviceLocation([pos.coords.longitude, pos.coords.latitude]);
      } catch {
        /* keep null — fall back to map camera for proximity */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const query = searchQuery.trim();

    if (query.length < 3) {
      setSearchResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    if (!mapboxToken.startsWith('pk.')) {
      setSearchResults([]);
      setSearchError('Search needs a valid public Mapbox token.');
      setIsSearching(false);
      return;
    }

    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);

      const proximityOrigin: LngLat = userDeviceLocation ?? cameraCenter;

      function parseFeatures(features: unknown[] | undefined): SearchResult[] {
        return (features ?? []).flatMap((feature): SearchResult[] => {
          if (!feature || typeof feature !== 'object') return [];

          const center = (feature as { center?: unknown }).center;
          const id = (feature as { id?: unknown }).id;
          const text = (feature as { text?: unknown }).text;
          const placeName = (feature as { place_name?: unknown }).place_name;

          if (!Array.isArray(center) || center.length < 2) return [];
          if (typeof center[0] !== 'number' || typeof center[1] !== 'number') return [];
          if (typeof id !== 'string' || typeof text !== 'string' || typeof placeName !== 'string') {
            return [];
          }

          return [{ id, name: text, placeName, center: [center[0], center[1]] }];
        });
      }

      async function runGeocodeRequest(useMetroBbox: boolean): Promise<SearchResult[]> {
        const url = new URL(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`,
        );
        url.searchParams.set('access_token', mapboxToken);
        url.searchParams.set('limit', '10');
        url.searchParams.set('autocomplete', 'true');
        url.searchParams.set('language', 'en');
        url.searchParams.set('country', GEOFENCE_GEOCODE_COUNTRY);
        url.searchParams.set('types', 'poi,address,place,locality,neighborhood');
        url.searchParams.set('proximity', `${proximityOrigin[0]},${proximityOrigin[1]}`);
        if (useMetroBbox) {
          url.searchParams.set('bbox', VANCOUVER_METRO_BBOX.join(','));
        }

        const response = await fetch(url.toString(), { signal: controller.signal });
        if (!response.ok) {
          throw new Error('Location search is unavailable right now.');
        }

        const payload = (await response.json()) as { features?: unknown[] };
        return parseFeatures(payload.features);
      }

      try {
        let parsed = await runGeocodeRequest(true);
        if (parsed.length === 0) {
          parsed = await runGeocodeRequest(false);
        }

        const metroHits = parsed.filter((r) => lngLatInBbox(r.center, VANCOUVER_METRO_BBOX));
        const pool = metroHits.length > 0 ? metroHits : parsed;
        const ranked = sortGeocodeResultsByProximity(pool, proximityOrigin).slice(0, 5);

        if (!active) return;
        setSearchResults(ranked);
        if (ranked.length === 0) {
          setSearchError('No matches in Canada. Try a Vancouver gym or street name.');
        }
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        setSearchResults([]);
        setSearchError(error instanceof Error ? error.message : 'Location search failed.');
      } finally {
        if (active) {
          setIsSearching(false);
        }
      }
    }, 260);

    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [cameraCenter, mapboxToken, searchQuery, userDeviceLocation]);

  const mapboxGL = useMemo(() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const module = require('@rnmapbox/maps') as { default: MapboxModule };
      const loaded = module.default;
      loaded.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '');
      return loaded;
    } catch {
      return null;
    }
  }, []);

  const polygon: PolygonGeometry | null = toPolygon(points);
  const bufferScale = 1 + Math.min(Math.max(draft.geofenceBufferM / 120, 0.06), 0.28);
  const bufferPolygon = scalePolygon(points, bufferScale);
  const MapView = mapboxGL?.MapView;
  const Camera = mapboxGL?.Camera;
  const ShapeSource = mapboxGL?.ShapeSource;
  const LineLayer = mapboxGL?.LineLayer;
  const FillLayer = mapboxGL?.FillLayer;
  const PointAnnotation = mapboxGL?.PointAnnotation;

  const hasPolygon = points.length >= 3;
  const canContinue = hasPolygon && isPolygonLargeEnough(points);
  const canTuneZone = hasPolygon;
  const helperCopy =
    editorMode === 'draw'
      ? 'Tap the map to place vertices. Drag any vertex afterward to refine the boundary.'
      : 'Tap the map to move the whole zone. Drag any vertex to tighten or widen the border.';

  function goBack() {
    router.back();
  }

  function handleMapPress(event: unknown) {
    const coordinate = readCoordinatesFromEvent(event);
    if (!coordinate) return;

    if (editorMode === 'move') {
      const nextPoints =
        points.length >= 3
          ? shiftPolygon(points, coordinate)
          : buildSquarePolygon(coordinate, draft.geofenceRadiusM);
      setPoints(nextPoints);
      setCameraCenter(coordinate);
      return;
    }

    setPoints((current) => [...current, coordinate]);
  }

  function updateVertex(index: number, coordinate: LngLat) {
    setPoints((current) =>
      current.map((point, pointIndex) => (pointIndex === index ? coordinate : point)),
    );
  }

  function undoPoint() {
    if (editorMode === 'move' && hasPolygon) return;
    setPoints((current) => current.slice(0, -1));
  }

  function resetShape() {
    setPoints([]);
    setEditorMode('draw');
    updateDraft({
      geofencePolygon: null,
      geofenceName: null,
    });
    setSearchQuery('');
    setSearchResults([]);
    setSearchError(null);
    setCameraCenter(REC_NORTH_CENTER);
    setCameraVersion((value) => value + 1);
  }

  function recenterMap() {
    setCameraCenter(hasPolygon ? centroid(points) : REC_NORTH_CENTER);
    setCameraVersion((value) => value + 1);
  }

  function adjustZoneSize(delta: number) {
    const nextRadius = Math.max(40, Math.min(250, draft.geofenceRadiusM + delta));

    if (hasPolygon) {
      const [centerLng, centerLat] = centroid(points);
      const scale = nextRadius / Math.max(draft.geofenceRadiusM, 1);
      const resizedPoints = points.map(
        ([lng, lat]) =>
          [
            centerLng + (lng - centerLng) * scale,
            centerLat + (lat - centerLat) * scale,
          ] satisfies LngLat,
      );
      setPoints(resizedPoints);
    }

    updateDraft({ geofenceRadiusM: nextRadius });
  }

  function adjustBuffer(delta: number) {
    updateDraft({
      geofenceBufferM: Math.max(5, Math.min(40, draft.geofenceBufferM + delta)),
    });
  }

  function selectSearchResult(result: SearchResult) {
    const nextPoints = buildSquarePolygon(result.center, draft.geofenceRadiusM);
    setPoints(nextPoints);
    setEditorMode('move');
    setCameraCenter(result.center);
    updateDraft({
      geofenceName: result.name,
      geofencePolygon: toPolygon(nextPoints),
    });
    setSearchQuery('');
    setSearchResults([]);
    setSearchError(null);
    setCameraVersion((value) => value + 1);
  }

  function continueToNext() {
    if (!canContinue) return;
    router.push('/(tabs)/challenges/create/step3');
  }

  const controlsSheetMaxHeight = Math.min(340, Math.round(windowHeight * 0.38));

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.appBar}>
        <View style={styles.appBarLeft}>
          <HapticPressable accessibilityLabel="Back to step 1" onPress={goBack}>
            <ArrowLeft color={COLORS.text.secondary} size={24} strokeWidth={1.8} />
          </HapticPressable>
          <Text style={styles.wordmark}>FRAUD</Text>
        </View>
        <View style={styles.avatarContainer}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarInitial}>{userInitial}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={[styles.mapStage, editorMode === 'draw' && styles.mapStageDrawActive]}>
        {MapView && Camera && ShapeSource && LineLayer && FillLayer && PointAnnotation ? (
          <MapView
            style={StyleSheet.absoluteFill}
            styleURL="mapbox://styles/mapbox/dark-v11"
            scrollEnabled
            zoomEnabled
            rotateEnabled={false}
            pitchEnabled={false}
            attributionEnabled={false}
            logoEnabled={false}
            onPress={handleMapPress}
          >
            <Camera
              key={`creation-map-${cameraVersion}`}
              centerCoordinate={cameraCenter}
              zoomLevel={15.2}
              animationDuration={450}
              animationMode="flyTo"
            />

            {bufferPolygon ? (
              <ShapeSource
                id="buffer-zone"
                shape={{ type: 'Feature', geometry: bufferPolygon, properties: {} }}
              >
                <LineLayer id="buffer-outline" style={BUFFER_OUTLINE_STYLE} />
                <FillLayer id="buffer-fill" style={BUFFER_FILL_STYLE} />
              </ShapeSource>
            ) : null}

            {polygon ? (
              <ShapeSource
                id="draft-zone"
                shape={{ type: 'Feature', geometry: polygon, properties: {} }}
              >
                <LineLayer id="draft-outline" style={DRAFT_OUTLINE_STYLE} />
                <FillLayer id="draft-fill" style={DRAFT_FILL_STYLE} />
              </ShapeSource>
            ) : null}

            {points.map((point, index) => (
              <PointAnnotation
                key={`${point[0]}-${point[1]}-${index}`}
                id={`vertex-${index}`}
                coordinate={point}
                draggable
                onDragEnd={(event: unknown) => {
                  const coordinate = readCoordinatesFromEvent(event);
                  if (!coordinate) return;
                  updateVertex(index, coordinate);
                }}
              >
                <View style={styles.vertexDot} />
              </PointAnnotation>
            ))}
          </MapView>
        ) : (
          <View style={styles.mapFallback}>
            <Text style={styles.mapFallbackText}>
              The interactive map needs a development build. This screen works on your iPhone dev
              client, not Expo Go.
            </Text>
          </View>
        )}

        <View style={styles.mapGradient} pointerEvents="none" />

        <View style={styles.topOverlay} pointerEvents="box-none">
          <View style={styles.topOverlayHeaderRow} pointerEvents="box-none">
            <View style={styles.stepChip} accessibilityLabel="Step 2: Location">
              <View style={styles.stepDot} />
              <Text style={styles.stepChipText} numberOfLines={1}>
                Step 2
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={styles.progressFill} />
            </View>
          </View>

          <Text style={styles.title} numberOfLines={1}>
            Draw your geofence
          </Text>

          <View style={styles.searchCard} pointerEvents="auto">
            <View style={styles.searchField}>
              <Search color={COLORS.text.muted} size={15} strokeWidth={2} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search place, then draw on map"
                placeholderTextColor={COLORS.text.muted}
                style={styles.searchInput}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>

            {userDeviceLocation ? (
              <View style={styles.locationBiasRow}>
                <LocateFixed color={COLORS.brand.green} size={12} strokeWidth={2.2} />
                <Text style={styles.locationBiasText}>Matches ranked near your location</Text>
              </View>
            ) : null}

            {isSearching ? <Text style={styles.searchHint}>Looking up places…</Text> : null}
            {!isSearching && searchError ? (
              <Text style={styles.searchHint} numberOfLines={2}>
                {searchError}
              </Text>
            ) : null}

            {!isSearching && searchResults.length > 0 ? (
              <ScrollView
                style={styles.searchResultsScroll}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.searchResults}>
                  {searchResults.map((result) => (
                    <HapticPressable
                      key={result.id}
                      style={styles.searchResultBtn}
                      onPress={() => selectSearchResult(result)}
                    >
                      <MapPinned color={COLORS.brand.gold} size={14} strokeWidth={2} />
                      <View style={styles.searchResultCopy}>
                        <Text style={styles.searchResultName}>{result.name}</Text>
                        <Text style={styles.searchResultPlace} numberOfLines={1}>
                          {result.placeName}
                        </Text>
                      </View>
                    </HapticPressable>
                  ))}
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>

        <View style={styles.bottomOverlay}>
          {!controlsExpanded ? (
            <View style={styles.inlineHint}>
              <Text style={styles.inlineHintText}>
                {editorMode === 'draw'
                  ? 'Tap the map to place points.'
                  : 'Tap the map to move the whole zone.'}
              </Text>
            </View>
          ) : null}

          <View style={styles.bottomToolbar}>
            <View style={styles.editorToolbar}>
              <HapticPressable
                accessibilityLabel="Add vertices mode: tap map to place points"
                style={[styles.modeChip, editorMode === 'draw' && styles.modeChipActive]}
                onPress={() => setEditorMode('draw')}
              >
                <Plus
                  color={editorMode === 'draw' ? COLORS.text.inverse : COLORS.text.primary}
                  size={15}
                  strokeWidth={2.2}
                />
                <Text
                  style={[styles.modeChipText, editorMode === 'draw' && styles.modeChipTextActive]}
                  numberOfLines={1}
                >
                  Vertices
                </Text>
              </HapticPressable>
              <HapticPressable
                accessibilityLabel="Move zone mode: tap map to reposition the whole geofence"
                style={[styles.modeChip, editorMode === 'move' && styles.modeChipActive]}
                onPress={() => setEditorMode('move')}
              >
                <Move
                  color={editorMode === 'move' ? COLORS.text.inverse : COLORS.text.primary}
                  size={15}
                  strokeWidth={2.2}
                />
                <Text
                  style={[styles.modeChipText, editorMode === 'move' && styles.modeChipTextActive]}
                  numberOfLines={1}
                >
                  Move
                </Text>
              </HapticPressable>
            </View>

            <HapticPressable
              accessibilityLabel={
                controlsExpanded ? 'Hide geofence controls' : 'Show geofence controls'
              }
              style={styles.controlsToggle}
              onPress={() => setControlsExpanded((current) => !current)}
            >
              <Text style={styles.controlsToggleText}>
                {controlsExpanded ? 'Hide' : 'Controls'}
              </Text>
              {controlsExpanded ? (
                <ChevronDown color={COLORS.text.primary} size={16} strokeWidth={2.2} />
              ) : (
                <ChevronUp color={COLORS.text.primary} size={16} strokeWidth={2.2} />
              )}
            </HapticPressable>
          </View>

          {controlsExpanded ? (
            <View style={[styles.rulesCard, { maxHeight: controlsSheetMaxHeight }]}>
              <ScrollView
                style={styles.rulesScroll}
                contentContainerStyle={styles.rulesScrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.rulesHeader}>
                  <Text style={styles.rulesTitle}>Geofence Controls</Text>
                  <Text style={styles.rulesMeta}>
                    Tune size and GPS margin while the map stays visible above.
                  </Text>
                </View>

                <View style={styles.ruleRow}>
                  <Text style={styles.ruleLabel}>Zone size</Text>
                  <View style={styles.ruleControl}>
                    <HapticPressable
                      style={[styles.stepperBtn, !canTuneZone && styles.stepperBtnDisabled]}
                      onPress={() => adjustZoneSize(-10)}
                      disabled={!canTuneZone}
                    >
                      <Minus color={COLORS.text.primary} size={14} strokeWidth={2.4} />
                    </HapticPressable>
                    <Text style={[styles.ruleValue, !canTuneZone && styles.ruleValueDisabled]}>
                      {draft.geofenceRadiusM} M
                    </Text>
                    <HapticPressable
                      style={[styles.stepperBtn, !canTuneZone && styles.stepperBtnDisabled]}
                      onPress={() => adjustZoneSize(10)}
                      disabled={!canTuneZone}
                    >
                      <Plus color={COLORS.text.primary} size={14} strokeWidth={2.4} />
                    </HapticPressable>
                  </View>
                </View>

                <View style={styles.ruleRow}>
                  <Text style={styles.ruleLabel}>GPS margin</Text>
                  <View style={styles.ruleControl}>
                    <HapticPressable
                      style={[styles.stepperBtn, !canTuneZone && styles.stepperBtnDisabled]}
                      onPress={() => adjustBuffer(-5)}
                      disabled={!canTuneZone}
                    >
                      <Minus color={COLORS.text.primary} size={14} strokeWidth={2.4} />
                    </HapticPressable>
                    <Text style={[styles.ruleValue, !canTuneZone && styles.ruleValueDisabled]}>
                      {draft.geofenceBufferM} M
                    </Text>
                    <HapticPressable
                      style={[styles.stepperBtn, !canTuneZone && styles.stepperBtnDisabled]}
                      onPress={() => adjustBuffer(5)}
                      disabled={!canTuneZone}
                    >
                      <Plus color={COLORS.text.primary} size={14} strokeWidth={2.4} />
                    </HapticPressable>
                  </View>
                </View>
                <Text style={styles.gpsMarginHint}>
                  Buffer around the zone for real-world GPS drift — not where the workout starts.
                </Text>

                <View style={styles.ruleRow}>
                  <Text style={styles.ruleLabel}>Vertices placed</Text>
                  <Text style={styles.ruleValue}>{points.length}</Text>
                </View>

                <View style={styles.ruleRow}>
                  <Text style={styles.ruleLabel}>Workout rule from Step 1</Text>
                  <Text style={styles.ruleValue}>{draft.minSessionMinutes} MIN</Text>
                </View>

                <Text style={styles.helperText}>
                  {canTuneZone
                    ? helperCopy
                    : 'Search for a gym or place at least 3 vertices before tuning zone size and GPS margin.'}
                </Text>

                <View style={styles.ruleActions}>
                  <HapticPressable
                    style={styles.ruleActionBtn}
                    onPress={undoPoint}
                    disabled={points.length === 0 || (editorMode === 'move' && hasPolygon)}
                  >
                    <Undo2 color={COLORS.text.primary} size={16} strokeWidth={2} />
                    <Text style={styles.ruleActionText}>Undo</Text>
                  </HapticPressable>
                  <HapticPressable
                    style={styles.ruleActionBtn}
                    onPress={resetShape}
                    disabled={points.length === 0}
                  >
                    <RotateCcw color={COLORS.text.primary} size={16} strokeWidth={2} />
                    <Text style={styles.ruleActionText}>Reset</Text>
                  </HapticPressable>
                  <HapticPressable style={styles.ruleActionBtn} onPress={recenterMap}>
                    <Crosshair color={COLORS.text.primary} size={16} strokeWidth={2} />
                    <Text style={styles.ruleActionText}>Recenter</Text>
                  </HapticPressable>
                </View>
              </ScrollView>
            </View>
          ) : null}

          <HapticPressable
            accessibilityLabel={
              canContinue ? 'Continue to next step' : 'Complete geofence to continue'
            }
            style={[styles.nextBtn, !canContinue && styles.nextBtnDisabled]}
            onPress={continueToNext}
            disabled={!canContinue}
          >
            <Text style={[styles.nextBtnText, !canContinue && styles.nextBtnTextDisabled]}>
              Next Step
            </Text>
            <ArrowRight
              color={canContinue ? COLORS.text.inverse : COLORS.text.muted}
              size={18}
              strokeWidth={2.4}
            />
          </HapticPressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  appBar: {
    height: 64,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.bg.secondary,
    backgroundColor: COLORS.bg.primary,
  },
  appBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  wordmark: {
    color: COLORS.brand.gold,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -1,
    textShadowColor: COLORS.brand.goldGlow,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.brand.gold,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    backgroundColor: COLORS.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
  },
  mapStage: {
    flex: 1,
    position: 'relative',
    backgroundColor: COLORS.bg.primary,
    minHeight: 0,
  },
  mapStageDrawActive: {
    borderWidth: 3,
    borderColor: COLORS.brand.gold,
  },
  mapFallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    backgroundColor: COLORS.bg.elevated,
  },
  mapFallbackText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    textAlign: 'center',
    lineHeight: 22,
  },
  mapGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.ui.transparent,
  },
  topOverlay: {
    position: 'absolute',
    top: SPACING.sm,
    left: SPACING.md,
    right: SPACING.md,
    gap: 6,
  },
  topOverlayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayWhite10,
    overflow: 'hidden',
  },
  progressFill: {
    width: '66%',
    height: '100%',
    backgroundColor: COLORS.brand.gold,
    borderRadius: RADIUS.full,
  },
  stepChip: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayBlue40,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.brand.gold,
  },
  stepChipText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    lineHeight: 22,
  },
  searchCard: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.ui.overlayBlack45,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    padding: 6,
    gap: 4,
  },
  searchField: {
    minHeight: 40,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    backgroundColor: COLORS.ui.overlayWhite05,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    paddingVertical: 8,
  },
  locationBiasRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingTop: 2,
  },
  locationBiasText: {
    flex: 1,
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '600',
    lineHeight: 16,
  },
  searchHint: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    paddingHorizontal: 4,
    lineHeight: 15,
  },
  searchResultsScroll: {
    maxHeight: 168,
  },
  searchResults: {
    gap: 6,
  },
  searchResultBtn: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.ui.overlayWhite05,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchResultCopy: {
    flex: 1,
    gap: 2,
  },
  searchResultName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '800',
  },
  searchResultPlace: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
  },
  vertexDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.brand.gold,
    borderWidth: 2,
    borderColor: COLORS.bg.primary,
    shadowColor: COLORS.brand.gold,
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  bottomOverlay: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    bottom: 4,
    gap: SPACING.sm,
  },
  inlineHint: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayBlack60,
    borderWidth: 1,
    borderColor: COLORS.border.default,
  },
  inlineHintText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
  },
  bottomToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  editorToolbar: {
    flexDirection: 'row',
    flex: 1,
    minWidth: 0,
    gap: SPACING.sm,
  },
  modeChip: {
    flex: 1,
    flexBasis: 0,
    minHeight: 44,
    maxHeight: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayBlack60,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 0,
  },
  modeChipActive: {
    backgroundColor: COLORS.brand.gold,
    borderColor: COLORS.brand.gold,
  },
  modeChipText: {
    flexShrink: 1,
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  modeChipTextActive: {
    color: COLORS.text.inverse,
  },
  rulesCard: {
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.ui.overlayBlack65,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    overflow: 'hidden',
  },
  rulesScroll: {
    flexGrow: 0,
  },
  rulesScrollContent: {
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  rulesHeader: {
    gap: 4,
  },
  rulesTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  rulesMeta: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    lineHeight: 18,
  },
  ruleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.ui.overlayWhite05,
    gap: SPACING.sm,
  },
  ruleLabel: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    flex: 1,
  },
  ruleControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleValue: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  stepperBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
  },
  stepperBtnDisabled: {
    opacity: 0.45,
  },
  helperText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    lineHeight: 18,
  },
  gpsMarginHint: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    lineHeight: 17,
    marginTop: -4,
    marginBottom: 2,
  },
  ruleValueDisabled: {
    color: COLORS.text.muted,
  },
  controlsToggle: {
    height: 44,
    borderRadius: RADIUS.full,
    paddingHorizontal: 14,
    backgroundColor: COLORS.ui.overlayBlack60,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexShrink: 0,
  },
  controlsToggleText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  ruleActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  ruleActionBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ui.overlayWhite05,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  ruleActionText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  nextBtn: {
    minHeight: 50,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.goldLight,
    borderWidth: 1,
    borderColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 14,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    shadowColor: COLORS.brand.gold,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
  },
  nextBtnDisabled: {
    backgroundColor: COLORS.bg.elevated,
    borderColor: COLORS.border.default,
    shadowOpacity: 0,
    elevation: 0,
  },
  nextBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.8,
  },
  nextBtnTextDisabled: {
    color: COLORS.text.muted,
  },
});
