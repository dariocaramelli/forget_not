import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useTheme } from 'react-native-paper';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

function icon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <MaterialCommunityIcons name={name} color={typeof color === 'string' ? color : undefined} size={size} />;
  };
}

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarStyle: { backgroundColor: theme.colors.elevation.level2 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Trips', tabBarIcon: icon('bag-personal-outline') }} />
      <Tabs.Screen name="library" options={{ title: 'Library', tabBarIcon: icon('format-list-group') }} />
      <Tabs.Screen name="shopping" options={{ title: 'To buy', tabBarIcon: icon('cart-outline') }} />
      <Tabs.Screen name="setup" options={{ title: 'Setup', tabBarIcon: icon('cog-outline') }} />
    </Tabs>
  );
}
