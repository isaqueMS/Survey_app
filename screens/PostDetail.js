import React, { useState, useEffect, useContext } from 'react';
import { View, Text, Image, StyleSheet, FlatList, TextInput, TouchableOpacity, SafeAreaView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, increment } from 'firebase/firestore';
import { AuthContext } from '../createContext';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function PostDetail({ route, navigation }) {
  const { post } = route.params;
  const { user: authUser, userData } = useContext(AuthContext);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'forum_posts', post.id, 'comments'), orderBy('timestamp', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const commentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setComments(commentsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [post.id]);

  const handleSendComment = async () => {
    if (!commentText.trim()) return;

    try {
      const text = commentText;
      setCommentText('');
      
      await addDoc(collection(db, 'forum_posts', post.id, 'comments'), {
        authorId: authUser.uid,
        authorName: userData?.fullName || 'Usuário',
        authorPhoto: userData?.photoURL || 'https://via.placeholder.com/150',
        text: text,
        timestamp: serverTimestamp(),
      });

      // Incrementar contador de comentários no post
      await updateDoc(doc(db, 'forum_posts', post.id), {
        commentCount: increment(1)
      });
    } catch (error) {
      console.error("Erro ao comentar:", error);
    }
  };

  const renderComment = ({ item }) => {
    const timeAgo = item.timestamp ? formatDistanceToNow(item.timestamp.toDate(), { addSuffix: true, locale: ptBR }) : '';
    
    return (
      <View style={styles.commentItem}>
        <Image source={{ uri: item.authorPhoto || 'https://via.placeholder.com/150' }} style={styles.commentAvatar} />
        <View style={styles.commentBubble}>
          <Text style={styles.commentAuthorName}>{item.authorName}</Text>
          <Text style={styles.commentText}>{item.text}</Text>
        </View>
        <Text style={styles.commentTime}>{timeAgo}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Comentários</Text>
      </View>

      <FlatList
        data={comments}
        keyExtractor={item => item.id}
        renderItem={renderComment}
        ListHeaderComponent={() => (
          <View style={styles.postContext}>
            <View style={styles.postHeader}>
              <Image source={{ uri: post.authorPhoto || 'https://via.placeholder.com/150' }} style={styles.authorPhoto} />
              <View>
                <Text style={styles.authorName}>{post.authorName}</Text>
                <Text style={styles.timeAgo}>Post original</Text>
              </View>
            </View>
            <Text style={styles.postText}>{post.text}</Text>
            {post.imageUrl && <Image source={{ uri: post.imageUrl }} style={styles.postImage} />}
            <View style={styles.divider} />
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
  postText: { fontSize: 14, marginBottom: 10 },
  postImage: { width: '100%', height: 200, borderRadius: 10, marginBottom: 10 },
  divider: { height: 1, backgroundColor: '#dddfe2', marginTop: 10 },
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
