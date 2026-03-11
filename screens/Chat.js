import React, { useState, useCallback, useEffect } from 'react';
import { GiftedChat } from 'react-native-gifted-chat';
import { db, storage } from '../firebase';
import { collection, addDoc, orderBy, query, onSnapshot, getDocs, doc, getDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { View, Image, StyleSheet, ActivityIndicator, TouchableOpacity, Alert, RefreshControl, Modal, Pressable, Dimensions, SafeAreaView, TextInput } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ImageViewer from 'react-native-image-zoom-viewer';
import { getDataFromCache, storeDataInCache } from '../components/cache';

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    const auth = getAuth();
    const currentUser = auth.currentUser;

    if (currentUser) {
      const fetchUserData = async () => {
        try {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setUser({
              _id: currentUser.uid,
              name: userData.fullName || 'Nome não disponível',
              avatar: userData.photoURL || 'https://via.placeholder.com/150',
            });
          }
        } catch (error) {
          console.error('Erro ao buscar dados do usuário:', error);
        } finally {
          setLoading(false);
        }
      };
      fetchUserData();
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadMessages = async () => {
      setLoading(true);
  
      // Carrega as mensagens do cache
      const cachedMessages = await getDataFromCache('chat-messages');
      if (cachedMessages) {
        setMessages(cachedMessages);
      }
  
      // Carrega as mensagens do Firebase
      const messagesQuery = query(collection(db, 'chats'), orderBy('createdAt', 'desc'));
  
      const unsubscribe = onSnapshot(messagesQuery, async (snapshot) => {
        const freshMessages = snapshot.docs.map(doc => ({
          _id: doc.id,
          text: doc.data().text || '',
          createdAt: doc.data().createdAt.toDate(),
          user: doc.data().user,
          image: doc.data().image || null,
        }));
  
        setMessages(freshMessages);
  
        // Armazena as mensagens no cache
        await storeDataInCache('chat-messages', freshMessages);
      });
  
      setLoading(false);
  
      return () => unsubscribe();
    };
  
    loadMessages();
  }, []);
  const onSend = useCallback(async (messages = []) => {
    const { _id, createdAt, text = '', user, image = null } = messages[0];
  
    try {
      await addDoc(collection(db, 'chats'), {
        _id,
        createdAt,
        text,
        user,
        image,
      });
  
      console.log('Mensagem enviada com sucesso');
  
      // Atualiza o cache com a nova mensagem
      const updatedMessages = [messages[0], ...messages];
      await storeDataInCache('chat-messages', updatedMessages);
  
    } catch (error) {
      console.error('Erro ao enviar mensagem: ', error);
    }
  }, []);

  const handleImagePicker = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permissão Necessária', 'Você precisa permitir o acesso às fotos!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled && result.assets && result.assets[0] && result.assets[0].uri) {
      const uri = result.assets[0].uri;

      try {
        const blob = await convertUriToBlob(uri);
        const filename = uri.split('/').pop();
        const storageRef = ref(storage, `images/${filename}`);

        await uploadBytes(storageRef, blob);
        const imageUrl = await getDownloadURL(storageRef);

        console.log('Imagem carregada com sucesso: ', imageUrl);

        const message = {
          _id: new Date().getTime().toString(),
          createdAt: new Date(),
          user,
          image: imageUrl,
        };

        onSend([message]);
      } catch (error) {
        console.error("Erro ao enviar imagem: ", error);
        Alert.alert('Erro', 'Falha ao enviar imagem.');
      }
    } else {
      Alert.alert('Nenhuma Imagem Selecionada', 'Você não selecionou nenhuma imagem.');
    }
  };

  const convertUriToBlob = async (uri) => {
    try {
      const response = await fetch(uri);
      if (!response.ok) {
        throw new Error('Erro ao carregar imagem: ' + response.status);
      }
      return await response.blob();
    } catch (error) {
      console.error('Erro ao converter URI em Blob:', error);
      throw error;
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const messagesQuery = query(collection(db, 'chats'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(messagesQuery);
      setMessages(snapshot.docs.map(doc => ({
        _id: doc.id,
        text: doc.data().text || '',
        createdAt: doc.data().createdAt.toDate(),
        user: doc.data().user,
        image: doc.data().image || null,
      })));
    } catch (error) {
      console.error('Erro ao atualizar mensagens:', error);
    }
    setRefreshing(false);
  };

  const renderAvatar = (props) => {
    if (props.currentMessage.user && props.currentMessage.user.avatar) {
      return (
        <View style={styles.avatarContainer}>
          <Image source={{ uri: props.currentMessage.user.avatar }} style={styles.avatar} />
        </View>
      );
    }
    return null;
  };

  const renderMessageImage = (props) => {
    if (props.currentMessage.image) {
      return (
        <TouchableOpacity onPress={() => {
          setSelectedImage(props.currentMessage.image);
          setModalVisible(true);
        }}>
          <Image
            source={{ uri: props.currentMessage.image }}
            style={styles.messageImage}
          />
        </TouchableOpacity>
      );
    }
    return null;
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedImage('');
  };

  if (loading) {
    return <ActivityIndicator size="large" color="#25D366" />;
  }

  if (!user) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <GiftedChat
        messages={messages}
        onSend={(messages) => onSend(messages)}
        user={user}
        renderAvatar={renderAvatar}
        renderMessageImage={renderMessageImage}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
        showUserAvatar
        placeholder="Escreva uma mensagem..."
        locale="pt-BR"
        renderInputToolbar={(props) => (
          <View style={styles.inputContainer}>
            <TouchableOpacity onPress={handleImagePicker} style={styles.imagePickerButton}>
              <Icon name="attach-file" size={24} color="#25D366" />
            </TouchableOpacity>
            <TextInput
              style={styles.textInput}
              placeholder="Digite uma mensagem"
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => {
                if (text.trim()) {
                  onSend([{ _id: new Date().getTime().toString(), createdAt: new Date(), text, user }]);
                  setText('');
                }
              }}
              accessibilityLabel="Campo de texto da mensagem"
              accessibilityHint="Digite sua mensagem e pressione enviar"
              accessible={true}
            />
            <TouchableOpacity onPress={() => {
              if (text.trim()) {
                onSend([{ _id: new Date().getTime().toString(), createdAt: new Date(), text, user }]);
                setText('');
              }
            }} style={styles.sendButton}>
              <Icon name="send" size={24} color="#25D366" />
            </TouchableOpacity>
          </View>
        )}
      />
      <Modal
        visible={modalVisible}
        transparent={true}
        onRequestClose={closeModal}
        animationType="fade"
      >
        <Pressable style={styles.modalBackground} onPress={closeModal}>
          <View style={styles.imageContainer}>
            <ImageViewer
              imageUrls={[{ url: selectedImage }]}
              enableImageZoom={true}
              enableSwipeDown={true}
              onCancel={closeModal}
              backgroundColor="rgba(0,0,0,0.8)"
            />
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ece5dd',
    paddingBottom:15,
  },
  avatarContainer: {
    marginRight: 5,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    paddingEnd: 16,
    backgroundColor: '#ece5dd',
    borderTopColor: '#ece5dd',
  },
  imagePickerButton: {
    padding: 8,
  },
  textInput: {
    flex: 1,
    marginHorizontal: 8,
    marginBottom: 8, // Adiciona espaço extra abaixo do TextInput
    borderRadius: 20,
    borderColor: '#ddd',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f0f0f0',
    fontSize: 16, // Aumenta o tamanho da fonte
  },
  sendButton: {
    padding: 8,
  },
  messageImage: {
    width: Dimensions.get('window').width * 0.65,
    height: 200,
    borderRadius: 12,
    margin: 5,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default Chat;
