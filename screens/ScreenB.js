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

export default function ScreenB({ navigation }) {
  const [formData, setFormData] = useState([]);
  const [userMap, setUserMap] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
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
    const userName = userMap[form.userId]?.name || '';
    return (
      orderNumber.toLowerCase().includes(lowerSearchTerm) ||
      userName.toLowerCase().includes(lowerSearchTerm) ||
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
        <View style={[styles.iconBadge, { backgroundColor: '#FFEBEB' }]}>
          <Ionicons name="videocam" size={20} color={theme.colors.danger} />
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.orderTitle}>Ordem: {item.numeroOrdem}</Text>
          <Text style={styles.dateText}>{formatDate(item.timestamp)}</Text>
        </View>
        <View style={[styles.statusBadge, item.status === 'pendente' ? styles.statusPendente : styles.statusConcluido]}>
          <Text style={[styles.statusText, item.status === 'pendente' ? styles.textOrange : styles.textGreen]}>
            {item.status === 'pendente' ? 'PENDENTE' : 'CONCLUÍDO'}
          </Text>
        </View>
      </View>

      {userMap[item.userId] && (
        <View style={styles.footer}>
          <View style={styles.userSection}>
            {userMap[item.userId].photoURL ? (
              <Image source={{ uri: userMap[item.userId].photoURL }} style={styles.userPhoto} />
            ) : (
              <View style={[styles.userPhoto, styles.userPhotoPlaceholder]}>
                <Ionicons name="person" size={10} color="white" />
              </View>
            )}
            <View>
              <Text style={styles.userName}>{userMap[item.userId].name}</Text>
              <Text style={styles.userMatricula}>Mat: {userMap[item.userId].Matricula}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.border} />
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.screenTitle}>Video Policia</Text>
        <ModernSearchBar
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Buscar ordem, nome ou data"
        />

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.colors.danger} />
          </View>
        ) : (
          <FlatList
            data={filteredData}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.center}>
                <Ionicons name="videocam-off-outline" size={50} color={theme.colors.border} />
                <Text style={styles.noDataText}>Nenhum vídeo registrado</Text>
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
    marginBottom: theme.spacing.medium,
  },
  iconBadge: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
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
    fontSize: 12,
    color: theme.colors.secondaryText,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusConcluido: {
    backgroundColor: '#E7F9ED',
    borderColor: '#00C853',
  },
  statusPendente: {
    backgroundColor: '#FFF4E5',
    borderColor: '#FF8C00',
  },
  statusText: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  textGreen: { color: '#00C853' },
  textOrange: { color: '#FF8C00' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: theme.spacing.small,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userPhoto: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
  },
  userPhotoPlaceholder: {
    backgroundColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
  },
  userMatricula: {
    fontSize: 11,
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
