import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { theme } from '../theme';

const FormField = ({ label, value, onChangeText, placeholder, multiline, textArea, sectionLabel }) => {
    if (sectionLabel) {
        return <Text style={styles.sectionLabel}>{sectionLabel}</Text>;
    }

    return (
        <View style={styles.container}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                style={[styles.input, textArea && styles.textArea]}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                multiline={multiline || textArea}
                placeholderTextColor={theme.colors.secondaryText}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { marginBottom: 15 },
    label: { fontSize: 14, fontWeight: '600', color: theme.colors.secondaryText, marginBottom: 5 },
    input: { backgroundColor: theme.colors.background, borderRadius: theme.borderRadius.medium, padding: 12, fontSize: 15, color: theme.colors.text, borderWidth: 1, borderColor: theme.colors.border },
    textArea: { height: 100, textAlignVertical: 'top' },
    sectionLabel: { fontSize: 15, fontWeight: 'bold', color: theme.colors.primary, marginTop: 15, marginBottom: 10 },
});

export default FormField;
