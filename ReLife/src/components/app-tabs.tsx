import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { Palette } from '@/constants/theme';
import { useReLifeStore } from '@/context/relife-store';

export default function AppTabs() {
  const { currentUser } = useReLifeStore();
  const isPublisher = currentUser?.accountType === 'user';
  const isRequester = currentUser?.accountType === 'organisation';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Palette.seaweed,
        tabBarInactiveTintColor: Palette.muted,
        tabBarStyle: {
          backgroundColor: Palette.white,
          borderTopColor: Palette.border,
          borderTopWidth: 1,
          display: currentUser ? 'flex' : 'none',
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={size}
              color={focused ? Palette.seaweed : Palette.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="needs"
        options={{
          title: 'Needs',
          href: currentUser ? undefined : null,
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'heart' : 'heart-outline'}
              size={size}
              color={focused ? Palette.seaweed : Palette.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="request-item"
        options={{
          title: 'Request',
          href: isRequester ? undefined : null,
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'add-circle' : 'add-circle-outline'}
              size={size}
              color={focused ? Palette.seaweed : Palette.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="give"
        options={{
          title: 'Give',
          href: isPublisher ? undefined : null,
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'camera' : 'camera-outline'}
              size={size}
              color={focused ? Palette.seaweed : Palette.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ai-call"
        options={{
          title: 'AI Call',
          href: isPublisher ? undefined : null,
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'videocam' : 'videocam-outline'}
              size={size}
              color={focused ? Palette.seaweed : Palette.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="auth"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
