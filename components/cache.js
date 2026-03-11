import AsyncStorage from '@react-native-async-storage/async-storage';

export const storeDataInCache = async (key, value) => {
  try {
    const jsonValue = JSON.stringify(value);
    await AsyncStorage.setItem(key, jsonValue);
  } catch (e) {
    console.error('Erro ao armazenar dados no cache', e);
  }
};

export const getDataFromCache = async (key) => {
  try {
    const jsonValue = await AsyncStorage.getItem(key);
    return jsonValue != null ? JSON.parse(jsonValue) : null;
  } catch (e) {
    console.error('Erro ao recuperar dados do cache', e);
  }
};
