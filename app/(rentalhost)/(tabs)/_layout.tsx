import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Tabs } from "expo-router";
import { type ComponentProps } from "react";
import { StyleSheet } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import { FontFamily } from "@/constants/fonts";
import { useTheme } from "@/constants/theme";

export default function HostTabLayout() {
  const { theme } = useTheme();
  const c = theme.colors;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.ui.tabBarActive,
        tabBarInactiveTintColor: c.ui.tabBarInactive,
        headerShown: false,
        // expo-router vendors its own (RN 0.88 ColorValue) tab-button prop types;
        // HapticTab uses @react-navigation's — structurally identical, cast across the skew.
        tabBarButton: (props) => (
          <HapticTab {...(props as ComponentProps<typeof HapticTab>)} />
        ),
        tabBarLabelStyle: { fontFamily: FontFamily.medium, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: c.ui.tabBarBg,
          borderTopColor: c.border.default,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="dashboard" size={size ?? 24} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Bookings",
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="event-note" size={size ?? 24} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="vehicles"
        options={{
          title: "Vehicles",
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons
              name="directions-car"
              size={size ?? 24}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons
              name="manage-accounts"
              size={size ?? 24}
              color={color as string}
            />
          ),
        }}
      />
    </Tabs>
  );
}
