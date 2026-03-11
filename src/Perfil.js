import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ActivityIndicator, TouchableOpacity, StyleSheet, ImageBackground, Image, Alert, SafeAreaView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { getAuth, updateProfile } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Spinner from 'react-native-loading-spinner-overlay';

const auth = getAuth();
const db = getFirestore();
const storage = getStorage();

const ProfileScreen = () => {
  const [fullName, setFullName] = useState('');
  const [Matricula, setMatricula] = useState('');
  const [Setor, setSetor] = useState('');
  const [Função, setFunção] = useState('');
  const [profileImage, setProfileImage] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false); // State para controlar a exibição do spinner
  const navigation = useNavigation();

  useEffect(() => {
    const fetchUserProfile = async () => {
      const user = auth.currentUser;
      if (user) {
        const userDoc = doc(db, 'users', user.uid);
        const docSnapshot = await getDoc(userDoc);
        if (docSnapshot.exists()) {
          const userData = docSnapshot.data();
          setFullName(userData.fullName || '');
          setFunção(userData.Função || '');
          setSetor(userData.Setor || '');
          setMatricula(userData.Matricula || '');
          setProfileImage(userData.photoURL || null);
        }
      }
    };

    fetchUserProfile();
  }, []);

  const pickImage = async (source) => {
    let result;
    if (source === 'camera') {
      result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });
    }

    if (!result.cancelled) {
      setProfileImage(result.assets[0].uri);
    }
  };

  const uploadImage = async (uri) => {
    setLoading(true); // Ativa o spinner enquanto a imagem está sendo carregada
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const storageRef = ref(storage, `profileImages/${auth.currentUser.uid}`);
      await uploadBytes(storageRef, blob);
      const imageUrl = await getDownloadURL(storageRef);
      return imageUrl;
    } finally {
      setLoading(false); // Desativa o spinner após a conclusão do upload
    }
  };

  const handleSaveProfile = async () => {
    if (!fullName || !Matricula || !Função || !profileImage) {
      setErrorMessage('Todos os campos são obrigatórios!');
      return;
    }

    try {
      setErrorMessage('');
      const imageUrl = await uploadImage(profileImage);

      const user = auth.currentUser;
      await updateProfile(user, {
        displayName: fullName,
        photoURL: imageUrl,
      });

      const userDoc = doc(db, 'users', user.uid);
      const userData = {
        fullName,
        Matricula,
        Função,
        Setor,
        photoURL: imageUrl,
        userId: user.uid, // Adiciona o userId ao perfil
      };

      await setDoc(userDoc, userData, { merge: true }); // Usa merge para atualizar os campos sem sobrescrever os existentes
      Alert.alert("Perfil atualizado com sucesso!");
      navigation.navigate('AppL');
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const SpotifySpinner = () => (
    <View style={styles.spinnerContainer}>
      <ActivityIndicator size='large' color="#1DB954" />
    </View>
  );

  return (
    <ImageBackground source={require('../assets/fundo.png')} style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.title}>Editar Perfil</Text>
        <View style={styles.imagePickerContainer}>
          <TouchableOpacity onPress={() => pickImage('gallery')}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.profileImage} />
            ) : (
              <View style={styles.placeholderImage}>
                <Text style={styles.placeholderText}>Selecionar Foto</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => pickImage('camera')} style={styles.cameraButton}>
            <Text style={styles.cameraButtonText}>Tirar Foto</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Nome completo"
          onChangeText={setFullName}
          value={fullName}
          placeholderTextColor="#ccc"
        />
        <TextInput
          style={styles.input}
          placeholder="Matricula"
          onChangeText={setMatricula}
          value={Matricula}
          placeholderTextColor="#ccc"
        />
        <TextInput
          style={styles.input}
          placeholder="Função"
          onChangeText={setFunção}
          value={Função}
          placeholderTextColor="#ccc"
        />
        <TextInput
          style={styles.input}
          placeholder="Setor"
          onChangeText={setSetor}
          value={Setor}
          placeholderTextColor="#ccc"
        />
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        <TouchableOpacity style={styles.button} onPress={handleSaveProfile}>
          <Text style={styles.buttonText}>Salvar</Text>
        </TouchableOpacity>
        <Spinner
          visible={loading}
          customIndicator={<SpotifySpinner />}
          textContent={'Carregando...'}
          textStyle={styles.spinnerText}
        />
      </SafeAreaView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: {
    flex: 1,
    resizeMode: "cover",
    justifyContent: "center",
  },
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 32,
    color: '#fff',
    marginBottom: 20,
    fontWeight: 'bold',
  },
  input: {
    width: '80%',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    color: '#fff',
    padding: 15,
    marginBottom: 20,
    borderRadius: 25,
  },
  imagePickerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  profileImage: {
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  placeholderImage: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#ccc',
    fontSize: 16,
  },
  spinnerText: {
    fontSize: 30,
    color: '#fff'
  },
  cameraButton: {
    marginTop: 10,
    backgroundColor: '#1DB954',
    padding: 10,
    borderRadius: 25,
  },
  cameraButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: '#1DB954',
    padding: 15,
    borderRadius: 25,
    width: '80%',
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  spinnerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  error: {
    color: '#FF5733',
    marginBottom: 20,
    fontWeight: 'bold',
  },
});

export default ProfileScreen;
