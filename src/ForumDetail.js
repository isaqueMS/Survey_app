import React, { useState, useEffect, useContext } from 'react';
import { View, Text, Image, StyleSheet, FlatList, TextInput, TouchableOpacity, SafeAreaView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, increment } from 'firebase/firestore';
import { AuthContext } from '../createContext';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function ForumDetail({ route, navigation }) {
  const { id } = route.params; // Recebe o ID do post
  const { user: authUser, userData } = useContext(AuthContext);
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Escutar o post específico
    const postRef = doc(db, 'forums', id);
    const unsubscribePost = onSnapshot(postRef, (docSnap) => {
      if (docSnap.exists()) {
        setPost({ id: docSnap.id, ...docSnap.data() });
      }
    });

    // Escutar comentários
    const q = query(collection(db, 'forums', id, 'comments'), orderBy('createdAt', 'asc'));
    const unsubscribeComments = onSnapshot(q, (snapshot) => {
      const commentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setComments(commentsData);
      setLoading(false);
    });

    return () => {
      unsubscribePost();
      unsubscribeComments();
    };
  }, [id]);

  const handleSendComment = async () => {
    if (!commentText.trim()) return;

    try {
      const text = commentText;
      setCommentText('');
      
      await addDoc(collection(db, 'forums', id, 'comments'), {
        userId: authUser.uid,
        authorName: userData?.fullName || 'Usuário',
        authorPhoto: userData?.photoURL || 'https://via.placeholder.com/150',
        text: text,
        createdAt: serverTimestamp(),
      });

      // Incrementar contador de comentários no post
      await updateDoc(doc(db, 'forums', id), {
        commentCount: increment(1)
      });
    } catch (error) {
      console.error("Erro ao comentar:", error);
    }
  };

  const renderComment = ({ item }) => {
    const timeAgo = item.createdAt ? formatDistanceToNow(item.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : '';
    
    return (
      <View style={styles.commentItem}>
        <Image source={{ uri: item.authorPhoto || 'https://via.placeholder.com/150' }} style={styles.commentAvatar} />
        <View style={styles.commentBubble}>
          <Text style={styles.commentAuthorName}>{item.authorName || 'Usuário'}</Text>
          <Text style={styles.commentText}>{item.text}</Text>
        </View>
        <Text style={styles.commentTime}>{timeAgo}</Text>
      </View>
    );
  };

  if (loading && !post) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={theme?.colors?.primary || '#1877f2'} />
        </View>
      );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Publicação</Text>
      </View>

      <FlatList
        data={comments}
        keyExtractor={item => item.id}
        renderItem={renderComment}
        ListHeaderComponent={() => post && (
          <View style={styles.postContext}>
            <View style={styles.postHeader}>
              <Image source={{ uri: post.authorPhoto || 'https://via.placeholder.com/150' }} style={styles.authorPhoto} />
              <View>
                <Text style={styles.authorName}>{post.authorName || 'Usuário'}</Text>
                <Text style={styles.timeAgo}>
                  {post.createdAt ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : ''}
                </Text>
              </View>
            </View>
            <Text style={styles.postText}>{post.content}</Text>
            {post.imageUrl && <Image source={{ uri: post.imageUrl }} style={styles.postImage} />}
            <View style={styles.divider} />
            <Text style={styles.commentsTitle}>Comentários ({comments.length})</Text>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 20 }}
      />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={80}>
        <View style={styles.inputContainer}>
          <Image source={{ uri: userData?.photoURL || 'https://via.placeholder.com/150' }} style={styles.inputAvatar} />
          <TextInput
            style={styles.input}
            placeholder="Escreva um comentário..."
            value={commentText}
            onChangeText={setCommentText}
            multiline
          />
          <TouchableOpacity onPress={handleSendComment} disabled={!commentText.trim()}>
            <Ionicons name="send" size={24} color={commentText.trim() ? "#1877f2" : "#bcc0c4"} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#dddfe2',
  },
  backButton: { marginRight: 15 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  postContext: { padding: 15 },
  postHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  authorPhoto: { width: 35, height: 35, borderRadius: 17.5, marginRight: 10 },
  authorName: { fontWeight: 'bold' },
  timeAgo: { fontSize: 12, color: '#65676b' },
  postText: { fontSize: 14, marginBottom: 10, lineHeight: 20 },
  postImage: { width: '100%', height: 250, borderRadius: 10, marginBottom: 10 },
  divider: { height: 1, backgroundColor: '#dddfe2', marginTop: 10, marginBottom: 15 },
  commentsTitle: { fontWeight: 'bold', color: '#65676b', marginBottom: 10 },
  commentItem: { paddingHorizontal: 15, paddingVertical: 8 },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, marginBottom: 4 },
  commentBubble: {
    backgroundColor: '#f0f2f5',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    marginLeft: 40,
    marginTop: -30,
    maxWidth: '80%',
  },
  commentAuthorName: { fontWeight: 'bold', fontSize: 13, color: '#000' },
  commentText: { fontSize: 14, color: '#050505' },
  commentTime: { fontSize: 11, color: '#65676b', marginLeft: 52, marginTop: 4 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#dddfe2',
    backgroundColor: '#fff',
  },
  inputAvatar: { width: 35, height: 35, borderRadius: 17.5, marginRight: 10 },
  input: {
    flex: 1,
    backgroundColor: '#f0f2f5',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
    maxHeight: 100,
  },
});
