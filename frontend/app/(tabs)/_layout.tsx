import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { QuadrangularTheme, Texts } from '../../constants/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: QuadrangularTheme.purple,
        tabBarInactiveTintColor: QuadrangularTheme.text.disabled,
        tabBarStyle: {
          backgroundColor: QuadrangularTheme.background.secondary,
          borderTopColor: QuadrangularTheme.background.card,
          borderTopWidth: 1,
        },
        headerStyle: {
          backgroundColor: QuadrangularTheme.background.secondary,
        },
        headerTintColor: QuadrangularTheme.text.primary,
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Tabs.Screen
        name="planner"
        options={{
          title: Texts.nav.planner,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="list" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: Texts.nav.library,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="library" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: Texts.nav.profile,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}