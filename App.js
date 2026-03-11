import React, { useContext, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar, useColorScheme, View, ActivityIndicator, StyleSheet } from 'react-native';
import { AuthProvider, AuthContext } from './createContext';
import LoginScreen from './src/Login';
import AppL from './navigation/appL';
import ProfileScreen from './src/Perfil';
import Rsurvey from './screens/Rsurvey';
import Survey from './screens/Survey';
import ScreenA from './screens/ScreenA';
import Chat from './screens/Chat';
import Forum from './src/Forum';
import CreateForum from './src/CreateForumScreen'
import ForumDetail from './src/ForumDetail';

const Stack = createStackNavigator();

const AppContent = () => {
  const { user, loading } = useContext(AuthContext);
  const colorScheme = useColorScheme();

  useEffect(() => {
    console.log('AppContent: Renderizado. loading:', loading, 'user:', user ? user.uid : 'null');
    const timer = setTimeout(() => {
      if (loading) {
        console.warn('AppContent: Loading demorando demais! Forçando carregamento...');
      }
    }, 10000);
    return () => clearTimeout(timer);
  }, [loading, user]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar
        barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor="black"
      />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <Stack.Screen name="AppL" component={AppL} />
            <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
            <Stack.Screen name="Rsurvey" component={Rsurvey} />
            <Stack.Screen name="Survey" component={Survey} />
            <Stack.Screen name="ScreenA" component={ScreenA} />
            <Stack.Screen name="Chat" component={Chat} />
            <Stack.Screen name="Forum" component={Forum} />
            <Stack.Screen name="CreateForum" component={CreateForum} />
            <Stack.Screen name="ForumDetail" component={ForumDetail} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
});

export default App;
