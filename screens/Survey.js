import React, { useState, useEffect, useContext } from 'react';
import { View, Text, TextInput, ScrollView, Image, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Modal, SafeAreaView, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { db, storage } from '../firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import CustomActionSheet from '../CustomActionSheet';
import { AuthContext } from '../createContext';
import { useNavigation } from '@react-navigation/native';
import { theme } from '../theme';
import SurveyTemplate from '../utils/SurveyTemplate';

export default function Survey() {
  const { user } = useContext(AuthContext);
  const [nomeTecnico, setNomeTecnico] = useState('');
  const [numeroOrdem, setNumeroOrdem] = useState('');
  const [observacoesPontos, setObservacoesPontos] = useState('');
  const [unidade, setUnidade] = useState('');
  const [fotos, setFotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [photoToAdd, setPhotoToAdd] = useState(null);
  const [photoObservation, setPhotoObservation] = useState('');
  const [status, setStatus] = useState('concluido'); // Default to concluído
  const [isObservationModalVisible, setIsObservationModalVisible] = useState(false);
  const navigation = useNavigation();

  useEffect(() => {
    (async () => {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão necessária', 'É necessário permitir acesso à câmera para escolher fotos.');
      }
    })();
  }, []);

  const getLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    try {
      return await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    } catch (error) {
      return null;
    }
  };

  const getAddressFromCoords = async (latitude, longitude) => {
    const apiKey = 'AIzaSyDflvMc7TUJs00Bp-OKCq_gITDTZqdYzcw';
    try {
      const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`);
      const data = await response.json();
      return data.results?.[0]?.formatted_address || 'Endereço não encontrado';
    } catch {
      return 'Erro ao buscar endereço';
    }
  };

  const handleAddObservation = async () => {
    if (photoToAdd) {
      setLoading(true);
      const location = await getLocation();
      const address = location ? await getAddressFromCoords(location.coords.latitude, location.coords.longitude) : 'Localização não disponível';
      setFotos([...fotos, { uri: photoToAdd, observation: photoObservation, location: address, latitude: location?.coords.latitude, longitude: location?.coords.longitude }]);
      setPhotoToAdd(null);
      setPhotoObservation('');
      setIsObservationModalVisible(false);
      setLoading(false);
    }
  };

  const uploadImages = async () => {
    const uploadPromises = fotos.map(async (foto) => {
      const response = await fetch(foto.uri);
      const blob = await response.blob();
      const photoRef = ref(storage, `fotos/${Date.now()}_${Math.random().toString(36).substring(7)}`);
      await uploadBytes(photoRef, blob);
      const url = await getDownloadURL(photoRef);
      return { ...foto, url };
    });
    return Promise.all(uploadPromises);
  };

  const handleSubmit = async () => {
    if (!nomeTecnico || !numeroOrdem || fotos.length === 0) {
      Alert.alert("Campos obrigatórios", "Preencha o nome, número da ordem e adicione fotos.");
      return;
    }

    setLoading(true);
    try {
      // 1. Upload das imagens
      const photoData = await uploadImages();

      // 2. Salvar no Firestore
      await addDoc(collection(db, 'formularios'), {
        nomeTecnico, numeroOrdem, observacoesPontos, unidade, status,
        fotos: photoData.map(f => ({ url: f.url, observation: f.observation, location: f.location, latitude: f.latitude, longitude: f.longitude })),
        timestamp: serverTimestamp(),
        userId: user.uid,
      });

      // 3. Resolver logos locais (Converter para Base64 para garantir exibição no PDF)
      let sgtoLogoUri = "";
      let brasaoUri = "";
      try {
        const { FileSystem } = require('expo-file-system'); // Garante que temos acesso
        
        const resolvedSgto = Image.resolveAssetSource(require('../assets/sgto.png'));
        if (resolvedSgto.uri.startsWith('file') || !resolvedSgto.uri.startsWith('http')) {
          const sgtoBase64 = await require('expo-file-system').readAsStringAsync(resolvedSgto.uri, { encoding: 'base64' });
          sgtoLogoUri = `data:image/png;base64,${sgtoBase64}`;
        } else {
          sgtoLogoUri = resolvedSgto.uri;
        }

        const resolvedBrasao = Image.resolveAssetSource(require('../assets/brasao_bahia.png'));
        if (resolvedBrasao.uri.startsWith('file') || !resolvedBrasao.uri.startsWith('http')) {
          const brasaoBase64 = await require('expo-file-system').readAsStringAsync(resolvedBrasao.uri, { encoding: 'base64' });
          brasaoUri = `data:image/png;base64,${brasaoBase64}`;
        } else {
          brasaoUri = resolvedBrasao.uri;
        }
      } catch (logoErr) {
        console.warn("Erro ao converter logos no Survey:", logoErr);
        sgtoLogoUri = Image.resolveAssetSource(require('../assets/sgto.png')).uri;
        brasaoUri = Image.resolveAssetSource(require('../assets/brasao_bahia.png')).uri;
      }

      // 4. Gerar PDF usando o template
      const html = SurveyTemplate({
        nomeTecnico,
        numeroOrdem,
        unidade,
        observacoesPontos,
        dataRelatorio: new Date().toLocaleDateString('pt-BR'),
        fotos: photoData.map(f => ({
          url: f.url,
          observation: f.observation,
          location: f.location,
          latitude: f.latitude,
          longitude: f.longitude,
        })),
        sgtoLogo: sgtoLogoUri,
        brasaoLogo: brasaoUri,
      });

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);

      Alert.alert("Sucesso", "Survey enviado e PDF gerado!");
      navigation.goBack();
    } catch (error) {
      console.error("Erro ao enviar survey:", error);
      setErrorMessage("Erro ao enviar. Verifique sua conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Novo Relatório</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.formCard}>
          <Text style={styles.label}>Técnico Responsável</Text>
          <TextInput
            value={nomeTecnico}
            onChangeText={setNomeTecnico}
            style={styles.input}
            placeholder="Nome do técnico"
            placeholderTextColor={theme.colors.secondaryText}
          />

          <Text style={styles.label}>N° Ordem de Serviço</Text>
          <TextInput
            value={numeroOrdem}
            onChangeText={setNumeroOrdem}
            style={styles.input}
            placeholder="000.000"
            placeholderTextColor={theme.colors.secondaryText}
          />

          <Text style={styles.label}>Unidade / Região</Text>
          <TextInput
            value={unidade}
            onChangeText={setUnidade}
            style={styles.input}
            placeholder="Ex: Unidade Central"
            placeholderTextColor={theme.colors.secondaryText}
          />

          <Text style={styles.label}>Observações Gerais</Text>
          <TextInput
            value={observacoesPontos}
            onChangeText={setObservacoesPontos}
            style={[styles.input, styles.textArea]}
            placeholder="Detalhes adicionais..."
            placeholderTextColor={theme.colors.secondaryText}
            multiline
            numberOfLines={4}
          />

          <Text style={styles.label}>Status do Relatório</Text>
          <View style={styles.statusContainer}>
            <TouchableOpacity
              style={[styles.statusOption, status === 'concluido' && styles.statusActiveConcluido]}
              onPress={() => setStatus('concluido')}
            >
              <Ionicons name="checkmark-circle" size={18} color={status === 'concluido' ? 'white' : theme.colors.success} />
              <Text style={[styles.statusText, status === 'concluido' && styles.textWhite]}>Concluído</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.statusOption, status === 'pendente' && styles.statusActivePendente]}
              onPress={() => setStatus('pendente')}
            >
              <Ionicons name="time" size={18} color={status === 'pendente' ? 'white' : theme.colors.secondary} />
              <Text style={[styles.statusText, status === 'pendente' && styles.textWhite]}>Pendente</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Evidências Fotográficas ({fotos.length})</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoList}>
          <TouchableOpacity style={styles.addPhotoCard} onPress={() => setActionSheetVisible(true)}>
            <Ionicons name="camera" size={30} color={theme.colors.primary} />
            <Text style={styles.addPhotoText}>Foto</Text>
          </TouchableOpacity>

          {fotos.map((foto, index) => (
            <View key={index} style={styles.photoThumbnail}>
              <Image source={{ uri: foto.uri }} style={styles.image} />
              <TouchableOpacity style={styles.removeCircle} onPress={() => setFotos(fotos.filter(f => f.uri !== foto.uri))}>
                <Ionicons name="close" size={16} color="white" />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        <TouchableOpacity
          style={[styles.submitButton, loading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="white" /> : (
            <>
              <Ionicons name="cloud-upload" size={20} color="white" style={{ marginRight: 8 }} />
              <Text style={styles.submitButtonText}>Enviar Relatório</Text>
            </>
          )}
        </TouchableOpacity>

        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
      </ScrollView>

      <Modal transparent visible={isObservationModalVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nota da Foto</Text>
            <TextInput
              value={photoObservation}
              onChangeText={setPhotoObservation}
              style={styles.modalInput}
              placeholder="O que esta foto representa?"
              placeholderTextColor={theme.colors.secondaryText}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setIsObservationModalVisible(false)}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={handleAddObservation}>
                <Text style={styles.confirmText}>Adicionar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <CustomActionSheet
        visible={actionSheetVisible}
        onClose={() => setActionSheetVisible(false)}
        onSelectOption={(opt) => {
          setActionSheetVisible(false);
          const method = opt === 'takePhoto' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
          method({ allowsEditing: true, quality: 0.7 }).then(res => {
            if (!res.canceled) {
              setPhotoToAdd(res.assets[0].uri);
              setIsObservationModalVisible(true);
            }
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing.medium },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.large },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: theme.colors.text },
  formCard: { backgroundColor: theme.colors.card, borderRadius: theme.borderRadius.large, padding: theme.spacing.medium, ...theme.shadows.light, marginBottom: theme.spacing.large },
  label: { fontSize: 13, fontWeight: '600', color: theme.colors.secondaryText, marginBottom: 6, marginLeft: 2 },
  input: { backgroundColor: theme.colors.background, borderRadius: theme.borderRadius.medium, padding: 12, marginBottom: theme.spacing.medium, fontSize: 15, color: theme.colors.text },
  textArea: { height: 100, textAlignVertical: 'top' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.text, marginBottom: theme.spacing.medium },
  photoList: { flexDirection: 'row', marginBottom: theme.spacing.large },
  addPhotoCard: { width: 100, height: 100, borderRadius: theme.borderRadius.medium, borderStyle: 'dashed', borderWidth: 2, borderColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0F7FF', marginRight: theme.spacing.small },
  addPhotoText: { fontSize: 12, fontWeight: '600', color: theme.colors.primary, marginTop: 4 },
  photoThumbnail: { width: 100, height: 100, borderRadius: theme.borderRadius.medium, marginRight: theme.spacing.small, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  removeCircle: { position: 'absolute', top: 5, right: 5, backgroundColor: theme.colors.danger, width: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  submitButton: { backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.large, height: 55, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', ...theme.shadows.medium, marginTop: theme.spacing.small },
  submitButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  statusContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  statusOption: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: theme.borderRadius.medium, borderWidth: 1, borderColor: theme.colors.border, marginHorizontal: 5 },
  statusActiveConcluido: { backgroundColor: theme.colors.success, borderColor: theme.colors.success },
  statusActivePendente: { backgroundColor: theme.colors.secondary, borderColor: theme.colors.secondary },
  statusText: { marginLeft: 8, fontSize: 14, fontWeight: '600', color: theme.colors.secondaryText },
  textWhite: { color: 'white' },
  errorText: { color: theme.colors.danger, textAlign: 'center', marginTop: 10, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: 'white', borderRadius: theme.borderRadius.large, padding: theme.spacing.large, ...theme.shadows.medium },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: theme.spacing.medium, textAlign: 'center' },
  modalInput: { backgroundColor: theme.colors.background, borderRadius: theme.borderRadius.medium, padding: 12, minHeight: 80, textAlignVertical: 'top', marginBottom: theme.spacing.large },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between' },
  modalCancel: { flex: 1, padding: 12, alignItems: 'center' },
  modalConfirm: { flex: 1, padding: 12, backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.medium, alignItems: 'center' },
  cancelText: { color: theme.colors.secondaryText, fontWeight: 'bold' },
  confirmText: { color: 'white', fontWeight: 'bold' },
});
