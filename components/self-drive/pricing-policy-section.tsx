import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { type ComponentProps, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { FontFamily } from "@/constants/fonts";
import { searchScreen as C } from "@/constants/theme";
import {
  buildPricingTiers,
  buildSlabPackageRows,
} from "@/lib/self-drive-pricing-display";
import type { MarketplaceVehicle } from "@/lib/marketplace-vehicle";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

function SectionShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function PricingTierRow({
  icon,
  label,
  price,
  priceUnit,
  durationHint,
  kmPolicy,
  note,
  last,
}: {
  icon: IconName;
  label: string;
  price: string;
  priceUnit: string;
  durationHint: string;
  kmPolicy: string;
  note?: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.tierRow, !last && styles.tierRowBorder]}>
      <View style={styles.tierIconWrap}>
        <MaterialIcons name={icon} size={18} color={C.textMain} />
      </View>
      <View style={styles.tierContent}>
        <View style={styles.tierHead}>
          <Text style={styles.tierLabel}>{label}</Text>
          <View style={styles.tierPriceWrap}>
            <Text style={styles.tierPrice}>{price}</Text>
            <Text style={styles.tierPriceUnit}>{priceUnit}</Text>
          </View>
        </View>
        <Text style={styles.tierDuration}>{durationHint}</Text>
        <Text style={styles.tierKm}>{kmPolicy}</Text>
        {note ? <Text style={styles.tierNote}>{note}</Text> : null}
      </View>
    </View>
  );
}

function SlabPackageRow({
  durationLabel,
  price,
  kmPolicy,
  weekendNote,
  last,
}: {
  durationLabel: string;
  price: string;
  kmPolicy?: string;
  weekendNote?: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.slabRow, !last && styles.tierRowBorder]}>
      <View style={styles.tierIconWrap}>
        <MaterialIcons name="schedule" size={18} color={C.textMain} />
      </View>
      <View style={styles.tierContent}>
        <View style={styles.tierHead}>
          <Text style={styles.tierLabel}>{durationLabel}</Text>
          <Text style={styles.tierPrice}>{price}</Text>
        </View>
        {kmPolicy ? <Text style={styles.tierKm}>{kmPolicy}</Text> : null}
        {weekendNote ? <Text style={styles.tierNote}>{weekendNote}</Text> : null}
      </View>
    </View>
  );
}

export function PricingPolicySection({ car }: { car: MarketplaceVehicle }) {
  const tiers = buildPricingTiers(car);
  const slabs = buildSlabPackageRows(car.slabPackages);
  const hasSlabs = slabs.length > 0;

  return (
    <SectionShell title="Pricing & policy">
      {tiers.map((tier, i) => (
        <PricingTierRow
          key={tier.id}
          icon={tier.icon}
          label={tier.label}
          price={tier.price}
          priceUnit={tier.priceUnit}
          durationHint={tier.durationHint}
          kmPolicy={tier.kmPolicy}
          note={tier.note}
          last={!hasSlabs && i === tiers.length - 1}
        />
      ))}

      {hasSlabs ? (
        <View style={styles.slabGroup}>
          <Text style={styles.slabHeading}>Hourly packages</Text>
          <Text style={styles.slabLead}>
            Fixed-duration slabs when you need a bike or scooter for part of the day.
          </Text>
          {slabs.map((slab, i) => (
            <SlabPackageRow
              key={slab.id}
              durationLabel={slab.durationLabel}
              price={slab.price}
              kmPolicy={slab.kmPolicy}
              weekendNote={slab.weekendNote}
              last={i === slabs.length - 1}
            />
          ))}
        </View>
      ) : null}
    </SectionShell>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.bg,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: C.textMain,
    marginBottom: 4,
  },
  sectionBody: {
    gap: 0,
  },
  tierRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 12,
  },
  tierRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.cardBorder,
  },
  tierIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.uiSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  tierContent: {
    flex: 1,
    gap: 3,
  },
  tierHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  tierLabel: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 19,
    color: C.textMain,
  },
  tierPriceWrap: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 1,
  },
  tierPrice: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    lineHeight: 20,
    color: C.textMain,
  },
  tierPriceUnit: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    color: C.textSecondary,
  },
  tierDuration: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    color: C.textSecondary,
  },
  tierKm: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    color: C.textSubtle,
  },
  tierNote: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    lineHeight: 15,
    color: C.link,
  },
  slabGroup: {
    paddingTop: 4,
    paddingBottom: 4,
  },
  slabHeading: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: C.textMain,
    marginTop: 4,
    marginBottom: 2,
  },
  slabLead: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    color: C.textSubtle,
    marginBottom: 4,
  },
  slabRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 11,
  },
});
