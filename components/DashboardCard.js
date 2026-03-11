import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { theme } from '../theme';

const DashboardCard = ({ title, subtitle, onPress, icon, color }) => {
    return (
        <TouchableOpacity
            style={[styles.card, { borderLeftColor: color || theme.colors.primary }]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={styles.content}>
                <View style={styles.textContainer}>
                    <Text style={styles.title}>{title}</Text>
                    {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                </View>
                {icon && <View style={styles.iconContainer}>{icon}</View>}
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: theme.colors.card,
        borderRadius: theme.borderRadius.medium,
        padding: theme.spacing.medium,
        marginVertical: theme.spacing.small,
        borderLeftWidth: 5,
        ...theme.shadows.medium,
    },
    content: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    textContainer: {
        flex: 1,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.text,
    },
    subtitle: {
        fontSize: 14,
        color: theme.colors.secondaryText,
        marginTop: 2,
    },
    iconContainer: {
        marginLeft: theme.spacing.medium,
    },
});

export default DashboardCard;
