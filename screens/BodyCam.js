import { View, Text, TextInput, TouchableOpacity, Image, ScrollView, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useContext } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { AuthContext } from '../createContext';



const Section = ({ title, items, updateItem, toggleSection, isExpanded, isCompleted }) => {
  const isCameraEnabled = (index) => {
    if (title === "Infraestrutura Elétrica" && [4].includes(index)) return true;
    if (title === "Equipamentos" && [2, 3, 4, 5].includes(index)) return true;
    if (title === "Infraestrutura Lógica" && [6].includes(index)) return true;
    return false;
  };

  const handleToggleSection = () => {
    toggleSection(title);
  };

  return (
    <View style={[styles.section, { backgroundColor: isCompleted ? '#dcedc8' : (isExpanded ? '#e8f5e9' : '#ffffff') }]}>
      <TouchableOpacity onPress={handleToggleSection}>
        <Text style={styles.sectionTitle}>{title}</Text>
      </TouchableOpacity>
      {isExpanded && items.map((item, index) => (
        <View key={index} style={styles.item}>
          <Text style={styles.itemDescription}>{item.description}</Text>
          <View style={styles.itemControls}>
            <TextInput
              style={styles.textInput}
              placeholder="Observação"
              onChangeText={(text) => updateItem(index, 'observation', text)}
              value={item.observation}
            />
            <View style={styles.photoContainer}>
              {item.photos.map((photoUri, photoIndex) => (
                <Image key={photoIndex} source={{ uri: photoUri }} style={styles.photo} />
              ))}
            </View>
            <View style={styles.controlButtons}>
              {isCameraEnabled(index) && (
                <TouchableOpacity
                  style={styles.cameraButton}
                  onPress={() => updateItem(index, 'photos')}
                >
                  <Text style={styles.cameraButtonText}>📷</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.statusButton, { backgroundColor: item.isOn ? '#4CAF50' : '#f44336' }]}
                onPress={() => updateItem(index, 'isOn', !item.isOn)}
              >
                <Text style={styles.buttonText}>{item.isOn ? 'Ativo' : 'inativo'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};

const BodyCam = ({ route }) => {
  const { dadosDoSite } = route.params;
  const { user } = useContext(AuthContext);

  const [infraestruturaLogica, setInfraestruturaLogica] = useState([
    { description: '1. Verificar se todos os equipamentos estão devidamente conectados, sem o uso de conectores “T", benjamins, entre outras adaptações', observation: '', isOn: false, photos: [] },
    { description: '2. Verificar se o(s) circuito(s) elétricos disponibilizados pelo cliente suportam todos os equipamentos ligados simultaneamente.', observation: '', isOn: false, photos: [] },
    { description: '3. Verificar se há algum (aparente) mau-contato ou similar que possa atrapalhar o funcionamento dos equipamentos.', observation: '', isOn: false, photos: [] },
    { description: '4. Verificar se os disjuntores estão devidamente identificados ', observation: '', isOn: false, photos: [] },
    { description: '5. Realizar inspeção visual da infraestrutura elétrica', observation: '', isOn: false, photos: [] },

  ]);

  const [equipamentos, setEquipamentos] = useState([
    { description: '1. Verificar se a quantidade de COP está de acordo com a quantidade dimensionada para o site.', observation: '', isOn: false, photos: [] },
    { description: '2. Verificar se a quantidade de docas de carregamento de baterias e descarga de dados está de acordo com a quantidade dimensionada para o site.', observation: '', isOn: false, photos: [] },
    { description: '3. Verificar se os computadores disponibilizados estão instalados e operacionais.\n    2 Computadores com:\n   o CPU\n   o Monitor\n   o Teclado e Mouse\n  ', observation: '', isOn: false, photos: [] },
    { description: '4. Verificar se os mobiliários (mesas e cadeiras) foram instalados.\n   2 Mesas com:\n   a. cadeira\n   b. estabilizador\n   c. ponto de rede\n   ', observation: '', isOn: false, photos: [] },
    { description: '5. Verificar local de fixação das Docas. Estão fixadas em parede ou mesa e de acordo com a instrução do Responsável Local?\n  ', observation: '', isOn: false, photos: [] },
    { description: '6. Realizar inspeção visual dos equipamentos', observation: '', isOn: false, photos: [] },
  ]);

  const [acessoSistemaGestao, setAcessoSistemaGestao] = useState([
    { description: '1. Verificar se todos os computadores acessam a plataforma www.sspba.la.evidence.com', observation: '', isOn: false, photos: [] },
    { description: '2. Realizar uma gravação de teste com a COP e colocar na doca para upload no sistema.', observation: '', isOn: false, photos: [] },
    { description: '3. Realizar acesso a instância da www.sspba.la.evidence.com com um usuário válido.', observation: '', isOn: false, photos: [] },
    { description: '4. Realizar a reprodução de uma gravação do www.sspba.la.evidence.com', observation: '', isOn: false, photos: [] },
  ]);

  const [acessoSistemaTelemetria, setAcessoSistemaTelemetria] = useState([
    { description: '1. Acessar o componente RESPOND, dentro da plataforma www.sspba.la.evidence.com', observation: '', isOn: false, photos: [] },
    { description: '2. Realizar teste de geolocalização de uma COP no mapa.', observation: '', isOn: false, photos: [] },
    { description: '3. Realizar uma seção de livestreaming e certificar o funcionamento do SIM CARD. Para até 10 câmeras, selecionadas aleatoriamente dentre aquelas que possuem o recurso ativo.', observation: '', isOn: false, photos: [] },
  ]);

  const [conectividadeLTE, setConectividadeLTE] = useState([
    { description: '1. Verificar se há pontos de rede suficiente para a conexão de todos os equipamentos necessários.', isOn: false, photos: [] },
    { description: '2. Verificar se todos os computadores estão conectados à LAN Axon.', observation: '', isOn: false, photos: [] },
    { description: '3. Verificar se o link de internet está em funcionamento.Acessar www.sspba.la.evidence.com', observation: '', isOn: false, photos: [] },
    { description: '4. Verificar se todas as docas estão conectadas ao Gateway de Internet Axon.', observation: '', isOn: false, photos: [] },
    { description: '5. Verificar se há algum (aparente) mau-contato na rede lógica ou similar que possa atrapalhar o funcionamento dos computadores.', observation: '', isOn: false, photos: [] },
    { description: '6. Verificar se há algum (aparente) mau-contato na rede lógica ou similar que possa atrapalhar o funcionamento das docas.', observation: '', isOn: false, photos: [] },
    { description: '7. Realizar inspeção visual da infraestrutura lógica.', observation: '', isOn: false, photos: [] },
  ]);

  const [expandedSections, setExpandedSections] = useState({});

  const pickImage = async (index, section, setSection) => {
    let result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      const newItems = [...section];
      newItems[index].photos = [...newItems[index].photos, result.assets[0].uri];
      setSection(newItems);
    }
  };

  const updateItem = (index, field, value, sectionName) => {
    const sectionState = {
      infraestruturaLogica: [infraestruturaLogica, setInfraestruturaLogica],
      equipamentos: [equipamentos, setEquipamentos],
      acessoSistemaGestao: [acessoSistemaGestao, setAcessoSistemaGestao],
      acessoSistemaTelemetria: [acessoSistemaTelemetria, setAcessoSistemaTelemetria],
      conectividadeLTE: [conectividadeLTE, setConectividadeLTE],
    };

    const [currentState, setState] = sectionState[sectionName];

    const newItems = [...currentState];
    if (field === 'photos') {
      pickImage(index, newItems, setState);
    } else {
      newItems[index][field] = value;
      if (field === 'observation') {
        const isAllAnswered = newItems.every(item => item.observation);
        if (isAllAnswered) {
          setExpandedSections(prev => ({ ...prev, [sectionName]: false }));
        }
      }
      setState(newItems);
    }
  };

  const toggleSection = (sectionName) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionName]: !prev[sectionName]
    }));
  };

  const isSectionCompleted = (section) => {
    return section.every(item => item.observation);
  };
  const [isSubmitting, setIsSubmitting] = useState(false);

  const uploadImageToFirebase = async (uri) => {
    if (!uri || uri.startsWith('http')) return uri; // Já é uma URL
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const fileName = `bodycam/${Date.now()}_${Math.random().toString(36).substring(7)}`;
      const storageRef = ref(storage, fileName);
      await uploadBytes(storageRef, blob);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.error('Erro ao fazer upload de imagem:', error);
      throw error;
    }
  };

  const processSection = async (section) => {
    return await Promise.all(section.map(async (item) => {
      const photoUrls = await Promise.all((item.photos || []).map(uploadImageToFirebase));
      return { ...item, photos: photoUrls };
    }));
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      if (!user) throw new Error("Usuário não autenticado");

      const [
        infraestruturaLogicaUrls,
        equipamentosUrls,
        acessoSistemaGestaoUrls,
        acessoSistemaTelemetriaUrls,
        conectividadeLTEUrls
      ] = await Promise.all([
        processSection(infraestruturaLogica),
        processSection(equipamentos),
        processSection(acessoSistemaGestao),
        processSection(acessoSistemaTelemetria),
        processSection(conectividadeLTE),
      ]);

      const formData = {
        dadosDoSite: dadosDoSite || {},
        infraestruturaLogica: infraestruturaLogicaUrls,
        equipamentos: equipamentosUrls,
        acessoSistemaGestao: acessoSistemaGestaoUrls,
        acessoSistemaTelemetria: acessoSistemaTelemetriaUrls,
        conectividadeLTE: conectividadeLTEUrls,
        createdAt: serverTimestamp(),
        userId: user.uid,
      };

      await addDoc(collection(db, 'caderno-teste'), formData);
      Alert.alert("Sucesso", "Dados enviados com sucesso!");
    } catch (error) {
      console.error('Erro ao enviar os dados:', error);
      Alert.alert("Erro", "Falha ao enviar os dados. Verifique sua conexão.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <SafeAreaView>


        <Section
          title="Infraestrutura Elétrica"
          items={infraestruturaLogica}
          updateItem={(index, field, value) => updateItem(index, field, value, 'infraestruturaLogica')}
          toggleSection={toggleSection}
          isExpanded={expandedSections['Infraestrutura Elétrica']}
          isCompleted={isSectionCompleted(infraestruturaLogica)}
        />
        <Section
          title="Infraestrutura Lógica"
          items={conectividadeLTE}
          updateItem={(index, field, value) => updateItem(index, field, value, 'conectividadeLTE')}
          toggleSection={toggleSection}
          isExpanded={expandedSections['Infraestrutura Lógica']}
          isCompleted={isSectionCompleted(conectividadeLTE)}
        />
        <Section
          title="Equipamentos"
          items={equipamentos}
          updateItem={(index, field, value) => updateItem(index, field, value, 'equipamentos')}
          toggleSection={toggleSection}
          isExpanded={expandedSections['Equipamentos']}
          isCompleted={isSectionCompleted(equipamentos)}
        />
        <Section
          title="Acesso ao Sistema de Gestão"
          items={acessoSistemaGestao}
          updateItem={(index, field, value) => updateItem(index, field, value, 'acessoSistemaGestao')}
          toggleSection={toggleSection}
          isExpanded={expandedSections['Acesso ao Sistema de Gestão']}
          isCompleted={isSectionCompleted(acessoSistemaGestao)}
        />
        <Section
          title="Acesso ao Sistema de Telemetria"
          items={acessoSistemaTelemetria}
          updateItem={(index, field, value) => updateItem(index, field, value, 'acessoSistemaTelemetria')}
          toggleSection={toggleSection}
          isExpanded={expandedSections['Acesso ao Sistema de Telemetria']}
          isCompleted={isSectionCompleted(acessoSistemaTelemetria)}
        />
        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={isSubmitting}>
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Enviar Dados</Text>
          )}
        </TouchableOpacity>
      </SafeAreaView>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  section: { marginBottom: 20, padding: 15, borderRadius: 10, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 5 },
  sectionTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  item: { marginBottom: 20, padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  itemDescription: { fontSize: 16, color: '#555', marginBottom: 10 },
  itemControls: { flexDirection: 'column', alignItems: 'flex-start' },
  textInput: { width: '100%', borderWidth: 1, borderColor: '#ddd', borderRadius: 5, padding: 10, backgroundColor: '#f9f9f9', marginBottom: 10 },
  controlButtons: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  statusButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 5, alignItems: 'center', marginLeft: 10 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  cameraButton: { padding: 10, borderRadius: 5, backgroundColor: '#ddd' },
  cameraButtonText: { fontSize: 18 },
  photoContainer: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  photo: { width: 90, height: 90, marginRight: 6, marginBottom: 10, borderRadius: 5, borderColor: '#ddd', borderWidth: 1 },
  submitButton: { backgroundColor: '#4CAF50', paddingVertical: 20, paddingHorizontal: 20, borderRadius: 5, alignItems: 'center', marginTop: 10, alignSelf: 'center' },
  submitButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  formContainer: { marginBottom: 20, padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  formLabel: { fontSize: 16, color: '#555', marginBottom: 10 },
});


export default BodyCam;