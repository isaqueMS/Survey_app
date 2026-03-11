import React from 'react';
import { TouchableOpacity, Text, Alert, StyleSheet, View, Dimensions } from 'react-native';
import { auth } from '../firebase';
import { useNavigation } from '@react-navigation/native';
import Foto from './foto';

const Logout = () => {
  const navigation = useNavigation();

  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigation.navigate('Login');
    } catch (error) {
      console.error('Erro ao fazer logout:', error.message);
      Alert.alert('Erro', 'Erro ao fazer logout. Por favor, tente novamente.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.leftContent}>
        <Foto />
      </View>
      <View style={styles.rightContent}>
        <TouchableOpacity style={styles.button} onPress={handleLogout}>
          <Text style={styles.buttonText}>Sair</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const screenWidth = Dimensions.get('window').width;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: screenWidth,
    paddingTop: 10,
    paddingHorizontal: 20,
  },
  leftContent: {
    maxWidth: screenWidth * 0.45,
  },
  rightContent: {
    maxWidth: screenWidth * 0.45,
  },
  button: {
    backgroundColor: '#FF5733',
    padding: 10,
    borderRadius: 5,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    marginLeft: 5,
  },
});

export default Logout;
