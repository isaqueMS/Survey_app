import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const DadosDoSiteForm = ({ dados, setDados }) => {
  const navigation = useNavigation();

  const handleSeguir = () => {
    // Envia os dados para a página BodyCam
    navigation.navigate('BodyCam', { dadosDoSite: dados });
  };

  return (
    <View style={styles.formContainer}>
      <Text style={styles.sectionTitle}>Dados do Site</Text>
      <View style={styles.inputGroup}>
        <Text style={styles.formLabel}>Município:</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Município"
          onChangeText={(text) => setDados(prev => ({ ...prev, municipio: text }))}
          value={dados.municipio}
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.formLabel}>Batalhão:</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Batalhão"
          onChangeText={(text) => setDados(prev => ({ ...prev, batalhao: text }))}
          value={dados.batalhao}
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.formLabel}>Nome do Contato:</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Nome do Contato"
          onChangeText={(text) => setDados(prev => ({ ...prev, nomeContato: text }))}
          value={dados.nomeContato}
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.formLabel}>E-mail do Contato:</Text>
        <TextInput
          style={styles.textInput}
          placeholder="E-mail do Contato"
          onChangeText={(text) => setDados(prev => ({ ...prev, emailContato: text }))}
          value={dados.emailContato}
          keyboardType="email-address"
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.formLabel}>Data de Realização:</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Data de Realização"
          onChangeText={(text) => setDados(prev => ({ ...prev, dataRealizacao: text }))}
          value={dados.dataRealizacao}
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.formLabel}>Realizado por:</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Realizado por"
          onChangeText={(text) => setDados(prev => ({ ...prev, realizadoPor: text }))}
          value={dados.realizadoPor}
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.formLabel}>Acompanhado por:</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Acompanhado por"
          onChangeText={(text) => setDados(prev => ({ ...prev, acompanhadoPor: text }))}
          value={dados.acompanhadoPor}
        />
      </View>
      <TouchableOpacity style={styles.submitButton} onPress={handleSeguir}>
        <Text style={styles.submitButtonText}>Seguir</Text>
      </TouchableOpacity>
    </View>
  );
};

export default function BodyCam1() {
  const [dadosDoSite, setDadosDoSite] = useState({
    municipio: '',
    batalhao: '',
    nomeContato: '',
    emailContato: '',
    dataRealizacao: '',
    realizadoPor: '',
    acompanhadoPor: ''
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <DadosDoSiteForm dados={dadosDoSite} setDados={setDadosDoSite} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f0f4f8',
    padding: 20,
  },
  formContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 15,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 15,
  },
  formLabel: {
    fontSize: 16,
    color: '#555555',
    marginBottom: 5,
  },
  textInput: {
    height: 45,
    borderColor: '#cccccc',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    backgroundColor: '#fafafa',
    fontSize: 16,
    color: '#333333',
  },
  submitButton: {
    backgroundColor: '#0066cc',
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
