import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

const ModernSearchBar = ({ value, onChangeText, placeholder }) => {
    return (
        <View style={styles.container}>
            <Ionicons name="search" size={20} color={theme.colors.secondaryText} style={styles.icon} />
            <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder || "Buscar..."}
                placeholderTextColor={theme.colors.secondaryText}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.colors.card,
        borderRadius: theme.borderRadius.medium,
        paddingHorizontal: theme.spacing.medium,
        height: 50,
        ...theme.shadows.light,
        marginVertical: theme.spacing.small,
    },
    icon: {
        marginRight: theme.spacing.small,
    },
    input: {
        flex: 1,
        color: theme.colors.text,
        fontSize: 16,
    },
});

export default ModernSearchBar;
