import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import Dashboard from '../screens/Dashboard';
import Relatorios from '../screens/Relatorios';
import Chat from '../screens/Chat';
import Forum from '../src/Forum';
import { LinearGradient } from 'expo-linear-gradient';
import { useActionSheet } from '@expo/react-native-action-sheet';
import { useNavigation } from '@react-navigation/native';
import { db } from '../firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';

const Tab = createBottomTabNavigator();

// Botão central "Novo" customizado
const NewReportButton = ({ children }) => {
  const { showActionSheetWithOptions } = useActionSheet();
  const navigation = useNavigation();

  const handlePress = () => {
    const options = ['Novo Survey (Vídeo Polícia)', 'Ativação CFTV', 'Cancelar'];
    const cancelButtonIndex = 2;

    showActionSheetWithOptions({ options, cancelButtonIndex }, (buttonIndex) => {
      if (buttonIndex === 0) {
        navigation.navigate('Survey');
      } else if (buttonIndex === 1) {
        navigation.navigate('CCTVActivationReport');
      }
    });
  };

  return (
    <TouchableOpacity
      style={styles.newBtnContainer}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      <LinearGradient
        colors={['#4158D0', '#C850C0']}
        style={styles.newBtnGradient}
      >
        {children}
      </LinearGradient>
    </TouchableOpacity>
  );
};

// Tela placeholder para o botão "Novo" (a navegação real é feita via listener ou botão direto)
const EmptyScreen = () => <View />;

export default function MyTabs() {
  const [commentCount, setCommentCount] = React.useState(0);

  React.useEffect(() => {
    // Escutar o total de comentários ou posts não lidos (aqui faremos uma lógica simples de soma)
    const q = query(collection(db, 'forum_posts'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let total = 0;
      snapshot.docs.forEach(doc => {
        total += (doc.data().commentCount || 0);
      });
      // Para o badge, vamos mostrar apenas se houver novos, mas como não temos "visto", 
      // vamos apenas refletir o estado do Firestore.
      setCommentCount(total);
    });
    return () => unsubscribe();
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Dashboard') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Forum') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'NovoTab') {
            iconName = 'add';
            return <Ionicons name={iconName} size={28} color="white" />;
          } else if (route.name === 'Chat') {
            iconName = focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline';
          } else if (route.name === 'Relatorios') {
            iconName = focused ? 'documents' : 'documents-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.secondaryText,
        tabBarStyle: {
          backgroundColor: theme.colors.card,
          borderTopWidth: 0,
          height: 65,
          paddingBottom: 10,
          ...theme.shadows.medium,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Dashboard" component={Dashboard} options={{ title: 'Home' }} />
      <Tab.Screen 
        name="Forum" 
        component={Forum} 
        options={{ 
          title: 'Fórum',
          tabBarBadge: commentCount > 0 ? commentCount : null,
          tabBarBadgeStyle: { backgroundColor: '#fa3e3e' }
        }} 
      />
      <Tab.Screen
        name="NovoTab"
        component={EmptyScreen}
        options={{
          title: '',
          tabBarButton: (props) => <NewReportButton {...props} />,
        }}
      />
      <Tab.Screen name="Chat" component={Chat} options={{ title: 'Chat' }} />
      <Tab.Screen name="Relatorios" component={Relatorios} options={{ title: 'Relatórios' }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  newBtnContainer: {
    top: -20,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.medium,
  },
  newBtnGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
