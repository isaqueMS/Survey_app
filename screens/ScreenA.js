import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Image, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, SafeAreaView } from 'react-native';
import { db } from '../firebase';
import { collection, getDocs, query, orderBy, doc, getDoc } from 'firebase/firestore';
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

export default function ScreenA({ navigation }) {
  const [formData, setFormData] = useState([]);
  const [userMap, setUserMap] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const q = query(collection(db, 'caderno-teste'), orderBy('createdAt', 'desc'));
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
    const formDate = formatDate(form.createdAt);
    const lowerSearchTerm = searchTerm.toLowerCase();
    const municipio = form.dadosDoSite?.municipio || '';
    const batalhao = form.dadosDoSite?.batalhao || '';
    return (
      municipio.toLowerCase().includes(lowerSearchTerm) ||
      batalhao.toLowerCase().includes(lowerSearchTerm) ||
      formDate.includes(searchTerm)
    );
  });

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('AnimationExample', { formData: item, user: userMap[item.userId] })}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconBadge}>
          <Ionicons name="document-text" size={20} color={theme.colors.primary} />
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.municipio}>{item.dadosDoSite?.municipio || 'N/A'}</Text>
          <Text style={styles.batalhao}>{item.dadosDoSite?.batalhao || 'Sem batalhão'}</Text>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
          <View style={[styles.statusBadge, styles.statusConcluido]}>
            <Text style={styles.statusText}>CONCLUÍDO</Text>
          </View>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <Ionicons name="person-outline" size={14} color={theme.colors.secondaryText} />
          <Text style={styles.infoText}> {item.dadosDoSite?.nomeContato || 'Sem contato'}</Text>
        </View>
      </View>

      {userMap[item.userId] && (
        <View style={styles.footer}>
          <View style={styles.userSection}>
            {userMap[item.userId].photoURL ? (
              <Image source={{ uri: userMap[item.userId].photoURL }} style={styles.userPhoto} />
            ) : (
              <View style={[styles.userPhoto, styles.userPhotoPlaceholder]}>
                <Ionicons name="person" size={12} color="white" />
              </View>
            )}
            <Text style={styles.userName}>{userMap[item.userId].name}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={theme.colors.border} />
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.screenTitle}>Surveys</Text>
        <ModernSearchBar
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Buscar município ou batalhão"
        />

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <FlatList
            data={filteredData}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.center}>
                <Ionicons name="search-outline" size={50} color={theme.colors.border} />
                <Text style={styles.noDataText}>Nenhum registro encontrado</Text>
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
    backgroundColor: '#E8F2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.small,
  },
  headerInfo: {
    flex: 1,
  },
  municipio: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  batalhao: {
    fontSize: 13,
    color: theme.colors.secondaryText,
  },
  dateText: {
    fontSize: 10,
    color: theme.colors.secondaryText,
    fontStyle: 'italic',
    textAlign: 'right',
    marginBottom: 2,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusConcluido: {
    backgroundColor: '#E7F9ED',
    borderColor: '#00C853',
  },
  statusText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#00C853',
  },
  cardBody: {
    paddingVertical: theme.spacing.small,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
    marginBottom: theme.spacing.small,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 14,
    color: theme.colors.text,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userPhoto: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 8,
  },
  userPhotoPlaceholder: {
    backgroundColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 12,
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
