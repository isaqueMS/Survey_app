import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, ScrollView, ActivityIndicator, SafeAreaView, KeyboardAvoidingView, Platform, StatusBar } from 'react-native';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, storage, auth } from '../firebase';
import { theme } from '../theme';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

const CATEGORIES = [
  { id: 'tecnico', label: 'Técnico', icon: 'construct' },
  { id: 'adm', label: 'Administrativo', icon: 'business' },
  { id: 'geral', label: 'Geral', icon: 'megaphone' },
];

export default function CreateForumScreen({ navigation }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('geral');
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleCreateForum = async () => {
    if (!title.trim() || !content.trim()) {
      alert("Por favor, preencha o título e o conteúdo.");
      return;
    }

    setLoading(true);
    let imageUrl = '';
    const userId = auth.currentUser?.uid;

    try {
      if (image) {
        const imageRef = ref(storage, `forums/${Date.now()}.jpg`);
        const response = await fetch(image);
        const blob = await response.blob();
        await uploadBytes(imageRef, blob);
        imageUrl = await getDownloadURL(imageRef);
      }

      await addDoc(collection(db, 'forums'), {
        title: title.trim(),
        content: content.trim(),
        category,
        imageUrl,
        userId,
        createdAt: serverTimestamp(),
        reactions: {}
      });

      navigation.goBack();
    } catch (error) {
      console.error('Erro ao criar fórum:', error);
      alert("Erro ao publicar. Verifique sua conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={28} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nova Discussão</Text>
          <TouchableOpacity onPress={handleCreateForum} disabled={loading || !title.trim()}>
            <Text style={[styles.postBtnText, (loading || !title.trim()) && styles.disabledBtn]}>Publicar</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.formGroup}>
            <Text style={styles.label}>Título da Discussão</Text>
            <TextInput
              placeholder="Sobre o que você quer falar?"
              value={title}
              onChangeText={setTitle}
              placeholderTextColor={theme.colors.secondaryText}
              style={styles.titleInput}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Categoria</Text>
            <View style={styles.categoryPicker}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.categoryOption, category === cat.id && styles.activeCategory]}
                  onPress={() => setCategory(cat.id)}
                >
                  <Ionicons
                    name={cat.icon}
                    size={14}
                    color={category === cat.id ? 'white' : theme.colors.secondaryText}
                  />
                  <Text style={[styles.categoryText, category === cat.id && styles.activeCategoryText]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Conteúdo</Text>
            <TextInput
              placeholder="Descreva aqui o assunto detalhadamente..."
              value={content}
              onChangeText={setContent}
              placeholderTextColor={theme.colors.secondaryText}
              style={styles.contentInput}
              multiline
              numberOfLines={6}
            />
          </View>

          {image ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: image }} style={styles.imagePreview} />
              <TouchableOpacity style={styles.removeImage} onPress={() => setImage(null)}>
                <Ionicons name="close-circle" size={24} color="white" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.addImageBtn} onPress={pickImage}>
              <Ionicons name="image-outline" size={32} color={theme.colors.primary} />
              <Text style={styles.addImageText}>Adicionar Foto/Anexo</Text>
            </TouchableOpacity>
          )}

          {loading && <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 20 }} />}
        </ScrollView>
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
  postBtnText: { fontSize: 16, fontWeight: 'bold', color: theme.colors.primary },
  disabledBtn: { color: theme.colors.border },
  scrollContent: { padding: 16 },
  formGroup: { marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '700', color: theme.colors.secondaryText, marginBottom: 8, textTransform: 'uppercase' },
  titleInput: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7'
  },
  categoryPicker: { flexDirection: 'row', flexWrap: 'wrap' },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
    marginBottom: 8
  },
  activeCategory: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  categoryText: { fontSize: 12, marginLeft: 4, color: theme.colors.secondaryText, fontWeight: '600' },
  activeCategoryText: { color: 'white' },
  contentInput: {
    fontSize: 16,
    color: theme.colors.text,
    textAlignVertical: 'top',
    minHeight: 150,
    backgroundColor: '#F9F9FB',
    borderRadius: 12,
    padding: 12
  },
  addImageBtn: {
    height: 120,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9F9FB'
  },
  addImageText: { color: theme.colors.primary, fontWeight: 'bold', marginTop: 8 },
  imagePreviewContainer: { position: 'relative' },
  imagePreview: { width: '100%', height: 200, borderRadius: 12 },
  removeImage: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 12 }
});
