import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';

const StatCard = ({ label, value, color, icon }) => {
    return (
        <View style={[styles.container, { backgroundColor: color || theme.colors.primary }]}>
            <View style={styles.row}>
                <Text style={styles.value}>{value}</Text>
                {icon}
            </View>
            <Text style={styles.label}>{label}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        borderRadius: theme.borderRadius.medium,
        padding: theme.spacing.medium,
        margin: theme.spacing.tiny,
        justifyContent: 'center',
        ...theme.shadows.light,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    value: {
        fontSize: 24,
        fontWeight: 'bold',
        color: theme.colors.white,
    },
    label: {
        fontSize: 12,
        color: theme.colors.white,
        opacity: 0.9,
        marginTop: 4,
    },
});

export default StatCard;
