import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import MyTabs from './MyTabs';

const Stack = createStackNavigator();

export default function SettingsDrawerScreen() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={MyTabs} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}
