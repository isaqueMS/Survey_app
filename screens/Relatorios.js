import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Image, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, SafeAreaView } from 'react-native';
import { db } from '../firebase';
import { collection, getDocs, doc, getDoc, query, orderBy } from 'firebase/firestore';
import { theme } from '../theme';
import ModernSearchBar from '../components/ModernSearchBar';
import { Ionicons } from '@expo/vector-icons';

const formatDate = (timestamp) => {
  if (!timestamp) return '';
  try {
    const date = timestamp.toDate();
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return '';
  }
};

export default function Relatorios({ navigation }) {
  const [allData, setAllData] = useState([]);
  const [userMap, setUserMap] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      // 1. Buscar formulários (surveys)
      const formQ = query(collection(db, 'formularios'), orderBy('timestamp', 'desc'));
      const formSnapshot = await getDocs(formQ);
      const formData = formSnapshot.docs.map(d => ({
        id: d.id,
        ...d.data(),
        _type: 'survey',
        _sortDate: d.data().timestamp,
      }));

      // 2. Buscar caderno-teste
      const cadernoQ = query(collection(db, 'caderno-teste'), orderBy('createdAt', 'desc'));
      const cadernoSnapshot = await getDocs(cadernoQ);
      const cadernoData = cadernoSnapshot.docs.map(d => ({
        id: d.id,
        ...d.data(),
        _type: 'caderno',
        _sortDate: d.data().createdAt,
      }));

      // 3. Combinar e ordenar por data
      const combined = [...formData, ...cadernoData].sort((a, b) => {
        const dateA = a._sortDate?.toDate?.() || new Date(0);
        const dateB = b._sortDate?.toDate?.() || new Date(0);
        return dateB - dateA;
      });

      setAllData(combined);

      // 4. Buscar dados de usuários
      const userIds = [...new Set(combined.map(item => item.userId))].filter(Boolean);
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

  const filteredData = allData.filter(item => {
    // Filtro por tipo
    if (activeFilter !== 'todos' && item._type !== activeFilter) return false;

    // Filtro por busca
    if (!searchTerm) return true;
    const lower = searchTerm.toLowerCase();
    const date = formatDate(item._sortDate);

    if (item._type === 'survey') {
      const ordem = item.numeroOrdem || '';
      const userName = userMap[item.userId]?.name || '';
      const unidade = item.unidade || '';
      return (
        ordem.toLowerCase().includes(lower) ||
        userName.toLowerCase().includes(lower) ||
        unidade.toLowerCase().includes(lower) ||
        date.includes(searchTerm)
      );
    } else {
      const municipio = item.dadosDoSite?.municipio || '';
      const batalhao = item.dadosDoSite?.batalhao || '';
      return (
        municipio.toLowerCase().includes(lower) ||
        batalhao.toLowerCase().includes(lower) ||
        date.includes(searchTerm)
      );
    }
  });

  const renderFilterChip = (label, value, icon, color) => (
    <TouchableOpacity
      style={[
        styles.filterChip,
        activeFilter === value && { backgroundColor: color, borderColor: color }
      ]}
      onPress={() => setActiveFilter(value)}
    >
      <Ionicons name={icon} size={14} color={activeFilter === value ? 'white' : color} />
      <Text style={[
        styles.filterChipText,
        activeFilter === value && { color: 'white' }
      ]}>{label}</Text>
    </TouchableOpacity>
  );

  const renderSurveyCard = (item) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('Rsurvey', { form: item })}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.iconBadge, { backgroundColor: '#E8F0FE' }]}>
          <Ionicons name="clipboard" size={20} color={theme.colors.primary} />
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.cardTitle}>Vídeo Polícia: {item.numeroOrdem || 'S/N'}</Text>
          <Text style={styles.cardSubtitle}>{item.unidade || 'Sem unidade'}</Text>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.dateText}>{formatDate(item.timestamp)}</Text>
          <View style={[styles.statusBadge, item.status === 'pendente' ? styles.statusPendente : styles.statusConcluido]}>
            <Text style={[styles.statusText, item.status === 'pendente' ? styles.textOrange : styles.textGreen]}>
              {item.status === 'pendente' ? 'PENDENTE' : 'CONCLUÍDO'}
            </Text>
          </View>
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
            <Text style={styles.userName}>{userMap[item.userId].name}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={theme.colors.border} />
        </View>
      )}
    </TouchableOpacity>
  );

  const renderCadernoCard = (item) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('AnimationExample', { formData: item, user: userMap[item.userId] })}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.iconBadge, { backgroundColor: '#FFF4E5' }]}>
          <Ionicons name="document-text" size={20} color={theme.colors.secondary} />
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.cardTitle}>{item.dadosDoSite?.municipio || 'N/A'}</Text>
          <Text style={styles.cardSubtitle}>{item.dadosDoSite?.batalhao || 'Sem batalhão'}</Text>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
          <View style={[styles.statusBadge, styles.statusConcluido]}>
            <Text style={[styles.statusText, styles.textGreen]}>CONCLUÍDO</Text>
          </View>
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
            <Text style={styles.userName}>{userMap[item.userId].name}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={theme.colors.border} />
        </View>
      )}
    </TouchableOpacity>
  );

  const renderItem = ({ item }) => {
    if (item._type === 'survey') return renderSurveyCard(item);
    return renderCadernoCard(item);
  };

  const surveyCount = allData.filter(d => d._type === 'survey').length;
  const cadernoCount = allData.filter(d => d._type === 'caderno').length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.screenTitle}>Relatórios</Text>
        <ModernSearchBar
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Buscar ordem, unidade, município..."
        />

        {/* Filtros */}
        <View style={styles.filterRow}>
          {renderFilterChip(`Todos (${allData.length})`, 'todos', 'layers', theme.colors.primary)}
          {renderFilterChip(`Vídeo Polícia (${surveyCount})`, 'survey', 'clipboard', '#4158D0')}
          {renderFilterChip(`Caderno (${cadernoCount})`, 'caderno', 'document-text', '#FF8C00')}
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <FlatList
            data={filteredData}
            keyExtractor={(item) => `${item._type}_${item.id}`}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.center}>
                <Ionicons name="search-outline" size={50} color={theme.colors.border} />
                <Text style={styles.noDataText}>Nenhum relatório encontrado</Text>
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
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  container: { flex: 1, paddingHorizontal: theme.spacing.medium },
  screenTitle: { fontSize: 28, fontWeight: 'bold', color: theme.colors.text, marginTop: theme.spacing.medium, marginBottom: theme.spacing.small },
  filterRow: { flexDirection: 'row', marginBottom: theme.spacing.medium, gap: 8 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: 'white',
    gap: 4,
  },
  filterChipText: { fontSize: 12, fontWeight: '600', color: theme.colors.secondaryText },
  listContent: { paddingBottom: theme.spacing.large },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.large,
    padding: theme.spacing.medium,
    marginBottom: theme.spacing.medium,
    ...theme.shadows.light,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.small },
  iconBadge: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center', marginRight: theme.spacing.small },
  headerInfo: { flex: 1 },
  headerRight: { alignItems: 'flex-end' },
  cardTitle: { fontSize: 15, fontWeight: 'bold', color: theme.colors.text },
  cardSubtitle: { fontSize: 12, color: theme.colors.secondaryText, marginTop: 1 },
  dateText: { fontSize: 10, color: theme.colors.secondaryText, fontStyle: 'italic', marginBottom: 3 },
  statusBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  statusConcluido: { backgroundColor: '#E7F9ED', borderColor: '#00C853' },
  statusPendente: { backgroundColor: '#FFF4E5', borderColor: '#FF8C00' },
  statusText: { fontSize: 8, fontWeight: 'bold' },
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
  userSection: { flexDirection: 'row', alignItems: 'center' },
  userPhoto: { width: 28, height: 28, borderRadius: 14, marginRight: 8 },
  userPhotoPlaceholder: { backgroundColor: theme.colors.border, justifyContent: 'center', alignItems: 'center' },
  userName: { fontSize: 12, fontWeight: '500', color: theme.colors.secondaryText },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 50 },
  noDataText: { fontSize: 16, color: theme.colors.secondaryText, marginTop: 10 },
});
