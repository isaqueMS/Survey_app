import React, { useState, useContext, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ImageBackground, Alert, Image, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthContext } from '../createContext';

WebBrowser.maybeCompleteAuthSession();

const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigation = useNavigation();
  const { user, loading, signIn, signUp, signInWithGoogle } = useContext(AuthContext);

  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: "YOUR_GOOGLE_CLIENT_ID", // Substitua pelo seu ID de cliente do Google
  });

  useEffect(() => {
    if (!loading && user) {
      navigation.replace('AppL');
    }
  }, [user, loading]);

  useEffect(() => {
    if (response?.type === "success") {
      const { authentication } = response;
      handleGoogleLoginSuccess(authentication.accessToken, authentication.idToken);
    }
  }, [response]);

  const handleGoogleLoginSuccess = async (accessToken, idToken) => {
    setIsSubmitting(true);
    try {
      // Se tivermos idToken (comum em setups Firebase + Google), usamos o signInWithGoogle do contexto
      if (idToken) {
        await signInWithGoogle(idToken);
      } else {
        // Fallback: busca info do usuário e salva localmente (comportamento anterior melhorado)
        const res = await fetch("https://www.googleapis.com/userinfo/v2/me", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const googleUser = await res.json();
        await AsyncStorage.setItem("@user", JSON.stringify(googleUser));
        // Nota: Sem idToken para o Firebase, o onAuthStateChanged pode não disparar para o Google
        // a menos que o login seja integrado via Firebase Console.
      }
    } catch (error) {
      console.error("Erro no Login Google:", error);
      setErrorMessage("Falha ao entrar com Google.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMessage('Preencha todos os campos.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await signIn(email, password);
    } catch (error) {
      let message = 'Erro ao entrar.';
      switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
          message = 'E-mail ou senha incorretos.';
          break;
        case 'auth/invalid-email':
          message = 'E-mail inválido.';
          break;
        default:
          message = error.message;
      }
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignup = async () => {
    if (!email || !password || !confirmPassword) {
      setErrorMessage('Preencha todos os campos.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('As senhas não correspondem.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await signUp(email, password);
      Alert.alert('Sucesso', 'Bem-vindo! Complete seu perfil.', [{ text: 'OK' }]);
      navigation.navigate('ProfileScreen');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1DB954" />
      </View>
    );
  }

  return (
    <ImageBackground source={require('../assets/fundo.png')} style={styles.background}>
      <View style={styles.container}>
        {isLogin ? (
          <>
            <Image source={require('../assets/sgto.png')} style={styles.imagem} />
            <Text style={styles.title}>SSP-DVM</Text>
            <TextInput
              style={styles.input}
              placeholder="E-mail"
              onChangeText={setEmail}
              value={email}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholderTextColor="#ccc"
            />
            <TextInput
              style={styles.input}
              placeholder="Senha"
              onChangeText={setPassword}
              value={password}
              secureTextEntry
              placeholderTextColor="#ccc"
            />
            {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

            <TouchableOpacity
              style={[styles.button, styles.googleButton]}
              onPress={() => promptAsync()}
              disabled={isSubmitting || !request}
            >
              <Text style={styles.buttonText}>Entrar com Google</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.button}
              onPress={handleLogin}
              disabled={isSubmitting}
            >
              {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Entrar</Text>}
            </TouchableOpacity>

            <Text style={styles.message}>Não tem uma conta?
              <Text style={styles.link} onPress={() => { setIsLogin(false); setErrorMessage(''); }}> Cadastre-se</Text>
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.title}>Cadastro</Text>
            <TextInput
              style={styles.input}
              placeholder="E-mail"
              onChangeText={setEmail}
              value={email}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholderTextColor="#ccc"
            />
            <TextInput
              style={styles.input}
              placeholder="Senha"
              onChangeText={setPassword}
              value={password}
              secureTextEntry
              placeholderTextColor="#ccc"
            />
            <TextInput
              style={styles.input}
              placeholder="Confirmar senha"
              onChangeText={setConfirmPassword}
              value={confirmPassword}
              secureTextEntry
              placeholderTextColor="#ccc"
            />
            {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

            <TouchableOpacity
              style={styles.button}
              onPress={handleSignup}
              disabled={isSubmitting}
            >
              {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Cadastrar</Text>}
            </TouchableOpacity>

            <Text style={styles.message}>Já tem uma conta?
              <Text style={styles.link} onPress={() => { setIsLogin(true); setErrorMessage(''); }}> Faça login</Text>
            </Text>
          </>
        )}
      </View>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: {
    flex: 1,
    resizeMode: "cover",
    justifyContent: "center"
  },
  imagem: {
    height: 140,
    width: 140,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Fundo transparente com overlay preto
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
  button: {
    backgroundColor: '#1DB954', // Verde do Spotify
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
  message: {
    marginTop: 20,
    color: '#fff',
  },
  link: {
    color: '#1DB954', // Verde do Spotify
    fontWeight: 'bold',
  },
  error: {
    color: '#FF5733', // Vermelho forte
    marginBottom: 20,
    fontWeight: 'bold',
  },
  googleButton: {
    backgroundColor: '#4285F4', // Azul do Google
  },
  googleButtonText: {
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
});

export default LoginScreen;
