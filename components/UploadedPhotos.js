import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Image, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { db } from '../firebase'; // Certifique-se de ajustar o caminho de acordo com a sua estrutura
import { collection, getDocs } from 'firebase/firestore';

export default function UploadedPhotos() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPhotos = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'formularios'));
        const fetchedPhotos = querySnapshot.docs.map(doc => doc.data().fotos).flat();
        setPhotos(fetchedPhotos);
      } catch (err) {
        console.error('Erro ao buscar fotos:', err);
        setError('Erro ao buscar fotos. Verifique sua conexão de rede.');
      } finally {
        setLoading(false);
      }
    };

    fetchPhotos();
  }, []);

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={styles.loading} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.photosContainer}>
          {photos.length === 0 ? (
            <Text style={styles.noPhotos}>Nenhuma foto disponível.</Text>
          ) : (
            photos.map((photo, index) => (
              <View key={index} style={styles.photoContainer}>
                <Image source={{ uri: photo.url }} style={styles.image} />
                <Text style={styles.photoObservation}>Observação: {photo.observation}</Text>
                <Text style={styles.photoObservation}>Localização: {photo.location}</Text>
                <Text style={styles.photoObservation}>Lat: {photo.latitude}, Long: {photo.longitude}</Text>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F9F9',
    padding: 20,
  },
  loading: {
    marginTop: 20,
  },
  error: {
    color: '#FF5722',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  photosContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  photoContainer: {
    width: '48%',
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    padding: 10,
  },
  image: {
    width: '100%',
    height: 120,
    borderRadius: 8,
  },
  photoObservation: {
    color: '#333333',
    marginTop: 5,
  },
  noPhotos: {
    textAlign: 'center',
    color: '#333333',
    marginTop: 20,
  },
});
