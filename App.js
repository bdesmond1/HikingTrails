/**
 * HikeTrails app: find nearby hiking trails and log your hikes.
 *
 * Navigation layout (target; screens are being migrated from the stock app):
 *   Root stack
 *   ├── Onboarding          (name, age, experience level, location access)
 *   ├── Tabs
 *   │   ├── NearbyTrails    (trails near you, radius picker)
 *   │   ├── MyHikes         (logged hikes, newest first)
 *   │   └── Profile         (user info + stats)
 *   ├── TrailDetail         (all trail info)          ← gets { trailId }
 *   └── LogHike (modal)     (date, photo, rating...)  ← gets { trailId, trailName, listedDifficulty }
 *
 * @format
 */

import React from 'react';
import { StatusBar, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import SearchScreen from './src/screens/SearchScreen';
import DetailScreen from './src/screens/DetailScreen';
import BuyScreen from './src/screens/BuyScreen';
import WatchlistScreen from './src/screens/WatchlistScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const tabIcon = emoji => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

function Tabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{ title: 'Search', tabBarIcon: tabIcon('🔍') }}
      />
      <Tab.Screen
        name="Watchlist"
        component={WatchlistScreen}
        options={{ title: 'My Watchlist', tabBarIcon: tabIcon('⭐') }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen name="Detail" component={DetailScreen} />
          <Stack.Screen
            name="Buy"
            component={BuyScreen}
            options={{ presentation: 'modal', headerShown: false }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
