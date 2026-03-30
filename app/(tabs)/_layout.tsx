import { Tabs } from 'expo-router';
import type { JSX, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Home, Zap, Users, Trophy, UserCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, TYPOGRAPHY } from '@/constants/tokens';
import { useAppTabBadges } from '@/hooks/useAppTabBadges';
import type { AppTabBadge, AppTabBadgeKey } from '@/store/appTabBadgeStore';

type TabIconProps = {
  color: string;
  size: number;
};

function HomeIcon({ color, size }: TabIconProps) {
  return <Home color={color} size={size} strokeWidth={1.5} />;
}
function ChallengesIcon({ color, size }: TabIconProps) {
  return <Zap color={color} size={size} strokeWidth={1.5} />;
}
function HubIcon({ color, size }: TabIconProps) {
  return <Users color={color} size={size} strokeWidth={1.5} />;
}
function RanksIcon({ color, size }: TabIconProps) {
  return <Trophy color={color} size={size} strokeWidth={1.5} />;
}
function MeIcon({ color, size }: TabIconProps) {
  return <UserCircle color={color} size={size} strokeWidth={1.5} />;
}

function formatBadgeCount(count: number) {
  return count > 99 ? '99+' : String(count);
}

function TabIconBadge({ badge, children }: { badge: AppTabBadge | null; children: ReactNode }) {
  const count = Math.max(0, Math.floor(badge?.count ?? 0));
  const showCount = count > 0;
  const showDot = !showCount && !!badge?.dot;

  return (
    <View style={styles.iconBadgeWrap}>
      {children}
      {showCount ? (
        <View style={[styles.iconBadge, styles.iconBadgeCount]}>
          <Text style={styles.iconBadgeText}>{formatBadgeCount(count)}</Text>
        </View>
      ) : null}
      {showDot ? <View style={[styles.iconBadge, styles.iconBadgeDot]} /> : null}
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { badges } = useAppTabBadges();

  function withTabBadge(
    IconComponent: ({ color, size }: TabIconProps) => JSX.Element,
    tab: AppTabBadgeKey,
  ) {
    return ({ color, size }: TabIconProps) => (
      <TabIconBadge badge={badges[tab]}>
        <IconComponent color={color} size={size} />
      </TabIconBadge>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [styles.tabBar, { paddingBottom: insets.bottom, height: 56 + insets.bottom }],
        tabBarActiveTintColor: COLORS.brand.gold,
        tabBarInactiveTintColor: COLORS.text.muted,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIconStyle: styles.tabIcon,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: HomeIcon,
        }}
      />
      <Tabs.Screen
        name="challenges/index"
        options={{
          title: 'Challenges',
          tabBarIcon: withTabBadge(ChallengesIcon, 'challenges'),
        }}
      />
      <Tabs.Screen
        name="hub/index"
        options={{
          title: 'Hub',
          tabBarIcon: withTabBadge(HubIcon, 'hub'),
        }}
      />
      <Tabs.Screen
        name="hub/[id]/index"
        options={{
          href: null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="hub/[id]/[tab]"
        options={{
          href: null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="ranks"
        options={{
          title: 'Ranks',
          tabBarIcon: withTabBadge(RanksIcon, 'ranks'),
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: 'Me',
          tabBarIcon: withTabBadge(MeIcon, 'me'),
        }}
      />
      <Tabs.Screen
        name="verify-email"
        options={{
          href: null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="challenges/create/step1"
        options={{
          href: null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="challenges/create/step2"
        options={{
          href: null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="challenges/create/step3"
        options={{
          href: null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="challenges/join"
        options={{
          href: null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="security"
        options={{
          href: null,
          headerShown: false,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.bg.secondary,
    borderTopColor: COLORS.border.default,
    borderTopWidth: 1,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
    marginBottom: 2,
  },
  tabIcon: {
    marginTop: 4,
  },
  iconBadgeWrap: {
    minWidth: 30,
    minHeight: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    position: 'absolute',
    top: -6,
    right: -14,
    borderWidth: 1,
    borderColor: COLORS.bg.secondary,
    backgroundColor: COLORS.brand.gold,
  },
  iconBadgeCount: {
    minWidth: 18,
    height: 18,
    borderRadius: RADIUS.full,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeDot: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.full,
  },
  iconBadgeText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    lineHeight: 12,
  },
});
