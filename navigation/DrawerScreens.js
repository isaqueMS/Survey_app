import React from 'react';
import { StatusBar, View, StyleSheet } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import MyTabs from './MyTabs';
import Survey from '../screens/Survey';
import CFTV from '../screens/CFTV';

import { ActionSheetProvider } from '@expo/react-native-action-sheet';
import { getStatusBarHeight } from 'react-native-status-bar-height';
import CCTVActivationReport from '../screens/CCTVActivationReport';
import PostDetail from '../src/ForumDetail';



const Stack = createStackNavigator();

export default function DrawerScreens() {
  return (
    <>
      <View style={styles.statusBar}>
        <StatusBar barStyle="light-content" backgroundColor="#FFFFFF" />
      </View>
      <ActionSheetProvider>
        <Stack.Navigator>
          <Stack.Screen name="Tabs" component={MyTabs} options={{ headerShown: false }} />
          <Stack.Screen name="ForumDetail" component={PostDetail} options={{ headerShown: false }} />
          <Stack.Screen name="Survey" component={Survey} options={{ headerShown: false }} />
          <Stack.Screen name="CFTV" component={CFTV} options={{ title: 'CFTV' }} />
          <Stack.Screen name="CCTVActivationReport" component={CCTVActivationReport} options={{ headerShown: false }} />

        </Stack.Navigator>
      </ActionSheetProvider>
    </>
  );
}

const styles = StyleSheet.create({
  statusBar: {
    height: getStatusBarHeight(),
    backgroundColor: '#FFFFFF',
  },
});
