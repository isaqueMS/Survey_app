import React, { useState, useEffect, useCallback, useContext } from 'react';
import { View, Text, Image, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, SafeAreaView, TextInput, Modal, Alert, Dimensions, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { db, storage } from '../firebase';
import { collection, doc, query, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc, updateDoc } from 'firebase/firestore';
import { theme } from '../theme';
import { Ionicons, MaterialIcons, FontAwesome5, AntDesign } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { AuthContext } from '../createContext';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const { width } = Dimensions.get('window');

export default function Forum({ navigation }) {
  const { user: authUser, userData } = useContext(AuthContext);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    // Usamos a coleção 'forums' que já existia no projeto
    const q = query(collection(db, 'forums'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPosts(postsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      setPostImage(result.assets[0].uri);
    }
  };

  const handleCreatePost = async () => {
    if (!postText.trim() && !postImage) {
      Alert.alert("Aviso", "Escreva algo ou selecione uma imagem.");
      return;
    }

    setUploading(true);
    let imageUrl = null;

    try {
      if (postImage) {
        const response = await fetch(postImage);
        const blob = await response.blob();
        const storageRef = ref(storage, `forums/${Date.now()}.jpg`);
        await uploadBytes(storageRef, blob);
        imageUrl = await getDownloadURL(storageRef);
      }

      await addDoc(collection(db, 'forums'), {
        userId: authUser.uid,
        authorName: userData?.fullName || 'Usuário',
        authorPhoto: userData?.photoURL || 'https://via.placeholder.com/150',
        content: postText,
        title: postText.substring(0, 30) + (postText.length > 30 ? '...' : ''), // Mantendo campo title para compatibilidade
        imageUrl: imageUrl,
        createdAt: serverTimestamp(),
        reactions: {},
        commentCount: 0,
        category: 'geral'
      });

      setPostText('');
      setPostImage(null);
      setIsModalOpen(false);
    } catch (error) {
       console.error("Erro ao criar post:", error);
      Alert.alert("Erro", "Falha ao criar post.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePost = async (postId, authorId) => {
    if (authUser.uid !== authorId) return;

    Alert.alert(
      "Deletar Post",
      "Tem certeza que deseja remover este post?",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Deletar", style: "destructive", onPress: async () => {
          await deleteDoc(doc(db, 'forums', postId));
        }}
      ]
    );
  };

  const handleLikePost = async (postId, currentReactions = {}) => {
    const newReactions = { ...currentReactions };
    if (newReactions[authUser.uid]) {
      delete newReactions[authUser.uid];
    } else {
      newReactions[authUser.uid] = "❤️";
    }
    await updateDoc(doc(db, 'forums', postId), { reactions: newReactions });
  };

  const renderPost = ({ item }) => {
    const timeAgo = item.createdAt ? formatDistanceToNow(item.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : '';
    const isAuthor = authUser.uid === item.userId;
    const isLiked = item.reactions && item.reactions[authUser.uid];

    return (
      <View style={styles.postCard}>
        <View style={styles.postHeader}>
          <Image source={{ uri: item.authorPhoto || 'https://via.placeholder.com/150' }} style={styles.authorPhoto} />
          <View style={styles.headerInfo}>
            <Text style={styles.authorName}>{item.authorName || 'Usuário'}</Text>
            <Text style={styles.timeAgo}>{timeAgo}</Text>
          </View>
          {isAuthor && (
            <TouchableOpacity onPress={() => handleDeletePost(item.id, item.userId)}>
              <MaterialIcons name="more-horiz" size={24} color="#65676b" />
            </TouchableOpacity>
          )}
        </View>

        {item.content ? <Text style={styles.postText}>{item.content}</Text> : null}
        
        {item.imageUrl && (
          <Image source={{ uri: item.imageUrl }} style={styles.postImage} resizeMode="cover" />
        )}

        <View style={styles.statsRow}>
          <View style={styles.reactionCount}>
            <AntDesign name="heart" size={14} color="#fa3e3e" />
            <Text style={styles.statsText}>{Object.keys(item.reactions || {}).length}</Text>
          </View>
          <Text style={styles.statsText}>{item.commentCount || 0} comentários</Text>
        </View>

        <View style={styles.actionDivider} />
        
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionButton} onPress={() => handleLikePost(item.id, item.reactions)}>
            <AntDesign name={isLiked ? "heart" : "hearto"} size={20} color={isLiked ? "#fa3e3e" : "#65676b"} />
            <Text style={[styles.actionText, isLiked && { color: "#fa3e3e" }]}>Amei</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={() => navigation.navigate('ForumDetail', { id: item.id })}
          >
            <FontAwesome5 name="comment-alt" size={18} color="#65676b" />
            <Text style={styles.actionText}>Comentar</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton}>
            <FontAwesome5 name="share" size={18} color="#65676b" />
            <Text style={styles.actionText}>Partilhar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerForum}>
        <Text style={styles.brand}>SGTO Forum</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconCircle}><Ionicons name="search" size={20} color="#000" /></TouchableOpacity>
          <TouchableOpacity style={styles.iconCircle}><FontAwesome5 name="facebook-messenger" size={20} color="#000" /></TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={posts}
        keyExtractor={item => item.id}
        renderItem={renderPost}
        ListHeaderComponent={() => (
          <View style={styles.createPostBar}>
            <Image source={{ uri: userData?.photoURL || 'https://via.placeholder.com/150' }} style={styles.authorPhotoThumb} />
            <TouchableOpacity style={styles.inputPlaceholder} onPress={() => setIsModalOpen(true)}>
              <Text style={styles.placeholderText}>No que você está pensando?</Text>
            </TouchableOpacity>
            <View style={styles.verticalDivider} />
            <TouchableOpacity onPress={handlePickImage}>
              <Ionicons name="images" size={24} color="#45bd62" />
            </TouchableOpacity>
          </View>
        )}
        refreshing={refreshing}
        onRefresh={() => {}}
        contentContainerStyle={{ paddingBottom: 100 }}
      />

      <Modal visible={isModalOpen} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
           <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                  <Ionicons name="close" size={28} color="#000" />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>Criar publicação</Text>
                <TouchableOpacity onPress={handleCreatePost} disabled={uploading}>
                  <Text style={[styles.postButton, (uploading || (!postText && !postImage)) && { color: '#bcc0c4' }]}>PUBLICAR</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalContent}>
                 <View style={styles.userRow}>
                    <Image source={{ uri: userData?.photoURL || 'https://via.placeholder.com/150' }} style={styles.authorPhoto} />
                    <View>
                      <Text style={styles.authorName}>{userData?.fullName}</Text>
                      <View style={styles.privacyBadge}>
                        <Ionicons name="people" size={12} color="#65676b" />
                        <Text style={styles.privacyText}>Amigos</Text>
                        <Ionicons name="caret-down" size={12} color="#65676b" />
                      </View>
                    </View>
                 </View>

                 <TextInput
                    placeholder="No que você está pensando?"
                    style={styles.mainInput}
                    multiline
                    value={postText}
                    onChangeText={setPostText}
                    autoFocus
                 />

                 {postImage && (
                   <View style={styles.previewImageContainer}>
                     <Image source={{ uri: postImage }} style={styles.previewImage} />
                     <TouchableOpacity style={styles.removeImage} onPress={() => setPostImage(null)}>
                       <Ionicons name="close-circle" size={24} color="#fff" />
                     </TouchableOpacity>
                   </View>
                 )}
              </ScrollView>

              <View style={styles.modalFooter}>
                 <Text style={styles.footerLabel}>Adicionar à sua publicação</Text>
                 <View style={styles.footerIcons}>
                    <TouchableOpacity onPress={handlePickImage}><Ionicons name="images" size={28} color="#45bd62" /></TouchableOpacity>
                    <TouchableOpacity><Ionicons name="person-add" size={28} color="#1877f2" /></TouchableOpacity>
                    <TouchableOpacity><Ionicons name="happy" size={28} color="#f7b928" /></TouchableOpacity>
                    <TouchableOpacity><Ionicons name="location" size={28} color="#f5533d" /></TouchableOpacity>
                 </View>
              </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5' },
  headerForum: {
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
  },
  brand: { fontSize: 24, fontWeight: 'bold', color: '#1877f2' },
  headerIcons: { flexDirection: 'row' },
  iconCircle: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    backgroundColor: '#f0f2f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  createPostBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    marginTop: 1,
    marginBottom: 10,
  },
  authorPhotoThumb: { width: 40, height: 40, borderRadius: 20 },
  inputPlaceholder: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: '#dddfe2',
    borderRadius: 20,
    justifyContent: 'center',
    paddingHorizontal: 15,
    marginHorizontal: 10,
  },
  placeholderText: { color: '#65676b' },
  verticalDivider: { width: 1, height: 24, backgroundColor: '#dddfe2', marginRight: 10 },
  postCard: { backgroundColor: '#fff', marginBottom: 10, paddingVertical: 12 },
  postHeader: { flexDirection: 'row', paddingHorizontal: 12, alignItems: 'center', marginBottom: 10 },
  authorPhoto: { width: 40, height: 40, borderRadius: 20 },
  headerInfo: { flex: 1, marginLeft: 10 },
  authorName: { fontWeight: 'bold', fontSize: 16 },
  timeAgo: { color: '#65676b', fontSize: 12 },
  postText: { paddingHorizontal: 12, fontSize: 15, marginBottom: 10, lineHeight: 20 },
  postImage: { width: width, height: 300 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  reactionCount: { flexDirection: 'row', alignItems: 'center' },
  statsText: { color: '#65676b', fontSize: 13, marginLeft: 5 },
  actionDivider: { height: 1, backgroundColor: '#dddfe2', marginHorizontal: 12 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 5 },
  actionButton: { flexDirection: 'row', alignItems: 'center', padding: 8 },
  actionText: { color: '#65676b', fontWeight: '600', marginLeft: 8 },
  modalContainer: { flex: 1, backgroundColor: '#fff' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#dddfe2',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold' },
  postButton: { color: '#1877f2', fontWeight: 'bold' },
  modalContent: { flex: 1, padding: 15 },
  userRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  privacyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ebedf0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 5,
    marginTop: 4,
  },
  privacyText: { fontSize: 12, fontWeight: '600', color: '#65676b', marginHorizontal: 4 },
  mainInput: { fontSize: 20, minHeight: 100, textAlignVertical: 'top' },
  previewImageContainer: { position: 'relative', marginTop: 10 },
  previewImage: { width: '100%', height: 250, borderRadius: 10 },
  removeImage: { position: 'absolute', top: 10, right: 10 },
  modalFooter: {
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#dddfe2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLabel: { fontWeight: 'bold', color: '#000' },
  footerIcons: { flexDirection: 'row' },
});
