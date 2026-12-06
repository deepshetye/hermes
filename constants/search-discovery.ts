import type MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { lightColors as c } from '@/constants/theme';

export type DiscoveryIcon = keyof typeof MaterialIcons.glyphMap;

export const TRUST_STRIP_ITEMS: {
  id: string;
  label: string;
  icon: DiscoveryIcon;
}[] = [
  { id: "verified", label: "Verified hosts", icon: "verified-user" },
  { id: "insured", label: "Insured trips", icon: "shield" },
  { id: "support", label: "24/7 support", icon: "headset-mic" },
  { id: "secure", label: "Secure payments", icon: "lock" },
  { id: "cancel", label: "Easy cancellation", icon: "event-busy" },
];

export const HOST_PERK_BANNERS: {
  id: string;
  title: string;
  subtitle: string;
  icon: DiscoveryIcon;
  accent: string;
}[] = [
  {
    id: "earnings",
    title: "Earn on idle vehicles",
    subtitle: "List when you're not driving. Set your own prices & availability.",
    icon: "payments",
    accent: c.brand.primaryLight,
  },
  {
    id: "insurance",
    title: "Insurance-backed hosting",
    subtitle: "Trip protection and verified renter checks on every booking.",
    icon: "security",
    accent: c.status.infoBg,
  },
  {
    id: "flexible",
    title: "Flexible calendar",
    subtitle: "Block dates anytime. Pause listing in one tap from your dashboard.",
    icon: "calendar-month",
    accent: c.brand.accentLight,
  },
  {
    id: "payouts",
    title: "Fast weekly payouts",
    subtitle: "Track earnings live and withdraw to your bank every week.",
    icon: "account-balance-wallet",
    accent: c.ui.tabHighlight,
  },
];

export const WHY_PRODUX_ITEMS: {
  id: string;
  title: string;
  description: string;
  icon: DiscoveryIcon;
}[] = [
  {
    id: "local",
    title: "Hyperlocal inventory",
    description: "Pick up from verified hosts within minutes of your location.",
    icon: "near-me",
  },
  {
    id: "transparent",
    title: "Transparent pricing",
    description: "See daily rates, deposits, and km limits before you book.",
    icon: "receipt-long",
  },
  {
    id: "quality",
    title: "Quality-checked vehicles",
    description: "Photos, ratings, and host response stats on every listing.",
    icon: "fact-check",
  },
  {
    id: "community",
    title: "Built for your city",
    description: "From weekend getaways to daily commutes — rentals that fit real life.",
    icon: "groups",
  },
];
