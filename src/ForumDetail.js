import React, { useEffect, useState, useCallback } from 'react';
import { ScrollView, SafeAreaView, StyleSheet, View, Text, Image, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, StatusBar } from 'react-native';
import { doc, getDoc, collection, addDoc, onSnapshot, serverTimestamp, getDocs, query, orderBy } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { theme } from '../theme';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import ptBR from 'date-fns/locale/pt-BR';

export default function ForumDetail({ route, navigation }) {
  const { id } = route.params;
  const [forum, setForum] = useState(null);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState('');
  const [users, setUsers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const currentUserId = auth.currentUser?.uid;

  const fetchData = useCallback(async () => {
    try {
      const docSnap = await getDoc(doc(db, 'forums', id));
      if (docSnap.exists()) {
        setForum({ id: docSnap.id, ...docSnap.data() });
      }

      const usersSnapshot = await getDocs(collection(db, 'users'));
      const usersData = {};
      usersSnapshot.forEach(doc => { usersData[doc.id] = doc.data(); });
      setUsers(usersData);

      setLoading(false);
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
    const q = query(collection(db, 'forums', id, 'comments'), orderBy('createdAt', 'asc'));
    const unsubscribeComments = onSnapshot(q, snapshot => {
      const commentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setComments(commentsData);
    });

    return () => unsubscribeComments();
  }, [id, fetchData]);

  const handleAddComment = async () => {
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'forums', id, 'comments'), {
        text: comment.trim(),
        createdAt: serverTimestamp(),
        userId: currentUserId,
      });
      setComment('');
    } catch (error) {
      console.error("Erro ao comentar:", error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const forumUser = users[forum?.userId] || {};

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>Discussion</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {forum && (
            <View style={styles.mainPost}>
              <View style={styles.postAuthor}>
                <Image
                  source={{ uri: forumUser.photoURL || 'https://via.placeholder.com/150' }}
                  style={styles.authorPhoto}
                />
                <View>
                  <Text style={styles.authorName}>{forumUser.fullName || 'Anonymous'}</Text>
                  <Text style={styles.postDate}>
                    {forum.createdAt ? formatDistanceToNow(forum.createdAt.toDate(), { locale: ptBR, addSuffix: true }) : ''}
                  </Text>
                </View>
              </View>

              <Text style={styles.title}>{forum.title}</Text>
              <Text style={styles.content}>{forum.content}</Text>
              {forum.imageUrl && (
                <Image source={{ uri: forum.imageUrl }} style={styles.postImage} resizeMode="cover" />
              )}
            </View>
          )}

          <View style={styles.commentsSection}>
            <Text style={styles.commentsTitle}>Replies ({comments.length})</Text>

            {comments.map((item) => {
              const user = users[item.userId] || {};
              const isMine = item.userId === currentUserId;
              const date = item.createdAt ? formatDistanceToNow(item.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'just now';

              return (
                <View key={item.id} style={[styles.commentWrapper, isMine && styles.myCommentWrapper]}>
                  {!isMine && (
                    <Image source={{ uri: user.photoURL || 'https://via.placeholder.com/150' }} style={styles.commentAuthorPhoto} />
                  )}
                  <View style={[styles.commentBubble, isMine && styles.myCommentBubble]}>
                    <View style={styles.commentHeader}>
                      <Text style={[styles.commentName, isMine && styles.myCommentName]}>
                        {isMine ? 'You' : (user.fullName || 'Anonymous')}
                      </Text>
                      <Text style={styles.commentDate}>{date}</Text>
                    </View>
                    <Text style={[styles.commentText, isMine && styles.myCommentText]}>{item.text}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            placeholder="Write a reply..."
            value={comment}
            onChangeText={setComment}
            placeholderTextColor={theme.colors.secondaryText}
            style={styles.input}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, !comment.trim() && styles.disabledSend]}
            onPress={handleAddComment}
            disabled={!comment.trim() || submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Ionicons name="send" size={20} color="white" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.card },
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 56,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  headerTitle: { fontSize: 17, fontWeight: 'bold', color: theme.colors.text },
  backBtn: { padding: 4 },
  scrollContent: { padding: 16, paddingBottom: 100 },
  mainPost: { marginBottom: 24 },
  postAuthor: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  authorPhoto: { width: 44, height: 44, borderRadius: 22, marginRight: 12 },
  authorName: { fontSize: 16, fontWeight: 'bold', color: theme.colors.text },
  postDate: { fontSize: 12, color: theme.colors.secondaryText },
  title: { fontSize: 22, fontWeight: 'bold', color: theme.colors.text, marginBottom: 12 },
  content: { fontSize: 16, color: theme.colors.text, lineHeight: 24, marginBottom: 16 },
  postImage: { width: '100%', height: 220, borderRadius: theme.borderRadius.large, backgroundColor: '#eee' },

  commentsSection: { marginTop: 8 },
  commentsTitle: { fontSize: 14, fontWeight: 'bold', color: theme.colors.secondaryText, marginBottom: 16, textTransform: 'uppercase' },
  commentWrapper: { flexDirection: 'row', marginBottom: 16, maxWidth: '85%' },
  myCommentWrapper: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  commentAuthorPhoto: { width: 32, height: 32, borderRadius: 16, marginRight: 8 },
  commentBubble: {
    backgroundColor: '#F2F2F7',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopLeftRadius: 0,
  },
  myCommentBubble: {
    backgroundColor: theme.colors.primary,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 0,
  },
  commentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  commentName: { fontSize: 13, fontWeight: '700', color: theme.colors.text, marginRight: 10 },
  myCommentName: { color: 'rgba(255,255,255,0.7)' },
  commentDate: { fontSize: 10, color: theme.colors.secondaryText },
  commentText: { fontSize: 15, color: theme.colors.text, lineHeight: 20 },
  myCommentText: { color: 'white' },

  inputContainer: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderTopColor: '#F2F2F7',
  },
  input: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 15,
    maxHeight: 100
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10
  },
  disabledSend: { opacity: 0.5 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});
