import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, Image, ScrollView, ActivityIndicator } from 'react-native';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import SurveyTemplate from '../utils/SurveyTemplate';

// Função auxiliar para formatar a data
const formatDate = (timestamp) => {
  if (!timestamp) return new Date().toLocaleDateString('pt-BR');
  try {
    const date = timestamp.toDate();
    const day = date.getDate().toString().padStart(2, '0');
    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day} de ${month} de ${year}`;
  } catch {
    return new Date().toLocaleDateString('pt-BR');
  }
};

// Função para gerar, salvar e compartilhar o PDF
const generateAndSharePDF = async (form, setLoading) => {
  setLoading(true);

  // Resolver logos locais
  let sgtoLogoUri = "";
  let brasaoUri = "";
  try {
    const resolvedSgto = Image.resolveAssetSource(require('../assets/sgto.png'));
    sgtoLogoUri = resolvedSgto.uri;
    const resolvedBrasao = Image.resolveAssetSource(require('../assets/brasao_bahia.png'));
    brasaoUri = resolvedBrasao.uri;
  } catch (logoErr) {
    console.log("Erro ao carregar logos:", logoErr);
  }

  const html = SurveyTemplate({
    nomeTecnico: form.nomeTecnico,
    numeroOrdem: form.numeroOrdem,
    unidade: form.unidade,
    observacoesPontos: form.observacoesPontos,
    dataRelatorio: formatDate(form.timestamp),
    fotos: (form.fotos || []).map(f => ({
      url: f.url,
      observation: f.observation,
      location: f.location,
      latitude: f.latitude,
      longitude: f.longitude,
    })),
    sgtoLogo: sgtoLogoUri,
    brasaoLogo: brasaoUri,
  });

  try {
    const { uri } = await Print.printToFileAsync({ html });
    const fileUri = FileSystem.documentDirectory + 'Relatorio_Survey.pdf';
    await FileSystem.moveAsync({ from: uri, to: fileUri });
    await Sharing.shareAsync(fileUri);
  } catch (error) {
    Alert.alert('Erro', 'Ocorreu um erro ao gerar o PDF.');
  } finally {
    setLoading(false);
  }
};

export default function Rsurvey({ route }) {
  const [form, setForm] = useState(route.params.form);
  const [loading, setLoading] = useState(false); // Estado para carregamento

  useEffect(() => {
    setForm(route.params.form);
  }, [route.params.form]);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollViewContent}>
        <View style={styles.container1}>
          <Image 
            source={require('../assets/sgto.png')} 
            style={styles.logo} 
          />
          <Text style={styles.companyName}>
            GOVERNO DO ESTADO DA BAHIA{'\n'}
            SSP – SECRETARIA DE SEGURANÇA PÚBLICA{'\n'}
            SGTO – SUPERINTENDÊNCIA DE GESTÃO TECNOLÓGICA E ORGANIZACIONAL{'\n'}
            DIRETORIA DA TECNOLOGIA DA INFORMAÇÃO{'\n'}
            COORDENAÇÃO DE VIDEOMONITORAMENTO
          </Text>
        </View>
        <View style={styles.contentContainer}>
          <Text style={styles.header}>N° Ordem de Serviço: {form.numeroOrdem}</Text>
          <View style={styles.tableContainer}>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>Unidade:</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{form.unidade}</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>Data:</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{formatDate(form.timestamp)}</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>Técnicos(a)</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{form.nomeTecnico}</Text>
            </View>
          </View>
          <Text style={styles.objectiveTitle}>1. Objetivo</Text>
          <Text style={styles.objectiveText}>
            Este relatório aborda o acompanhamento do Site Survey para a instalação de um sistema de câmeras. O Site Survey focou na análise crítica do ambiente, considerando fatores como visibilidade, iluminação e ângulos ideais.{'\n'}
            Serão detalhadas as considerações do Site Survey, incluindo interferências potenciais e obstáculos, além dos requisitos elétricos e de rede para a operação contínua das câmeras.{'\n'}
            A seleção estratégica do ponto de instalação é crucial para assegurar uma cobertura abrangente da área desejada. Este relatório visa fornecer a base para a implementação eficaz do sistema de monitoramento, otimizando a eficiência e precisão na captura de imagens no ambiente alvo.
          </Text>
          <Text style={styles.objectiveTitle}>2. Observações:</Text>
          <Text style={styles.objectiveText}>{form.observacoesPontos}</Text>
          <Text style={styles.objectiveTitle}>3. Relatório Fotográfico:</Text>
          <View style={styles.photoContainer}>
            {form.fotos.map((photo, index) => (
              <View key={index} style={styles.photoWrapper}>
                <Image source={{ uri: photo.url }} style={styles.photo} />
                <Text style={styles.photoDescription}>{photo.observation || 'Observação não disponível'}</Text>
                <Text style={styles.photoDescription}>{photo.location || 'Localização não disponível'}</Text>
                <Text style={styles.photoDescription}>Latitude: {photo.latitude || 'Não disponível'}</Text>
              
                <Text style={styles.photoDescription}>Longitude: {photo.longitude || 'Não disponível'}</Text>

              
              </View>
            ))}
          </View> 
          
        </View>
        <Text style={styles.assinatura}>{form.nomeTecnico} </Text>
        <Text style={styles.assinatura}>Tecnico de Videomonitoramento </Text>
      </ScrollView>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#007BFF" />
          <Text style={styles.loadingText}>Gerando PDF...</Text>
        </View>
      )}
      <TouchableOpacity 
        style={styles.button} 
        onPress={() => generateAndSharePDF(form, setLoading)}
      >
        <Text style={styles.buttonText}>Gerar PDF</Text>
        <MaterialCommunityIcons name="file-pdf-box" size={24} color="white" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 12,
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  container1: {
    flexDirection: 'row',
    marginBottom: 1,
  },
  logo: {
    width: 100,
    height: 100,
    marginRight: 5,
  },
  companyName: {
    fontSize: 12,
    fontWeight: 'bold',
    lineHeight: 18,
  },
  contentContainer: {
    marginTop: 20,
  },
  header: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  tableContainer: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 20,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    padding: 10,
  },
  tableCell: {
    flex: 1,
  },
  assinatura:{
    alignSelf:'center',
    padding:5

  },
  tableCellBorder: {
    borderRightWidth: 1,
    borderRightColor: '#ddd',
  },
  photoContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingTop: 20,
  },
  photoWrapper: {
    width: '48%',
    marginBottom: 20,
  },
  photo: {
    width: '100%',
    height: 200,
    marginBottom: 10,
  },
  photoDescription: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 5,
  },
  objectiveTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 20,
  },
  objectiveText: {
    fontSize: 14,
    marginTop: 10,
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#007BFF',
    padding: 15,
    borderRadius: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    marginRight: 10,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    marginTop: 10,
  },
});
