/**
 * HikeTrails app: find nearby hiking trails and log your hikes.
 *
 * Navigation layout:
 *   Root stack
 *   ├── Onboarding          (name, age, experience level, location access)
 *   │                        shown only when no user is saved yet
 *   ├── Tabs
 *   │   ├── NearbyTrails    (trails near you, radius picker)
 *   │   ├── MyHikes         (logged hikes, newest first)
 *   │   └── Profile         (user info + stats)
 *   ├── TrailDetail         (all trail info)          ← gets { trailId }
 *   └── LogHike (modal)     (date, photo, rating...)  ← gets { trailId, trailName, listedDifficulty }
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import OnboardingScreen from './src/screens/OnboardingScreen';
import NearbyTrailsScreen from './src/screens/NearbyTrailsScreen';
import MyHikesScreen from './src/screens/MyHikesScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import TrailDetailScreen from './src/screens/TrailDetailScreen';
import LogHikeScreen from './src/screens/LogHikeScreen';
import { getUser } from './src/storage/user';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const tabIcon = emoji => () => <Text style={styles.tabIcon}>{emoji}</Text>;

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary }}>
      <Tab.Screen
        name="NearbyTrails"
        component={NearbyTrailsScreen}
        options={{ title: 'Nearby Trails', tabBarIcon: tabIcon('🥾') }}
      />
      <Tab.Screen
        name="MyHikes"
        component={MyHikesScreen}
        options={{ title: 'My Hikes', tabBarIcon: tabIcon('📓') }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profile', tabBarIcon: tabIcon('👤') }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  // undefined = still loading, null = no user yet (show onboarding)
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    getUser().then(setUser);
  }, []);

  if (user === undefined) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName={user ? 'Tabs' : 'Onboarding'}
          screenOptions={{ headerTintColor: colors.primary }}
        >
          <Stack.Screen
            name="Onboarding"
            component={OnboardingScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen
            name="TrailDetail"
            component={TrailDetailScreen}
            options={{ title: 'Trail' }}
          />
          <Stack.Screen
            name="LogHike"
            component={LogHikeScreen}
            options={{ presentation: 'modal', title: 'Log Hike' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tabIcon: { fontSize: 20 },
});
