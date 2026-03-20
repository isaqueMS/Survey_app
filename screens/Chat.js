import React, { useState, useCallback, useEffect, useContext, useRef } from 'react';
import { GiftedChat, Bubble, Send, InputToolbar, Actions, MessageImage } from 'react-native-gifted-chat';
import { db, storage } from '../firebase';
import { collection, addDoc, orderBy, query, onSnapshot, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { View, Image, StyleSheet, ActivityIndicator, TouchableOpacity, Alert, RefreshControl, Modal, Pressable, Dimensions, SafeAreaView, TextInput, Text, KeyboardAvoidingView, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import EmojiPicker from 'rn-emoji-keyboard';
import { AuthContext } from '../createContext';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

const Chat = () => {
  const { user: authUser, userData } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');
  const [inputText, setInputText] = useState('');
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [stickers, setStickers] = useState([]);

  // Formata o usuário para o GiftedChat
  const currentUserChat = {
    _id: authUser?.uid || 'anonymous',
    name: userData?.fullName || authUser?.email || 'Usuário',
    avatar: userData?.photoURL || 'https://via.placeholder.com/150',
  };

  useEffect(() => {
    // Carrega stickers locais
    try {
      const stickersData = require('../assets/stickers.json');
      setStickers(stickersData);
    } catch (e) {
      console.log("Erro ao carregar stickers:", e);
    }

    const messagesQuery = query(collection(db, 'chats'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
      const freshMessages = snapshot.docs.map(doc => {
        const data = doc.data();
        const createdAt = data.createdAt ? (data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt)) : new Date();
        
        return {
          _id: doc.id,
          text: data.text || '',
          createdAt: createdAt,
          user: data.user || { _id: 'unknown', name: 'Usuário' },
          image: data.image || null,
          sticker: data.sticker || null,
          reactions: data.reactions || {},
        };
      });

      setMessages(freshMessages);
      setLoading(false);
    }, (error) => {
      console.error("Erro no chat:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const onSend = useCallback(async (newMessages = []) => {
    const message = newMessages[0];
  
    try {
      await addDoc(collection(db, 'chats'), {
        ...message,
        createdAt: serverTimestamp(),
        reactions: {},
      });
    } catch (error) {
      console.error('Erro ao enviar: ', error);
    }
  }, []);

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      uploadImage(result.assets[0].uri);
    }
  };

  const uploadImage = async (uri) => {
    try {
      setLoading(true);
      const response = await fetch(uri);
      const blob = await response.blob();
      const filename = `chat/${Date.now()}.jpg`;
      const storageRef = ref(storage, filename);
      
      await uploadBytes(storageRef, blob);
      const url = await getDownloadURL(storageRef);
      
      onSend([{
        _id: Date.now().toString(),
        text: '',
        createdAt: new Date(),
        user: currentUserChat,
        image: url,
      }]);
    } catch (error) {
      Alert.alert("Erro", "Falha ao enviar imagem.");
    } finally {
      setLoading(false);
    }
  };

  const sendSticker = (url) => {
    onSend([{
      _id: Date.now().toString(),
      text: '',
      createdAt: new Date(),
      user: currentUserChat,
      sticker: url,
    }]);
    setShowStickers(false);
  };

  const handleEmojiSelect = (emoji) => {
    setInputText(prev => prev + emoji.emoji);
  };

  const renderBubble = (props) => {
    return (
      <Bubble
        {...props}
        wrapperStyle={{
          right: {
            backgroundColor: '#dcf8c6',
            borderRadius: 15,
            padding: 2,
            elevation: 1,
          },
          left: {
            backgroundColor: '#fff',
            borderRadius: 15,
            padding: 2,
            elevation: 1,
          },
        }}
        textStyle={{
          right: { color: '#000' },
          left: { color: '#000' },
        }}
      />
    );
  };

  const renderMessageImage = (props) => {
    return (
      <TouchableOpacity onPress={() => {
        setSelectedImage(props.currentMessage.image);
        setModalVisible(true);
      }}>
        <MessageImage {...props} imageStyle={styles.messageImage} />
      </TouchableOpacity>
    );
  };

  const renderCustomView = (props) => {
    if (props.currentMessage.sticker) {
      return (
        <View style={styles.stickerContainer}>
          <Image source={{ uri: props.currentMessage.sticker }} style={styles.stickerImage} />
        </View>
      );
    }
    return null;
  };

  const renderSend = (props) => {
    return (
      <Send {...props} containerStyle={styles.sendContainer}>
        <View style={styles.sendIconCircle}>
          <MaterialIcons name="send" size={24} color="#fff" />
        </View>
      </Send>
    );
  };

  const renderInputToolbar = (props) => {
    return (
      <InputToolbar
        {...props}
        containerStyle={styles.inputToolbar}
        primaryStyle={{ alignItems: 'center' }}
      />
    );
  };

  const renderActions = (props) => {
    return (
      <View style={styles.actionsContainer}>
        <TouchableOpacity onPress={() => setIsEmojiPickerOpen(true)} style={styles.actionButton}>
          <MaterialIcons name="insert-emoticon" size={24} color="#54656f" />
        </TouchableOpacity>
        <TouchableOpacity onPress={handlePickImage} style={styles.actionButton}>
          <MaterialIcons name="attach-file" size={24} color="#54656f" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setShowStickers(!showStickers)} style={styles.actionButton}>
          <MaterialIcons name="sticky-note-2" size={24} color={showStickers ? "#25D366" : "#54656f"} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Estilo WhatsApp */}
      <LinearGradient colors={['#075e54', '#128c7e']} style={styles.header}>
        <View style={styles.headerContent}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
          <Image source={{ uri: 'https://via.placeholder.com/150' }} style={styles.headerAvatar} />
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Grupo SGTO</Text>
            <Text style={styles.headerSubtitle}>Online</Text>
          </View>
          <View style={styles.headerIcons}>
            <MaterialIcons name="videocam" size={24} color="#fff" style={styles.headerIcon} />
            <MaterialIcons name="call" size={24} color="#fff" style={styles.headerIcon} />
            <MaterialIcons name="more-vert" size={24} color="#fff" />
          </View>
        </View>
      </LinearGradient>

      <View style={{ flex: 1 }}>
        <Image 
          source={{ uri: 'https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png' }} 
          style={StyleSheet.absoluteFill} 
          resizeMode="cover"
        />
        <GiftedChat
          messages={messages}
          onSend={onSend}
          user={currentUserChat}
          renderBubble={renderBubble}
          renderMessageImage={renderMessageImage}
          renderCustomView={renderCustomView}
          renderSend={renderSend}
          renderInputToolbar={renderInputToolbar}
          renderActions={renderActions}
          placeholder="Mensagem"
          alwaysShowSend
          scrollToBottom
          infiniteScroll
          loadEarlier={loading}
          text={inputText}
          onInputTextChanged={setInputText}
          renderChatFooter={() => showStickers && (
            <View style={styles.stickersPanel}>
              {stickers.map(s => (
                <TouchableOpacity key={s.id} onPress={() => sendSticker(s.url)}>
                  <Image source={{ uri: s.url }} style={styles.stickerThumb} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        />
      </View>

      {/* Emoji Picker */}
      <EmojiPicker
        onEmojiSelected={handleEmojiSelect}
        open={isEmojiPickerOpen}
        onClose={() => setIsEmojiPickerOpen(false)}
      />

      {/* Visualizador de Imagem (Manual) */}
      <Modal visible={modalVisible} transparent={true} animationType="fade">
        <View style={styles.fullImageContainer}>
          <TouchableOpacity style={styles.closeFullImage} onPress={() => setModalVisible(false)}>
            <MaterialIcons name="close" size={30} color="#fff" />
          </TouchableOpacity>
          <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" />
          <View style={styles.imageFooter}>
             <TextInput 
                placeholder="Adicione uma legenda..." 
                placeholderTextColor="#ced4da" 
                style={styles.captionInput}
             />
             <TouchableOpacity style={styles.sendCaption}>
                <Ionicons name="send" size={24} color="#fff" />
             </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {Platform.OS === 'android' && <KeyboardAvoidingView behavior="padding" />}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#efe7dd',
  },
  header: {
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 15,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
  },
  headerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginHorizontal: 10,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.8,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    marginRight: 15,
  },
  inputToolbar: {
    borderTopWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 5,
    paddingBottom: 5,
  },
  sendContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },
  sendIconCircle: {
    backgroundColor: '#128c7e',
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 5,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    marginLeft: 10,
  },
  actionButton: {
    padding: 8,
  },
  messageImage: {
    width: width * 0.7,
    height: width * 0.7,
    borderRadius: 10,
  },
  stickerContainer: {
    padding: 5,
  },
  stickerImage: {
    width: 120,
    height: 120,
  },
  stickersPanel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#fff',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    maxHeight: 200,
  },
  stickerThumb: {
    width: 60,
    height: 60,
    margin: 5,
  },
  fullImageContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  fullImage: {
    width: width,
    height: height * 0.7,
  },
  closeFullImage: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
  },
  imageFooter: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    flexDirection: 'row',
    padding: 15,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
  },
  captionInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 25,
    paddingHorizontal: 20,
    color: '#fff',
    height: 45,
  },
  sendCaption: {
    marginLeft: 15,
    backgroundColor: '#128c7e',
    padding: 10,
    borderRadius: 25,
  }
});

export default Chat;
