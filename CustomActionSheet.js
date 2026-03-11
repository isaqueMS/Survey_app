import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function CustomActionSheet({ visible, onClose, onSelectOption }) {
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <TouchableOpacity style={styles.optionButton} onPress={() => onSelectOption('takePhoto')}>
            <Text style={styles.optionText}>Tirar Foto</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.optionButton} onPress={() => onSelectOption('selectPhoto')}>
            <Text style={styles.optionText}>Selecionar Foto</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.optionButton} onPress={onClose}>
            <Text style={styles.optionText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    width: 300,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
  },
  optionButton: {
    paddingVertical: 15,
    width: '100%',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  optionText: {
    fontSize: 18,
    color: '#007AFF',
  },
});
