import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  MediumProductCard,
  selfDriveCarToMediumProductCard,
} from "@/components/ProductCard/Medium";
import { DateTimeFieldRow, LocationFieldRow } from "@/components/tabs/search-service-forms";
import { FontFamily } from "@/constants/fonts";
import { CAR_BODY_TYPE_LABELS, type CarBodyTypeLabel, type RentalVehicleKind } from "@/constants/vehicle-taxonomy";
import { lightColors as c, searchScreen as C } from "@/constants/theme";
import { useSelfDriveListings } from "@/hooks/use-self-drive-listings";
import { pickLocation } from "@/lib/location-picker-bridge";
import type { MarketplaceVehicle } from "@/lib/marketplace-vehicle";

type SortBy = "rating" | "price" | "distance";
type RentalPlan = "daily" | "weekly" | "monthly";
type KmPlan = "any" | "unlimited" | "upto150" | "upto300" | "above300";
type DistanceFilter = "any" | "5" | "15" | "25" | "35" | "45";
type VehicleCategory = "Bike" | "Scooty" | "Car";
type FuelType = "Electric" | "Petrol" | "Diesel" | "CNG";
type CarBodyType = CarBodyTypeLabel;
type TransmissionType = "Manual" | "Automatic";
type SeatType = 5 | 7;

type SelfDriveFilters = {
  sortBy: SortBy;
  rentalPlan: RentalPlan;
  kmPlan: KmPlan;
  distance: DistanceFilter;
  maxPrice: number | null;
  vehicleCategories: VehicleCategory[];
  fuelTypes: FuelType[];
  carBodyTypes: CarBodyType[];
  transmissions: TransmissionType[];
  seatTypes: SeatType[];
  yearMin: number;
  yearMax: number;
  doorstepOnly: boolean;
  fastagOnly: boolean;
};

const DEFAULT_FILTERS: SelfDriveFilters = {
  sortBy: "rating",
  rentalPlan: "daily",
  kmPlan: "any",
  distance: "any",
  maxPrice: null,
  vehicleCategories: [],
  fuelTypes: [],
  carBodyTypes: [],
  transmissions: [],
  seatTypes: [],
  yearMin: 2000,
  yearMax: 2026,
  doorstepOnly: false,
  fastagOnly: false,
};

const SORT_OPTIONS: { id: SortBy; label: string }[] = [
  { id: "rating", label: "Rating" },
  { id: "price", label: "Price" },
  { id: "distance", label: "Distance" },
];

const PLAN_OPTIONS: { id: RentalPlan; label: string }[] = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
];

const KM_PLAN_OPTIONS: { id: KmPlan; label: string }[] = [
  { id: "any", label: "Any KMs" },
  { id: "unlimited", label: "Unlimited KMs" },
  { id: "upto150", label: "0-150/day" },
  { id: "upto300", label: "151-300/day" },
  { id: "above300", label: "300+/day" },
];

const DISTANCE_OPTIONS: { id: DistanceFilter; label: string }[] = [
  { id: "any", label: "Any" },
  { id: "5", label: "Within 5 km" },
  { id: "15", label: "Within 15 km" },
  { id: "25", label: "Within 25 km" },
  { id: "35", label: "Within 35 km" },
  { id: "45", label: "Within 45 km" },
];

const PRICE_OPTIONS: { id: number | null; label: string }[] = [
  { id: null, label: "Any price" },
  { id: 1000, label: "Up to ₹1000" },
  { id: 1500, label: "Up to ₹1500" },
  { id: 2000, label: "Up to ₹2000" },
  { id: 2500, label: "Up to ₹2500" },
  { id: 3500, label: "Up to ₹3500" },
];

const VEHICLE_OPTIONS: VehicleCategory[] = ["Bike", "Scooty", "Car"];
const FUEL_OPTIONS: FuelType[] = ["Electric", "Petrol", "Diesel", "CNG"];
const CAR_TYPE_OPTIONS: CarBodyType[] = [...CAR_BODY_TYPE_LABELS];
const TRANSMISSION_OPTIONS: TransmissionType[] = ["Manual", "Automatic"];
const SEAT_OPTIONS: SeatType[] = [5, 7];
const YEAR_MIN_OPTIONS = [2000, 2010, 2015, 2020, 2022];
const YEAR_MAX_OPTIONS = [2022, 2023, 2024, 2025, 2026];

