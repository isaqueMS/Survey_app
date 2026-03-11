import * as React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import CustomDrawerContent from '../components/CustomDrawerContent';
import DrawerScreens from '../navigation/DrawerScreens';
import { Image, StyleSheet, StatusBar, View, Text } from 'react-native';
import { theme } from '../theme';

const Drawer = createDrawerNavigator();

function HeaderRight() {
  return (
    <View style={styles.headerRight}>
      <Image
        source={require('../assets/sgto.png')}
        style={styles.headerImage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: theme.spacing.small,
  },
  headerImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  headerTitleContainer: {
    marginLeft: theme.spacing.small,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  }
});

export default function AppL() {
  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <Drawer.Navigator
        drawerContent={props => <CustomDrawerContent {...props} />}
        screenOptions={{
          headerStyle: {
            backgroundColor: theme.colors.background,
            elevation: 0,
            shadowOpacity: 0,
          },
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          headerTintColor: theme.colors.text,
        }}
      >
        <Drawer.Screen
          name="HomeDrawer"
          component={DrawerScreens}
          options={{
            title: 'SGTO',
            headerRight: () => <HeaderRight />
          }}
        />
      </Drawer.Navigator>
    </>
  );
}
