import React, { useEffect, useState, useCallback } from 'react';
import { FlatList, TouchableOpacity, Text, View, RefreshControl, ActivityIndicator, Image, SafeAreaView, StyleSheet, StatusBar } from 'react-native';
import { collection, onSnapshot, getDocs, query, orderBy, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { theme } from '../theme';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import ptBR from 'date-fns/locale/pt-BR';
import ModernSearchBar from '../components/ModernSearchBar';

const CATEGORIES = [
  { id: 'all', label: 'Tudo', icon: 'apps' },
  { id: 'tecnico', label: 'Técnico', icon: 'construct', color: theme.colors.primary },
  { id: 'adm', label: 'Admin', icon: 'business', color: theme.colors.secondary },
  { id: 'geral', label: 'Geral', icon: 'megaphone', color: theme.colors.success },
];

export default function Forum({ navigation }) {
  const [forums, setForums] = useState([]);
  const [users, setUsers] = useState({});
  const [reactions, setReactions] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const userId = auth.currentUser?.uid;

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const forumRef = collection(db, 'forums');
      const forumQuery = query(forumRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(forumQuery);
      const forumsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setForums(forumsData);

      const reactionsData = {};
      snapshot.docs.forEach(doc => {
        reactionsData[doc.id] = doc.data().reactions || {};
      });
      setReactions(reactionsData);
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const unsubscribeUsers = onSnapshot(collection(db, 'users'), snapshot => {
      const usersData = {};
      snapshot.forEach(doc => { usersData[doc.id] = doc.data(); });
      setUsers(usersData);
    });
    return () => unsubscribeUsers();
  }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleReaction = async (postId, reactionType) => {
    const postReactions = { ...(reactions[postId] || {}) };
    if (postReactions[userId] === reactionType) {
      delete postReactions[userId];
    } else {
      postReactions[userId] = reactionType;
    }

    try {
      await updateDoc(doc(db, 'forums', postId), { reactions: postReactions });
      setReactions(prev => ({ ...prev, [postId]: postReactions }));
    } catch (error) {
      console.error("Erro ao reagir:", error);
    }
  };

  const filteredForums = forums.filter(f => {
    const matchesSearch = f.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.content?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || f.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const renderHeader = () => (
    <View style={styles.headerContent}>
      <Text style={styles.screenTitle}>Forum</Text>
      <ModernSearchBar
        value={searchTerm}
        onChangeText={setSearchTerm}
        placeholder="Pesquisar discussões..."
      />
      <FlatList
        horizontal
        data={CATEGORIES}
        keyExtractor={item => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.categoryChip,
              selectedCategory === item.id && styles.activeCategoryChip
            ]}
            onPress={() => setSelectedCategory(item.id)}
          >
            <Ionicons
              name={item.icon}
              size={16}
              color={selectedCategory === item.id ? 'white' : theme.colors.secondaryText}
            />
            <Text style={[
              styles.categoryLabel,
              selectedCategory === item.id && styles.activeCategoryLabel
            ]}>{item.label}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  const renderPost = ({ item }) => {
    const user = users[item.userId] || {};
    const postDate = item.createdAt ? formatDistanceToNow(item.createdAt.toDate(), { locale: ptBR, addSuffix: true }) : '';
    const postReactions = reactions[item.id] || {};
    const userReaction = postReactions[userId];

    const reactionCounts = Object.values(postReactions).reduce((acc, r) => {
      acc[r] = (acc[r] || 0) + 1;
      return acc;
    }, {});

    return (
      <TouchableOpacity
        style={styles.postCard}
        onPress={() => navigation.navigate('ForumDetail', { id: item.id })}
        activeOpacity={0.9}
      >
        <View style={styles.postHeader}>
          <Image
            source={{ uri: user.photoURL || 'https://via.placeholder.com/150' }}
            style={styles.authorPhoto}
          />
          <View style={styles.authorInfo}>
            <Text style={styles.authorName}>{user.fullName || 'Anonymous'}</Text>
            <Text style={styles.postTime}>{postDate}</Text>
          </View>
          {item.category && (
            <View style={[styles.categoryBadge, { backgroundColor: CATEGORIES.find(c => c.id === item.category)?.color + '20' || '#eee' }]}>
              <Text style={[styles.categoryBadgeText, { color: CATEGORIES.find(c => c.id === item.category)?.color || '#666' }]}>
                {CATEGORIES.find(c => c.id === item.category)?.label}
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.postTitle}>{item.title}</Text>
        <Text style={styles.postContent} numberOfLines={3}>{item.content}</Text>

        {item.imageUrl && (
          <Image source={{ uri: item.imageUrl }} style={styles.postImage} resizeMode="cover" />
        )}

        <View style={styles.postFooter}>
          <View style={styles.reactionRow}>
            <TouchableOpacity
              style={[styles.interactionBtn, userReaction === 'thumbs-up' && styles.activeInteraction]}
              onPress={() => handleReaction(item.id, 'thumbs-up')}
            >
              <Ionicons
                name={userReaction === 'thumbs-up' ? 'thumbs-up' : 'thumbs-up-outline'}
                size={20}
                color={userReaction === 'thumbs-up' ? theme.colors.primary : theme.colors.secondaryText}
              />
              <Text style={[styles.interactionText, userReaction === 'thumbs-up' && styles.activeInteractionText]}>
                {reactionCounts['thumbs-up'] || 0}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.interactionBtn, userReaction === 'heart' && styles.activeInteraction]}
              onPress={() => handleReaction(item.id, 'heart')}
            >
              <Ionicons
                name={userReaction === 'heart' ? 'heart' : 'heart-outline'}
                size={20}
                color={userReaction === 'heart' ? theme.colors.danger : theme.colors.secondaryText}
              />
              <Text style={[styles.interactionText, userReaction === 'heart' && styles.activeInteractionText]}>
                {reactionCounts['heart'] || 0}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.interactionBtn} onPress={() => navigation.navigate('ForumDetail', { id: item.id })}>
              <Ionicons name="chatbubble-outline" size={20} color={theme.colors.secondaryText} />
              <Text style={styles.interactionText}>Comment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <FlatList
          data={filteredForums}
          renderItem={renderPost}
          keyExtractor={item => item.id}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={styles.listPadding}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={loading ? (
            <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbox-ellipses-outline" size={60} color={theme.colors.border} />
              <Text style={styles.emptyText}>Nenhuma discussão encontrada.</Text>
            </View>
          )}
        />
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('CreateForum')}
        >
          <Ionicons name="add" size={30} color="white" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  container: { flex: 1 },
  headerContent: { paddingHorizontal: theme.spacing.medium, paddingTop: theme.spacing.small },
  screenTitle: { fontSize: 28, fontWeight: 'bold', color: theme.colors.text, marginBottom: theme.spacing.small },
  categoryList: { paddingVertical: theme.spacing.small, marginBottom: theme.spacing.small },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    ...theme.shadows.light
  },
  activeCategoryChip: { backgroundColor: theme.colors.primary },
  categoryLabel: { marginLeft: 6, fontSize: 13, color: theme.colors.secondaryText, fontWeight: '600' },
  activeCategoryLabel: { color: 'white' },
  listPadding: { paddingBottom: 100 },
  postCard: {
    backgroundColor: theme.colors.card,
    marginHorizontal: theme.spacing.medium,
    marginBottom: theme.spacing.medium,
    borderRadius: theme.borderRadius.large,
    padding: theme.spacing.medium,
    ...theme.shadows.medium
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.small },
  authorPhoto: { width: 40, height: 40, borderRadius: 20, marginRight: 10 },
  authorInfo: { flex: 1 },
  authorName: { fontSize: 15, fontWeight: 'bold', color: theme.colors.text },
  postTime: { fontSize: 11, color: theme.colors.secondaryText },
  categoryBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  categoryBadgeText: { fontSize: 10, fontWeight: 'bold' },
  postTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.text, marginBottom: 6 },
  postContent: { fontSize: 14, color: theme.colors.text, lineHeight: 20, marginBottom: theme.spacing.small },
  postImage: { width: '100%', height: 200, borderRadius: theme.borderRadius.medium, marginBottom: theme.spacing.small },
  postFooter: { borderTopWidth: 1, borderTopColor: theme.colors.background, paddingTop: theme.spacing.small },
  reactionRow: { flexDirection: 'row', alignItems: 'center' },
  interactionBtn: { flexDirection: 'row', alignItems: 'center', marginRight: 20, paddingVertical: 5 },
  interactionText: { marginLeft: 5, fontSize: 13, color: theme.colors.secondaryText, fontWeight: '600' },
  activeInteractionText: { color: theme.colors.primary },
  fab: {
    position: 'absolute',
    bottom: 25,
    right: 25,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.medium
  },
  emptyContainer: { alignItems: 'center', marginTop: 60 },
  emptyText: { color: theme.colors.secondaryText, marginTop: 10, fontSize: 16 }
});
