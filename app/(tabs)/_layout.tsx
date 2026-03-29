import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { Home, Zap, Users, Trophy, UserCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/tokens';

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

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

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
        name="challenges"
        options={{
          title: 'Challenges',
          tabBarIcon: ChallengesIcon,
        }}
      />
      <Tabs.Screen
        name="hub"
        options={{
          title: 'Hub',
          tabBarIcon: HubIcon,
        }}
      />
      <Tabs.Screen
        name="hub/[id]"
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
          tabBarIcon: RanksIcon,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: 'Me',
          tabBarIcon: MeIcon,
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
});
