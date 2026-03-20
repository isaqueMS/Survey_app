import React, { useContext } from 'react';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import DrawerHeaderCard from './DrawerHeaderCard';
import { Text, View, StyleSheet, TouchableOpacity, Alert, SafeAreaView } from 'react-native';
import { auth } from '../firebase';
import { useNavigation } from '@react-navigation/native';
import { theme } from '../theme';
import { AuthContext } from '../createContext';

export default function CustomDrawerContent(props) {
  const navigation = useNavigation();
  const { userData } = useContext(AuthContext);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigation.navigate('Login');
    } catch (error) {
      Alert.alert('Erro', 'Erro ao fazer logout.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <DrawerContentScrollView {...props} contentContainerStyle={styles.drawerScroll}>
        <View style={styles.headerSection}>
          {userData ? (
            <DrawerHeaderCard
              name={userData.fullName}
              jobTitle={userData.Função}
              department={userData.Setor}
              photoURL={userData.photoURL}
            />
          ) : (
            <View style={styles.loadingHeader}>
              <Text style={styles.loadingText}>Carregando Perfil...</Text>
            </View>
          )}
        </View>

        <View style={styles.navSection}>
          <Text style={styles.sectionTitle}>Navegação Principal</Text>

          <DrawerItemCustom
            label="Dashboard"
            icon="home"
            onPress={() => props.navigation.navigate('Tabs', { screen: 'Dashboard' })}
            active={props.state.index === 0}
          />
          <DrawerItemCustom
            label="Pesquisas"
            icon="document-text"
            onPress={() => props.navigation.navigate('Tabs', { screen: 'Relatorios' })}
          />
          <DrawerItemCustom
            label="Vídeo Polícia"
            icon="videocam"
            onPress={() => props.navigation.navigate('Survey')}
          />
          <DrawerItemCustom
            label="Monitoramento"
            icon="tv"
            onPress={() => props.navigation.navigate('CCTVActivationReport')}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.navSection}>
          <Text style={styles.sectionTitle}>Colaboração</Text>
          <DrawerItemCustom
            label="Chat em Grupo"
            icon="chatbubbles"
            onPress={() => props.navigation.navigate('Chat')}
            color={theme.colors.success}
          />
          <DrawerItemCustom
            label="Fórum Global"
            icon="globe"
            onPress={() => props.navigation.navigate('Forum')}
            color={theme.colors.secondary}
          />
        </View>
      </DrawerContentScrollView>

      <View style={styles.footerSection}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <FontAwesome name="sign-out" size={20} color={theme.colors.danger} />
          <Text style={styles.logoutText}>Sair</Text>
        </TouchableOpacity>
        <Text style={styles.versionText}>Survey_app v1.0.1</Text>
      </View>
    </SafeAreaView>
  );
}

const DrawerItemCustom = ({ label, icon, onPress, active, color }) => (
  <TouchableOpacity
    style={[styles.drawerItem, active && styles.activeDrawerItem]}
    onPress={onPress}
  >
    <Ionicons
      name={active ? icon : `${icon}-outline`}
      size={22}
      color={active ? theme.colors.primary : (color || theme.colors.secondaryText)}
    />
    <Text style={[styles.drawerLabel, active && styles.activeDrawerLabel]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.card,
  },
  drawerScroll: {
    paddingTop: 0,
  },
  headerSection: {
    padding: theme.spacing.medium,
    backgroundColor: theme.colors.background,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginBottom: theme.spacing.medium,
    ...theme.shadows.light,
  },
  loadingHeader: {
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: theme.colors.secondaryText,
    fontSize: 14,
  },
  navSection: {
    paddingHorizontal: theme.spacing.small,
    marginBottom: theme.spacing.medium,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.secondaryText,
    marginLeft: theme.spacing.medium,
    marginBottom: theme.spacing.small,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.medium,
    borderRadius: theme.borderRadius.medium,
    marginBottom: 4,
  },
  activeDrawerItem: {
    backgroundColor: '#E8F2FF',
  },
  drawerLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: theme.colors.text,
    marginLeft: theme.spacing.medium,
  },
  activeDrawerLabel: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.background,
    marginHorizontal: theme.spacing.large,
    marginVertical: theme.spacing.medium,
  },
  footerSection: {
    padding: theme.spacing.large,
    borderTopWidth: 1,
    borderTopColor: theme.colors.background,
    alignItems: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.danger,
    marginLeft: 10,
  },
  versionText: {
    fontSize: 10,
    color: theme.colors.border,
  },
});
