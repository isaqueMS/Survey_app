import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Image, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, SafeAreaView } from 'react-native';
import { db } from '../firebase';
import { collection, getDocs, doc, getDoc, query, orderBy } from 'firebase/firestore';
import { theme } from '../theme';
import ModernSearchBar from '../components/ModernSearchBar';
import { Ionicons } from '@expo/vector-icons';

const formatDate = (timestamp) => {
  if (!timestamp) return '';
  const date = timestamp.toDate();
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

export default function ScreenC({ navigation }) {
  const [formData, setFormData] = useState([]);
  const [userMap, setUserMap] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      // Reutilizando a lógica de busca de formulários para manter o exemplo
      const q = query(collection(db, 'formularios'), orderBy('timestamp', 'desc'));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setFormData(data);

      const userIds = [...new Set(data.map(form => form.userId))].filter(id => id);
      if (userIds.length > 0) {
        const userPromises = userIds.map(id => getDoc(doc(db, 'users', id)));
        const userDocs = await Promise.all(userPromises);

        const users = userDocs.reduce((acc, userDoc) => {
          if (userDoc.exists()) {
            const userData = userDoc.data();
            acc[userDoc.id] = {
              name: userData.fullName || 'Usuário',
              photoURL: userData.photoURL || null,
              Matricula: userData.Matricula || 'N/A',
            };
          }
          return acc;
        }, {});
        setUserMap(users);
      }
    } catch (error) {
      console.error("Erro ao buscar dados:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const filteredData = formData.filter(form => {
    const formDate = formatDate(form.timestamp);
    const lowerSearchTerm = searchTerm.toLowerCase();
    const orderNumber = form.numeroOrdem || '';
    return (
      orderNumber.toLowerCase().includes(lowerSearchTerm) ||
      formDate.includes(searchTerm)
    );
  });

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('Rsurvey', { form: item })}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.iconBadge, { backgroundColor: '#FFF4E5' }]}>
          <Ionicons name="tv" size={20} color={theme.colors.secondary} />
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.orderTitle}>Monitoramento: {item.numeroOrdem}</Text>
          <Text style={styles.dateText}>{formatDate(item.timestamp)}</Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>READY</Text>
        </View>
      </View>

      <View style={styles.previewContainer}>
        <Ionicons name="image-outline" size={40} color={theme.colors.border} />
        <Text style={styles.previewText}>Prévia da Câmera indisponível</Text>
      </View>

      {userMap[item.userId] && (
        <View style={styles.footer}>
          <View style={styles.userSection}>
            <Text style={styles.userName}>Operador: {userMap[item.userId].name}</Text>
          </View>
          <Ionicons name="radio-outline" size={16} color={theme.colors.secondary} />
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.screenTitle}>Monitoramento</Text>
        <ModernSearchBar
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Buscar ordem de monitoramento"
        />

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.colors.secondary} />
          </View>
        ) : (
          <FlatList
            data={filteredData}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.center}>
                <Ionicons name="tv-outline" size={50} color={theme.colors.border} />
                <Text style={styles.noDataText}>Nenhum canal ativo</Text>
              </View>
            }
            refreshing={refreshing}
            onRefresh={handleRefresh}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing.medium,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: theme.spacing.medium,
    marginBottom: theme.spacing.small,
  },
  listContent: {
    paddingBottom: theme.spacing.large,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.large,
    padding: theme.spacing.medium,
    marginBottom: theme.spacing.medium,
    ...theme.shadows.light,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.small,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.small,
  },
  headerInfo: {
    flex: 1,
  },
  orderTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  dateText: {
    fontSize: 11,
    color: theme.colors.secondaryText,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.success,
    marginRight: 4,
  },
  liveText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: theme.colors.secondaryText,
  },
  previewContainer: {
    height: 100,
    backgroundColor: '#F9F9FB',
    borderRadius: theme.borderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: theme.spacing.small,
    borderWidth: 1,
    borderColor: '#F2F2F7',
  },
  previewText: {
    fontSize: 12,
    color: theme.colors.border,
    marginTop: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: theme.spacing.tiny,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    fontSize: 11,
    fontWeight: '500',
    color: theme.colors.secondaryText,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  noDataText: {
    fontSize: 16,
    color: theme.colors.secondaryText,
    marginTop: 10,
  },
});
