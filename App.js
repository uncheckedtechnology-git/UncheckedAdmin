// App.js
import "react-native-gesture-handler";
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createDrawerNavigator } from "@react-navigation/drawer";
import { StatusBar } from "expo-status-bar";

// Components
import DrawerContent from "./src/components/DrawerContent";

// ── Dashboard ──────────────────────────────────────────────────────────────
import HomeScreen from "./src/screens/dashboard/HomeScreen";

// ── Users & Roles ──────────────────────────────────────────────────────────
import UserManagementPanel from "./src/screens/dashboard/UserManagementPanel";
import WaitlistManager from "./src/screens/dashboard/WaitlistManager";
import AdminRoleManager from "./src/screens/dashboard/AdminRoleManager";

// ── Onboarding ─────────────────────────────────────────────────────────────
import OnboardingManager from "./src/screens/dashboard/OnboardingManager";
import OnboardingUIConfig from "./src/screens/dashboard/OnboardingUIConfig";

// ── Profiles & Cards ───────────────────────────────────────────────────────
import ProfileCardConfig from "./src/screens/dashboard/ProfileCardConfig";
import ProfileVisibilityConfig from "./src/screens/dashboard/ProfileVisibilityConfig";
import DestinationCardsConfig from "./src/screens/dashboard/DestinationCardsConfig";

// ── Engagement ─────────────────────────────────────────────────────────────
import SwipeLimits from "./src/screens/dashboard/SwipeLimits";
import MonetizationConfig from "./src/screens/dashboard/MonetizationConfig";

// ── Content ────────────────────────────────────────────────────────────────
import ContentManager from "./src/screens/dashboard/ContentManager";
import ReelsConfig from "./src/screens/dashboard/ReelsConfig";

// ── Notifications ──────────────────────────────────────────────────────────
import PushNotificationManager from "./src/screens/dashboard/PushNotificationManager";

// ── Community ──────────────────────────────────────────────────────────────
import CommunityManager from "./src/screens/dashboard/CommunityManager";

// ── App Config ─────────────────────────────────────────────────────────────
import FeatureToggles from "./src/screens/dashboard/FeatureToggles";
import AuthConfig from "./src/screens/dashboard/AuthConfig";
import ThemeEditor from "./src/screens/dashboard/ThemeEditor";
import LanguageTone from "./src/screens/dashboard/LanguageTone";

// ── Moderation & Data ──────────────────────────────────────────────────────
import ModerationPanel from "./src/screens/dashboard/ModerationPanel";
import Analytics from "./src/screens/dashboard/Analytics";

const Drawer = createDrawerNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Drawer.Navigator
        drawerContent={(props) => <DrawerContent {...props} />}
        screenOptions={{
          headerStyle: { backgroundColor: "#1A1A2E" },
          headerTintColor: "#FFFFFF",
          headerTitleStyle: { fontWeight: "bold", fontSize: 16 },
          drawerStyle: { backgroundColor: "#1A1A2E", width: 280 },
          drawerActiveTintColor: "#E91E8C",
          drawerInactiveTintColor: "#CCCCCC",
          drawerActiveBackgroundColor: "#2A2A3E",
          drawerLabelStyle: { fontSize: 14, fontWeight: "500", marginLeft: -8 },
          drawerItemStyle: { borderRadius: 8, marginHorizontal: 8, marginVertical: 2 },
        }}
      >
        {/* ── Dashboard ── */}
        <Drawer.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: "Dashboard" }}
        />

        {/* ── Users & Roles ── */}
        <Drawer.Screen
          name="UserManagement"
          component={UserManagementPanel}
          options={{ title: "User Management" }}
        />
        <Drawer.Screen
          name="WaitlistManager"
          component={WaitlistManager}
          options={{ title: "Waitlist Manager" }}
        />
        <Drawer.Screen
          name="AdminRoleManager"
          component={AdminRoleManager}
          options={{ title: "Role Manager" }}
        />

        {/* ── Onboarding ── */}
        <Drawer.Screen
          name="OnboardingManager"
          component={OnboardingManager}
          options={{ title: "Onboarding Manager" }}
        />
        <Drawer.Screen
          name="OnboardingUIConfig"
          component={OnboardingUIConfig}
          options={{ title: "Onboarding UI Config" }}
        />

        {/* ── Profiles & Cards ── */}
        <Drawer.Screen
          name="ProfileCardConfig"
          component={ProfileCardConfig}
          options={{ title: "Profile Card Config" }}
        />
        <Drawer.Screen
          name="ProfileVisibilityConfig"
          component={ProfileVisibilityConfig}
          options={{ title: "Profile Visibility Config" }}
        />
        <Drawer.Screen
          name="DestinationCardsConfig"
          component={DestinationCardsConfig}
          options={{ title: "Destination Cards Config" }}
        />

        {/* ── Engagement ── */}
        <Drawer.Screen
          name="SwipeLimits"
          component={SwipeLimits}
          options={{ title: "Swipe Limits" }}
        />
        <Drawer.Screen
          name="MonetizationConfig"
          component={MonetizationConfig}
          options={{ title: "Monetization Config" }}
        />

        {/* ── Content ── */}
        <Drawer.Screen
          name="ContentManager"
          component={ContentManager}
          options={{ title: "Content Manager" }}
        />
        <Drawer.Screen
          name="ReelsConfig"
          component={ReelsConfig}
          options={{ title: "Reels Config" }}
        />

        {/* ── Notifications ── */}
        <Drawer.Screen
          name="PushNotificationConfig"
          component={PushNotificationManager}
          options={{ title: "Push Notifications" }}
        />

        {/* ── Community ── */}
        <Drawer.Screen
          name="CommunityManager"
          component={CommunityManager}
          options={{ title: "Community Manager" }}
        />

        {/* ── App Config ── */}
        <Drawer.Screen
          name="FeatureToggles"
          component={FeatureToggles}
          options={{ title: "Feature Toggles" }}
        />
        <Drawer.Screen
          name="AuthConfig"
          component={AuthConfig}
          options={{ title: "Auth Config" }}
        />
        <Drawer.Screen
          name="ThemeEditor"
          component={ThemeEditor}
          options={{ title: "Theme Editor" }}
        />
        <Drawer.Screen
          name="LanguageTone"
          component={LanguageTone}
          options={{ title: "Language & Tone" }}
        />

        {/* ── Moderation ── */}
        <Drawer.Screen
          name="ModerationPanel"
          component={ModerationPanel}
          options={{ title: "Moderation Panel" }}
        />

        {/* ── Data ── */}
        <Drawer.Screen
          name="Analytics"
          component={Analytics}
          options={{ title: "Analytics" }}
        />
      </Drawer.Navigator>
    </NavigationContainer>
  );
}