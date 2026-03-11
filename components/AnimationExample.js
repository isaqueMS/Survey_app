import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, Image, ScrollView, ActivityIndicator } from 'react-native';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Função auxiliar para formatar a Data
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();
  return `${day} de ${month} de ${year}`;
};

// Função para gerar, salvar e compartilhar o PDF
const generateAndSharePDF = async (animation, setLoading) => {
  setLoading(true); // Ativa o estado de carregamento
  const photos = animation.photos || []; // Protege contra photos indefinido
  const photosHtml = photos.map((photo, index) => {
    const url = photo.url || '';

    return `
      <div style="width: 48%; margin-bottom: 10px; display: inline-block; text-align: center; vertical-align: top;">
        <img src="${url}" style="width: 100%; height: 200px; margin-bottom: 10px;" />
        <div style="font-family: Arial, sans-serif; color: #333; margin-top: 5px; text-align: center; width: 100%;">
          <p>${photo.description || ''}</p>
        </div>
      </div>
    `;
  }).join('');

  const html = `
    <html>
      <head>
        <style>
          @page {
            size: A4;
            margin: 10mm;
          }
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 0;
            background-color: #f2f2f2;
          }
          .page {
            background: white;
            padding: 5mm;
            box-sizing: border-box;
          }
          .header {
            margin-bottom: 10px;
            display: flex;
            align-items: center;
          }
          .logo {
            width: 120px;
            height: 120px;
            margin-right: 10px;
          }
          .companyName {
            font-size: 18px;
            font-weight: bold;
            line-height: 1.2;
            margin: 0;
          }
          .content {
            margin-top: 20px;
          }
          .content h1 {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 10px;
          }
          .content p {
            font-size: 14px;
            margin: 5px 0;
            text-align: justify;
            line-height: 1.6;
          }
          .table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          .table, .table th, .table td {
            border: 1px solid black;
          }
          .table th, .table td {
            padding: 8px;
            text-align: left;
          }
          .photo-grid {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            margin-bottom: 20px;
            padding-top: 20px;
          }
          .photo-grid div {
            width: 48%;
            margin-bottom: 20px;
          }
          .photo-grid img {
            width: 100%;
            height: auto;
            margin-bottom: 10px;
          }
          .photo-grid p {
            font-size: 14px;
            text-align: center;
            margin-bottom: 5px;
          }
          .signature {
            text-align: center;
            padding: 5px;
            margin-top: 10px;
          }
        </style>
      </head>
      <body>
        <div class="page">
          <div class="header">
            <img src="https://firebasestorage.googleapis.com/v0/b/sgto-app.appspot.com/o/fotos%2F1721559575214?alt=media&token=57c389ee-cf3c-4dee-ae76-01ea43441e71" class="logo" />
            <div class="companyName">
              GOVERNO DO ESTADO DA BAHIA<br />
              SSP – SECRETARIA DE SEGURANÇA PÚBLICA<br />
              SGTO – SUPERINTENDÊNCIA DE GESTÃO TECNOLÓGICA E ORGANIZACIONAL<br />
              DIRETORIA DA TECNOLOGIA DA INFORMAÇÃO<br />
              COORDENAÇÃO DE VIDEOMONITORAMENTO
            </div>
          </div>
          <div class="content">
            <table class="table">
              <tr>
                <td>Município:</td>
                <td colspan="2">${animation.municipio || 'Não disponível'}</td>
              </tr>
              <tr>
                <td>Batalhão:</td>
                <td colspan="2">${formatDate(animation.batalhao) || 'Não disponível'}</td>
              </tr>
              <tr>
                <td>Nome do Contato:</td>
                <td colspan="2">${animation.nomeContato || 'Não disponível'}</td>
              </tr>
              <tr>
                <td>E-mail do Contato:</td>
                <td colspan="2">${animation.emailContato || 'Não disponível'}</td>
              </tr>
              <tr>
                <td>Data da Realização:</td>
                <td colspan="2">${formatDate(animation.dataRealizacao) || 'Não disponível'}</td>
              </tr>
              <tr>
                <td>Realizado por:</td>
                <td colspan="2">${animation.realizadoPor || 'Não disponível'}</td>
              </tr>
              <tr>
                <td>Acompanhado por:</td>
                <td colspan="2">${animation.acompanhadoPor || 'Não disponível'}</td>
              </tr>
            </table>
            <p><strong>1. Objetivo</strong></p>
            
            <p><strong>2. Observações:</strong></p>
            <p>${animation.observations || 'Nenhuma observação disponível'}</p>
            <p><strong>3. Relatório Fotográfico:</strong></p>
            <div class="photo-grid">
              ${photosHtml}
            </div>
          </div>
          <div class="signature">
            ${animation.technicianName || 'Não disponível'}<p><strong>Técnico de Videomonitoramento</strong></p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const { uri } = await Print.printToFileAsync({ html });
    const fileUri = FileSystem.documentDirectory + 'Relatorio_Animacao.pdf';
    await FileSystem.moveAsync({ from: uri, to: fileUri });
    await Sharing.shareAsync(fileUri);
  } catch (error) {
    Alert.alert('Erro', 'Ocorreu um erro ao gerar, salvar e compartilhar o PDF.');
    console.error(error); // Adicione isso para ajudar na depuração
  } finally {
    setLoading(false); // Desativa o estado de carregamento
  }
};

export default function Animation({ route }) {
  const [animation, setAnimation] = useState(route.params.animation || {}); // Inicializa com um objeto vazio se não houver dados
  const [loading, setLoading] = useState(false); // Estado para carregamento

  useEffect(() => {
    setAnimation(route.params.animation || {}); // Atualiza com um objeto vazio se não houver dados
  }, [route.params.animation]);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollViewContent}>
        <View style={styles.container1}>
          <Image
            style={styles.logo}
            source={{ uri: 'https://firebasestorage.googleapis.com/v0/b/sgto-app.appspot.com/o/fotos%2F1721559575214?alt=media&token=57c389ee-cf3c-4dee-ae76-01ea43441e71' }}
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
          <View style={styles.tableContainer}>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>Município:</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{animation.municipio || 'Não disponível'}</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>Batalhão:</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{formatDate(animation.batalhao) || 'Não disponível'}</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>Nome do Contato(a):</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{animation.nomeContato || 'Não disponível'}</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>E-mail do Contato(a):</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{animation.emailContato || 'Não disponível'}</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>Data de Realização:</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{formatDate(animation.dataRealizacao) || 'Não disponível'}</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>Realizado por:</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{animation.realizadoPor || 'Não disponível'}</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.tableCellBorder]}>Acompanhado por:</Text>
              <Text style={[styles.tableCell, { flex: 2 }]}>{animation.acompanhadoPor || 'Não disponível'}</Text>
            </View>
          </View>
          <Text style={styles.objectiveTitle}>1. Objetivo</Text>
          <Text style={styles.objectiveText}>
            
          </Text>
          <Text style={styles.objectiveTitle}>2. Observações:</Text>
          <Text style={styles.objectiveText}>{animation.observations || 'Nenhuma observação disponível'}</Text>
          <Text style={styles.objectiveTitle}>3. Relatório Fotográfico:</Text>
          <View style={styles.photoContainer}>
            {animation.photos && animation.photos.length > 0 ? (
              animation.photos.map((photo, index) => (
                <View key={index} style={styles.photoWrapper}>
                  <Image
                    source={{ uri: photo.url }}
                    style={styles.photo}
                  />
                  <Text style={styles.photoDescription}>{photo.description || 'Sem descrição'}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.photoDescription}>Nenhuma foto disponível</Text>
            )}
          </View> 
        </View>
        <Text style={styles.signature}>{animation.technicianName || 'Não disponível'}</Text>
        <Text style={styles.signature}>Técnico de Videomonitoramento</Text>
      </ScrollView>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#007BFF" />
          <Text style={styles.loadingText}>Gerando PDF...</Text>
        </View>
      )}
      <TouchableOpacity 
        style={styles.button} 
        onPress={() => generateAndSharePDF(animation, setLoading)}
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
    marginBottom: 10,
  },
  logo: {
    width: 100,
    height: 100,
    marginRight: 10,
  },
  companyName: {
    fontSize: 12,
    fontWeight: 'bold',
    lineHeight: 18,
  },
  contentContainer: {
    marginTop: 20,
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
  signature: {
    alignSelf: 'center',
    padding: 5,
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
