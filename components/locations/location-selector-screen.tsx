import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useAction } from "convex/react";
import { anyApi } from "convex/server";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  MapPinPicker,
  type MapPinCoords,
  type MapPinPickerHandle,
} from "@/components/locations/map-pin-picker";
import { FontFamily } from "@/constants/fonts";
import { lightColors as c } from "@/constants/theme";
import type { PlaceSearchHit } from "@/lib/picked-location";

export type LocationHit = PlaceSearchHit;

const PLACEHOLDER = "Search address, area, landmark…";
const SEARCH_DEBOUNCE_MS = 320;

type Props = {
  onPick: (hit: LocationHit) => void;
  initialQuery?: string;
  searchPlaceholder?: string;
};

export function LocationSelectorScreen({
  onPick,
  initialQuery = "",
  searchPlaceholder = PLACEHOLDER,
}: Props) {
  const insets = useSafeAreaInsets();
  const autocomplete = useAction(anyApi.places.autocomplete);
  const mapRef = useRef<MapPinPickerHandle>(null);

  const [query, setQuery] = useState(initialQuery);
  const [hits, setHits] = useState<PlaceSearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [draft, setDraft] = useState<MapPinCoords | null>(null);
  const [showResults, setShowResults] = useState(false);

  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < 2) {
      setHits([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const results = await autocomplete({
            query: trimmed,
            proximityLatitude: draft?.latitude,
            proximityLongitude: draft?.longitude,
          });
          setHits(results);
          setShowResults(true);
        } catch (error) {
          setHits([]);
          setSearchError(
            error instanceof Error
              ? error.message
              : "Place search failed. Please try again.",
          );
        } finally {
          setIsSearching(false);
        }
      })();
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [autocomplete, draft?.latitude, draft?.longitude, trimmed]);

  const onSelectHit = useCallback((hit: PlaceSearchHit) => {
    Keyboard.dismiss();
    setQuery(hit.subtitle);
    setShowResults(false);
    setHits([]);
    mapRef.current?.moveTo(hit.latitude, hit.longitude, hit.subtitle);
    setDraft({
      address: hit.subtitle,
      latitude: hit.latitude,
      longitude: hit.longitude,
    });
  }, []);

  const onConfirm = useCallback(() => {
    if (!draft) return;
    onPick({
      id: `${draft.latitude},${draft.longitude}`,
      title: draft.address.split(",")[0]?.trim() || draft.address,
      subtitle: draft.address,
      latitude: draft.latitude,
      longitude: draft.longitude,
    });
  }, [draft, onPick]);

  const renderHit = useCallback(
    ({ item }: { item: PlaceSearchHit }) => (
      <Pressable
        style={({ pressed }) => [
          styles.hitRow,
          pressed && { backgroundColor: c.background.input },
        ]}
        onPress={() => onSelectHit(item)}
      >
        <MaterialIcons name="place" size={20} color={c.text.tertiary} />
        <View style={styles.hitText}>
          <Text style={styles.hitTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.hitSubtitle} numberOfLines={2}>
            {item.subtitle}
          </Text>
        </View>
      </Pressable>
    ),
    [onSelectHit],
  );

  return (
    <View style={styles.root}>
      <View style={styles.mapLayer}>
        <MapPinPicker
          ref={mapRef}
          value={draft}
          onChange={setDraft}
          fill
          showAddressBar={false}
        />
      </View>

      <View style={styles.floatingTop} pointerEvents="box-none">
        <View style={styles.searchWrap}>
          <MaterialIcons
            name="search"
            size={22}
            color={c.text.tertiary}
            style={styles.searchIcon}
          />
          <TextInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setShowResults(true);
            }}
            onFocus={() => {
              if (hits.length > 0) setShowResults(true);
            }}
            placeholder={searchPlaceholder}
            placeholderTextColor={c.text.tertiary}
            style={styles.searchInput}
            autoCorrect={false}
            autoCapitalize="none"
            selectionColor={c.text.primary}
            returnKeyType="search"
            {...Platform.select({
              ios: { clearButtonMode: "while-editing" },
              default: {},
            })}
          />
          {isSearching ? (
            <ActivityIndicator size="small" color={c.brand.primary} />
          ) : null}
        </View>

        {searchError ? (
          <View style={styles.floatingCard}>
            <Text style={styles.errorText}>{searchError}</Text>
          </View>
        ) : null}

        {showResults && trimmed.length >= 2 ? (
          <View style={styles.resultsCard}>
            {hits.length > 0 ? (
              <FlatList
                data={hits}
                keyExtractor={(item) => item.id}
                renderItem={renderHit}
                keyboardShouldPersistTaps="handled"
                style={styles.resultsList}
              />
            ) : !isSearching && !searchError ? (
              <View style={styles.emptyResults}>
                <Text style={styles.emptyText}>
                  No places found. Try another search.
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.floatingBottom,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
        pointerEvents="box-none"
      >
        {draft ? (
          <View style={styles.addressCard}>
            <MaterialIcons name="place" size={20} color={c.brand.primary} />
            <Text style={styles.addressPreview} numberOfLines={2}>
              {draft.address}
            </Text>
          </View>
        ) : null}

        <Pressable
          disabled={!draft}
          style={({ pressed }) => [
            styles.confirmBtn,
            !draft && styles.confirmBtnDisabled,
            pressed && draft && styles.confirmBtnPressed,
          ]}
          onPress={onConfirm}
        >
          <Text style={styles.confirmLabel}>Use this location</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.background.card,
  },
  mapLayer: {
    ...StyleSheet.absoluteFill,
  },
  floatingTop: {
    position: "absolute",
    top: 12,
    left: 16,
    right: 16,
    zIndex: 10,
    gap: 8,
  },
  floatingBottom: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 0,
    zIndex: 10,
    gap: 10,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    backgroundColor: c.background.card,
    borderWidth: 1,
    borderColor: c.border.default,
    ...Platform.select({
      ios: {
        shadowColor: c.text.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  floatingCard: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: c.background.card,
    borderWidth: 1,
    borderColor: c.border.default,
    ...Platform.select({
      ios: {
        shadowColor: c.text.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
      default: {},
    }),
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: c.text.primary,
    paddingVertical: 0,
  },
  errorText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: c.status.errorText,
  },
  resultsCard: {
    maxHeight: 240,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border.default,
    backgroundColor: c.background.card,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: c.text.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  resultsList: {
    flexGrow: 0,
  },
  hitRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border.default,
  },
  hitText: {
    flex: 1,
    gap: 2,
  },
  hitTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.text.primary,
  },
  hitSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: c.text.secondary,
  },
  emptyResults: {
    padding: 16,
    alignItems: "center",
  },
  emptyText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: c.text.secondary,
    textAlign: "center",
  },
  addressCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: c.background.card,
    borderWidth: 1,
    borderColor: c.border.default,
    ...Platform.select({
      ios: {
        shadowColor: c.text.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
      default: {},
    }),
  },
  addressPreview: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: c.text.primary,
  },
  confirmBtn: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.brand.primary,
    ...Platform.select({
      ios: {
        shadowColor: c.text.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  confirmBtnDisabled: {
    opacity: 0.45,
  },
  confirmBtnPressed: {
    opacity: 0.92,
  },
  confirmLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    color: c.text.onPrimary,
  },
});
