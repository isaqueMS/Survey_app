import React from 'react';
import { StatusBar, View, StyleSheet } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import MyTabs from './MyTabs';
import BodyCam from '../screens/BodyCam';
import Survey from '../screens/Survey';
import CFTV from '../screens/CFTV';
import AnimationExample from '../components/AnimationExample'

import { ActionSheetProvider } from '@expo/react-native-action-sheet';
import { getStatusBarHeight } from 'react-native-status-bar-height';
import BodyCam1 from '../screens/BodyCam1';
import CCTVActivationReport from '../screens/CCTVActivationReport';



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
          <Stack.Screen name="Survey" component={Survey} options={{ headerShown: false }} />
          <Stack.Screen name="BodyCam" component={BodyCam} options={{ headerShown: false }} />
          <Stack.Screen name="BodyCam1" component={BodyCam1} options={{ headerShown: false }} />
          <Stack.Screen name="CFTV" component={CFTV} options={{ title: 'CFTV' }} />
          <Stack.Screen name="CCTVActivationReport" component={CCTVActivationReport} options={{ headerShown: false }} />
          <Stack.Screen name="AnimationExample" component={AnimationExample} options={{ headerShown: false }} />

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