export type SelfDriveSearchCriteria = {
  location: string;
  startAt: Date;
  endAt: Date;
  doorstep: boolean;
  vehicleKind?: RentalVehicleKind;
};

function filtersForVehicleKind(
  vehicleKind?: RentalVehicleKind,
): Pick<SelfDriveFilters, "vehicleCategories"> {
  if (vehicleKind === "bike") {
    return { vehicleCategories: ["Bike", "Scooty"] };
  }
  if (vehicleKind === "car") {
    return { vehicleCategories: ["Car"] };
  }
  return { vehicleCategories: [] };
}

function fmtDay(d: Date) {
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short" });
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function fmtDateRange(startAt: Date, endAt: Date) {
  if (fmtDay(startAt) === fmtDay(endAt)) {
    return `${fmtDay(startAt)} · ${fmtTime(startAt)} - ${fmtTime(endAt)}`;
  }
  return `${fmtDay(startAt)} · ${fmtTime(startAt)} - ${fmtDay(endAt)} · ${fmtTime(endAt)}`;
}

function fmtDuration(startAt: Date, endAt: Date) {
  const ms = Math.max(0, endAt.getTime() - startAt.getTime());
  const hours = ms / 3_600_000;
  if (hours < 24) {
    const rounded = Math.max(1, Math.round(hours));
    return `${rounded} hour${rounded === 1 ? "" : "s"}`;
  }
  const days = Math.ceil(ms / 86_400_000);
  return `${days} day${days === 1 ? "" : "s"}`;
}

function yearFilterActive(filters: SelfDriveFilters) {
  return (
    filters.yearMin !== DEFAULT_FILTERS.yearMin ||
    filters.yearMax !== DEFAULT_FILTERS.yearMax
  );
}

function FilterToggleRow({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.filterRow} onPress={onPress}>
      <Text style={styles.filterRowLabel}>{label}</Text>
      <MaterialIcons
        name={active ? "check-box" : "check-box-outline-blank"}
        size={22}
        color={active ? C.textMain : C.textSubtle}
      />
    </Pressable>
  );
}

function FilterSection({ title }: { title: string }) {
  return <Text style={styles.filterSectionTitle}>{title}</Text>;
}

function SelectChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={[styles.filterPill, active && styles.filterPillActive]} onPress={onPress}>
      <Text style={[styles.filterPillLabel, active && styles.filterPillLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function SelfDriveEditSearchModal({
  visible,
  initial,
  onClose,
  onApply,
}: {
  visible: boolean;
  initial: SelfDriveSearchCriteria;
  onClose: () => void;
  onApply: (next: SelfDriveSearchCriteria) => void;
}) {
  const [draftLocation, setDraftLocation] = useState(initial.location);
  const [draftStart, setDraftStart] = useState(initial.startAt);
  const [draftEnd, setDraftEnd] = useState(initial.endAt);
  const [draftDoorstep, setDraftDoorstep] = useState(initial.doorstep);

  useEffect(() => {
    if (!visible) return;
    setDraftLocation(initial.location);
    setDraftStart(initial.startAt);
    setDraftEnd(initial.endAt);
    setDraftDoorstep(initial.doorstep);
  }, [initial.doorstep, initial.endAt, initial.location, initial.startAt, visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.editModalSheet}>
          <View style={styles.grab} />
          <Text style={styles.filterModalTitle}>Edit search</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            <LocationFieldRow
              label="Pickup location"
              value={draftLocation}
              placeholder="Select location"
              onPress={async () => {
                const v = await pickLocation();
                if (v) setDraftLocation(v.label);
              }}
            />
            <View style={styles.editDivider} />
            <DateTimeFieldRow label="Start date & time" value={draftStart} onChange={setDraftStart} />
            <View style={styles.editDivider} />
            <DateTimeFieldRow label="End date & time" value={draftEnd} onChange={setDraftEnd} />
            <View style={styles.editDivider} />
            <Pressable
              style={styles.doorstepRow}
              onPress={() => setDraftDoorstep((s) => !s)}
            >
              <Text style={styles.doorstepLabel}>Doorstep delivery & pickup</Text>
              <MaterialIcons
                name={draftDoorstep ? "check-box" : "check-box-outline-blank"}
                size={22}
                color={draftDoorstep ? C.textMain : C.textSubtle}
              />
            </Pressable>
          </ScrollView>
          <View style={styles.filterModalActions}>
            <Pressable style={styles.filterGhostBtn} onPress={onClose}>
              <Text style={styles.filterGhostLabel}>Cancel</Text>
            </Pressable>
            <Pressable
              style={styles.filterApplyBtn}
              onPress={() => {
                if (!draftLocation.trim()) return;
                onApply({
                  location: draftLocation.trim(),
                  startAt: draftStart,
                  endAt: draftEnd,
                  doorstep: draftDoorstep,
                  vehicleKind: initial.vehicleKind,
                });
                onClose();
              }}
            >
              <Text style={styles.filterApplyLabel}>Apply</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function resultsTitle(vehicleKind: RentalVehicleKind | undefined, location: string) {
  if (location.trim()) return location.trim();
  if (vehicleKind === "bike") return "Self-drive bikes nearby";
  if (vehicleKind === "car") return "Self-drive cars nearby";
  return "Self-drive rentals nearby";
}

function resultsCountLabel(count: number, vehicleKind?: RentalVehicleKind) {
  if (vehicleKind === "bike") {
    return `${count} bike${count === 1 ? "" : "s"} found`;
  }
  if (vehicleKind === "car") {
    return `${count} car${count === 1 ? "" : "s"} found`;
  }
  return `${count} vehicle${count === 1 ? "" : "s"} found`;
}

function emptyResultsLabel(vehicleKind?: RentalVehicleKind) {
  if (vehicleKind === "bike") return "No bikes match these filters";
  if (vehicleKind === "car") return "No cars match these filters";
  return "No vehicles match these filters";
}

export function SelfDriveResultsScreen({ initial }: { initial: SelfDriveSearchCriteria }) {
  const insets = useSafeAreaInsets();
  const [criteria, setCriteria] = useState(initial);
  const { cars } = useSelfDriveListings({ vehicleKind: criteria.vehicleKind });
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<SelfDriveFilters>(() => ({
    ...DEFAULT_FILTERS,
    ...filtersForVehicleKind(initial.vehicleKind),
    doorstepOnly: initial.doorstep,
  }));
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [editSearchOpen, setEditSearchOpen] = useState(false);

  useEffect(() => {
    setCriteria(initial);
    setFilters((prev) => ({
      ...prev,
      ...filtersForVehicleKind(initial.vehicleKind),
      doorstepOnly: initial.doorstep,
    }));
  }, [
    initial.doorstep,
    initial.endAt,
    initial.location,
    initial.startAt,
    initial.vehicleKind,
  ]);

  const toggleMultiSelect = <T,>(current: T[], value: T) => {
    if (current.includes(value)) return current.filter((item) => item !== value);
    return [...current, value];
  };

  const priceByPlan = (car: MarketplaceVehicle, plan: RentalPlan) => {
    if (plan === "weekly") return Math.round(car.pricePerDay * 7 * 0.95);
    if (plan === "monthly") return Math.round(car.pricePerDay * 30 * 0.9);
    return car.pricePerDay;
  };

  const filteredCars = useMemo(() => {
    const matches = cars.filter((c) => {
      if (filters.doorstepOnly && !c.deliveryAvailable) return false;
      if (filters.fastagOnly && !c.fastagIncluded) return false;

      if (filters.distance !== "any" && c.distanceKm > Number(filters.distance)) return false;

      if (filters.maxPrice !== null && c.pricePerDay > filters.maxPrice) return false;

      if (filters.kmPlan === "unlimited" && c.freeKmPerDay < 500) return false;
      if (filters.kmPlan === "upto150" && c.freeKmPerDay > 150) return false;
      if (filters.kmPlan === "upto300" && (c.freeKmPerDay < 151 || c.freeKmPerDay > 300)) return false;
      if (filters.kmPlan === "above300" && c.freeKmPerDay <= 300) return false;

      if (filters.vehicleCategories.length > 0 && !filters.vehicleCategories.includes(c.category)) return false;
      if (filters.fuelTypes.length > 0 && !filters.fuelTypes.includes(c.fuel)) return false;
      if (filters.transmissions.length > 0 && !filters.transmissions.includes(c.transmission)) return false;
      if (filters.seatTypes.length > 0 && !filters.seatTypes.includes(c.seats as SeatType)) return false;

      if (
        yearFilterActive(filters) &&
        (c.year < filters.yearMin || c.year > filters.yearMax)
      ) {
        return false;
      }

      if (filters.carBodyTypes.length > 0) {
        if (c.category !== "Car") return false;
        if (!filters.carBodyTypes.includes(c.type as CarBodyType)) return false;
      }

      return true;
    });

    matches.sort((a, b) => {
      if (filters.sortBy === "price") {
        return priceByPlan(a, filters.rentalPlan) - priceByPlan(b, filters.rentalPlan);
      }
      if (filters.sortBy === "distance") return a.distanceKm - b.distanceKm;
      return b.rating - a.rating;
    });

    return matches;
  }, [cars, filters]);

  const kindDefaultCategories = filtersForVehicleKind(criteria.vehicleKind)
    .vehicleCategories;
  const vehicleCategoriesActive =
    filters.vehicleCategories.length > 0 &&
    (filters.vehicleCategories.length !== kindDefaultCategories.length ||
      kindDefaultCategories.some((c) => !filters.vehicleCategories.includes(c)));

  const activeCount =
    Number(filters.sortBy !== DEFAULT_FILTERS.sortBy) +
    Number(filters.rentalPlan !== DEFAULT_FILTERS.rentalPlan) +
    Number(filters.kmPlan !== DEFAULT_FILTERS.kmPlan) +
    Number(filters.distance !== DEFAULT_FILTERS.distance) +
    Number(filters.maxPrice !== DEFAULT_FILTERS.maxPrice) +
    Number(vehicleCategoriesActive) +
    Number(filters.fuelTypes.length > 0) +
    Number(filters.carBodyTypes.length > 0) +
    Number(filters.transmissions.length > 0) +
    Number(filters.seatTypes.length > 0) +
    Number(yearFilterActive(filters)) +
    Number(filters.doorstepOnly || filters.fastagOnly);

  const sortLabel = SORT_OPTIONS.find((s) => s.id === filters.sortBy)?.label ?? "Rating";

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom + 8 }]}>
      <View style={[styles.headerWrap, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerPill}>
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            style={styles.backBtn}
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/(app)/(tabs)/home");
            }}
          >
            <MaterialIcons name="chevron-left" size={30} color={C.textMain} />
          </Pressable>
          <Pressable
            style={styles.headerTextWrap}
            onPress={() => {
              void Haptics.selectionAsync();
              setEditSearchOpen(true);
            }}
          >
            <Text style={styles.headerLine1} numberOfLines={1}>
              {resultsTitle(criteria.vehicleKind, criteria.location)}
            </Text>
            <Text style={styles.headerLine2} numberOfLines={1}>
              {fmtDateRange(criteria.startAt, criteria.endAt)} · {fmtDuration(criteria.startAt, criteria.endAt)}
              {criteria.doorstep ? " · Doorstep delivery" : ""}
            </Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filteredCars}
        style={{ flex: 1 }}
        contentContainerStyle={styles.listContent}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const { type, item: cardItem } = selfDriveCarToMediumProductCard(item);
          return (
            <MediumProductCard
              type={type}
              item={cardItem}
              onPress={() => {
                router.push({
                  pathname: "/(app)/self-drive-car",
                  params: {
                    carId: item.id,
                    startAt: criteria.startAt.toISOString(),
                    endAt: criteria.endAt.toISOString(),
                  },
                });
              }}
            />
          );
        }}
        ListHeaderComponent={
          <View style={styles.filterHeaderWrap}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterPillRow}>
              <Pressable
                key="filters"
                style={styles.filterPill}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setFilterModalOpen(true);
                }}
              >
                <MaterialIcons name="tune" size={16} color={C.textMain} />
                <Text style={styles.filterPillLabel}>
                  Filters{activeCount > 0 ? ` (${activeCount})` : ""}
                </Text>
              </Pressable>
              <View key="sort" style={styles.filterPill}>
                <Text style={styles.filterPillLabel}>Sort: {sortLabel}</Text>
              </View>
              <View key="distance" style={styles.filterPill}>
                <Text style={styles.filterPillLabel}>
                  {filters.distance === "any" ? "Distance: Any" : `Distance: ≤${filters.distance}km`}
                </Text>
              </View>
              <View key="price" style={styles.filterPill}>
                <Text style={styles.filterPillLabel}>
                  {filters.maxPrice === null ? "Price: Any" : `Price: ≤₹${filters.maxPrice}`}
                </Text>
              </View>
            </ScrollView>
            <Text style={styles.resultCount}>
              {resultsCountLabel(filteredCars.length, criteria.vehicleKind)}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyResults}>
            <MaterialIcons name="search-off" size={36} color={C.textSubtle} />
            <Text style={styles.emptyResultsTitle}>
              {emptyResultsLabel(criteria.vehicleKind)}
            </Text>
            <Pressable
              style={styles.resetBtn}
              onPress={() => setFilters(DEFAULT_FILTERS)}
            >
              <Text style={styles.resetBtnLabel}>Clear filters</Text>
            </Pressable>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 650);
            }}
          />
        }
      />

      <SelfDriveEditSearchModal
        visible={editSearchOpen}
        initial={criteria}
        onClose={() => setEditSearchOpen(false)}
        onApply={setCriteria}
      />

      <Modal
        visible={filterModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setFilterModalOpen(false)} />
          <View style={styles.filterModalSheet}>
            <View style={styles.grab} />
            <Text style={styles.filterModalTitle}>Filter cars</Text>

            <ScrollView showsVerticalScrollIndicator={false}>
              <FilterSection title="Sort by" />
              <View style={styles.quickPillWrap}>
                {SORT_OPTIONS.map((option) => (
                  <SelectChip
                    key={option.id}
                    label={option.label}
                    active={filters.sortBy === option.id}
                    onPress={() => setFilters((prev) => ({ ...prev, sortBy: option.id }))}
                  />
                ))}
              </View>

              <FilterSection title="Daily, weekly, monthly" />
              <View style={styles.quickPillWrap}>
                {PLAN_OPTIONS.map((option) => (
                  <SelectChip
                    key={option.id}
                    label={option.label}
                    active={filters.rentalPlan === option.id}
                    onPress={() => setFilters((prev) => ({ ...prev, rentalPlan: option.id }))}
                  />
                ))}
              </View>

              <FilterSection title="Unlimited KMs, KM brackets" />
              <View style={styles.quickPillWrap}>
                {KM_PLAN_OPTIONS.map((option) => (
                  <SelectChip
                    key={option.id}
                    label={option.label}
                    active={filters.kmPlan === option.id}
                    onPress={() => setFilters((prev) => ({ ...prev, kmPlan: option.id }))}
                  />
                ))}
              </View>

              <FilterSection title="Distance (5-45 km and any)" />
              <View style={styles.quickPillWrap}>
                {DISTANCE_OPTIONS.map((option) => (
                  <SelectChip
                    key={option.id}
                    label={option.label}
                    active={filters.distance === option.id}
                    onPress={() => setFilters((prev) => ({ ...prev, distance: option.id }))}
                  />
                ))}
              </View>

              <FilterSection title="Price (based on price/day)" />
              <View style={styles.quickPillWrap}>
                {PRICE_OPTIONS.map((option) => (
                  <SelectChip
                    key={option.label}
                    label={option.label}
                    active={filters.maxPrice === option.id}
                    onPress={() => setFilters((prev) => ({ ...prev, maxPrice: option.id }))}
                  />
                ))}
              </View>

              <FilterSection title="Vehicle category" />
              <View style={styles.quickPillWrap}>
                {VEHICLE_OPTIONS.map((option) => (
                  <SelectChip
                    key={option}
                    label={option}
                    active={filters.vehicleCategories.includes(option)}
                    onPress={() =>
                      setFilters((prev) => ({
                        ...prev,
                        vehicleCategories: toggleMultiSelect(prev.vehicleCategories, option),
                      }))
                    }
                  />
                ))}
              </View>

              <FilterSection title="Fuel type" />
              <View style={styles.quickPillWrap}>
                {FUEL_OPTIONS.map((option) => (
                  <SelectChip
                    key={option}
                    label={option}
                    active={filters.fuelTypes.includes(option)}
                    onPress={() =>
                      setFilters((prev) => ({
                        ...prev,
                        fuelTypes: toggleMultiSelect(prev.fuelTypes, option),
                      }))
                    }
                  />
                ))}
              </View>

              <FilterSection title="Car body type" />
              <View style={styles.quickPillWrap}>
                {CAR_TYPE_OPTIONS.map((option) => (
                  <SelectChip
                    key={option}
                    label={option}
                    active={filters.carBodyTypes.includes(option)}
                    onPress={() =>
                      setFilters((prev) => ({
                        ...prev,
                        carBodyTypes: toggleMultiSelect(prev.carBodyTypes, option),
                      }))
                    }
                  />
                ))}
              </View>

              <FilterSection title="Transmission" />
              <View style={styles.quickPillWrap}>
                {TRANSMISSION_OPTIONS.map((option) => (
                  <SelectChip
                    key={option}
                    label={option}
                    active={filters.transmissions.includes(option)}
                    onPress={() =>
                      setFilters((prev) => ({
                        ...prev,
                        transmissions: toggleMultiSelect(prev.transmissions, option),
                      }))
                    }
                  />
                ))}
              </View>

              <FilterSection title="Seats" />
              <View style={styles.quickPillWrap}>
                {SEAT_OPTIONS.map((option) => (
                  <SelectChip
                    key={option}
                    label={`${option} Seater`}
                    active={filters.seatTypes.includes(option)}
                    onPress={() =>
                      setFilters((prev) => ({
                        ...prev,
                        seatTypes: toggleMultiSelect(prev.seatTypes, option),
                      }))
                    }
                  />
                ))}
              </View>

              <FilterSection title="Model year" />
              <Text style={styles.filterSubLabel}>Minimum year</Text>
              <View style={styles.quickPillWrap}>
                {YEAR_MIN_OPTIONS.map((option) => (
                  <SelectChip
                    key={option}
                    label={`${option}`}
                    active={filters.yearMin === option}
                    onPress={() =>
                      setFilters((prev) => ({
                        ...prev,
                        yearMin: Math.min(option, prev.yearMax),
                      }))
                    }
                  />
                ))}
              </View>
              <Text style={styles.filterSubLabel}>Maximum year</Text>
              <View style={styles.quickPillWrap}>
                {YEAR_MAX_OPTIONS.map((option) => (
                  <SelectChip
                    key={option}
                    label={`${option}`}
                    active={filters.yearMax === option}
                    onPress={() =>
                      setFilters((prev) => ({
                        ...prev,
                        yearMax: Math.max(option, prev.yearMin),
                      }))
                    }
                  />
                ))}
              </View>

              <FilterToggleRow
                label="Door step delivery and pickup"
                active={filters.doorstepOnly}
                onPress={() => setFilters((prev) => ({ ...prev, doorstepOnly: !prev.doorstepOnly }))}
              />
              <FilterToggleRow
                label="Add-on: Active FASTag"
                active={filters.fastagOnly}
                onPress={() => setFilters((prev) => ({ ...prev, fastagOnly: !prev.fastagOnly }))}
              />
            </ScrollView>

            <View style={styles.filterModalActions}>
              <Pressable
                style={styles.filterGhostBtn}
                onPress={() => setFilters(DEFAULT_FILTERS)}
              >
                <Text style={styles.filterGhostLabel}>Reset</Text>
              </Pressable>
              <Pressable
                style={styles.filterApplyBtn}
                onPress={() => setFilterModalOpen(false)}
              >
                <Text style={styles.filterApplyLabel}>Show {filteredCars.length}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.canvas },
  headerWrap: { paddingHorizontal: 16, paddingBottom: 6 },
  headerPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.bg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.cardBorder,
    paddingLeft: 4,
    paddingRight: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTextWrap: { flex: 1, minWidth: 0, paddingLeft: 4 },
  headerLine1: { fontFamily: FontFamily.bold, fontSize: 15, color: C.textMain },
  headerLine2: { marginTop: 2, fontFamily: FontFamily.medium, fontSize: 12, color: C.textSecondary },
  listContent: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 30 },
  filterHeaderWrap: { marginBottom: 12, gap: 8 },
  filterPillRow: { gap: 8 },
  filterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterPillActive: {
    backgroundColor: C.tabSlime,
    borderColor: c.border.strong,
  },
  filterPillLabel: { fontFamily: FontFamily.medium, fontSize: 12, color: C.textSecondary },
  filterPillLabelActive: { fontFamily: FontFamily.semiBold, color: C.textMain },
  resultCount: { fontFamily: FontFamily.medium, fontSize: 12, color: C.textSecondary, paddingHorizontal: 2 },
  emptyResults: { alignItems: "center", justifyContent: "center", paddingVertical: 34, gap: 8 },
  emptyResultsTitle: { fontFamily: FontFamily.semiBold, fontSize: 14, color: C.textSecondary },
  resetBtn: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 999,
    backgroundColor: C.bg,
  },
  resetBtnLabel: { fontFamily: FontFamily.medium, fontSize: 12, color: C.textMain },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: c.background.overlay },
  modalSheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    maxHeight: "86%",
  },
  grab: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: c.ui.modalGrab, marginBottom: 12 },
  modalTitle: { fontFamily: FontFamily.bold, fontSize: 21, color: C.textMain },
  modalSpecs: { marginTop: 4, fontFamily: FontFamily.medium, fontSize: 13, color: C.textSecondary },
  metricGrid: {
    marginTop: 14,
    flexDirection: "row",
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 14,
    overflow: "hidden",
  },
  metricItem: { flex: 1, paddingVertical: 12, alignItems: "center", borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: C.cardBorder },
  metricValue: { fontFamily: FontFamily.bold, fontSize: 18, color: C.textMain },
  metricLabel: { marginTop: 2, fontFamily: FontFamily.medium, fontSize: 11, color: C.textSecondary },
  modalScroll: { marginTop: 14 },
  section: { marginBottom: 14 },
  sectionTitle: { fontFamily: FontFamily.semiBold, fontSize: 13, color: C.textMain, marginBottom: 6 },
  sectionLine: { fontFamily: FontFamily.medium, fontSize: 13, lineHeight: 19, color: C.textSecondary },
  requestBtn: { height: 52, borderRadius: 14, backgroundColor: C.buttonSurface, alignItems: "center", justifyContent: "center", marginTop: 8 },
  requestBtnLabel: { fontFamily: FontFamily.semiBold, fontSize: 16, color: C.textMain },
  filterModalSheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    maxHeight: "82%",
  },
  filterModalTitle: { fontFamily: FontFamily.bold, fontSize: 20, color: C.textMain, marginBottom: 10 },
  filterSectionTitle: { fontFamily: FontFamily.semiBold, fontSize: 13, color: C.textSecondary, marginTop: 12, marginBottom: 8 },
  filterSubLabel: { fontFamily: FontFamily.medium, fontSize: 12, color: C.textSubtle, marginBottom: 6, marginTop: 6 },
  quickPillWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.cardBorder,
  },
  filterRowLabel: { fontFamily: FontFamily.medium, fontSize: 14, color: C.textMain },
  filterModalActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  filterGhostBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 12,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  filterGhostLabel: { fontFamily: FontFamily.semiBold, fontSize: 14, color: C.textSecondary },
  filterApplyBtn: {
    flex: 1.2,
    borderRadius: 12,
    height: 48,
    backgroundColor: C.buttonSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  filterApplyLabel: { fontFamily: FontFamily.semiBold, fontSize: 15, color: C.textMain },
  editModalSheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    maxHeight: "86%",
  },
  editDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.cardBorder,
    marginHorizontal: 10,
    opacity: 0.85,
  },
  doorstepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  doorstepLabel: { fontFamily: FontFamily.medium, fontSize: 15, color: C.textMain },
});
