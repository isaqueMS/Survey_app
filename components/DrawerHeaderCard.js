import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';

export default function DrawerHeaderCard({ name, jobTitle, department, photoURL, darkMode }) {
  const styles = darkMode ? darkStyles : lightStyles;

  return (
    <View style={styles.drawerHeader}>
      <Image
        style={styles.avatar}
        source={photoURL ? { uri: photoURL } : require('../assets/users.jpg')}
      />
      <View style={styles.userInfo}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.jobTitle}>{jobTitle}</Text>
        <Text style={styles.department}>{department}</Text>
      </View>
    </View>
  );
}

const commonStyles = {
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 10,
  },
  userInfo: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  jobTitle: {
    fontSize: 14,
    color: 'gray',
  },
  department: {
    fontSize: 14,
    color: 'gray',
  },
};

const lightStyles = StyleSheet.create({
  ...commonStyles,
  drawerHeader: {
    ...commonStyles.drawerHeader,
    backgroundColor: '#eee',
  },
  name: {
    ...commonStyles.name,
    color: '#333',
  },
  jobTitle: {
    ...commonStyles.jobTitle,
    color: '#666',
  },
  department: {
    ...commonStyles.department,
    color: '#666',
  },
});

const darkStyles = StyleSheet.create({
  ...commonStyles,
  drawerHeader: {
    ...commonStyles.drawerHeader,
    backgroundColor: '#333',
  },
  name: {
    ...commonStyles.name,
    color: '#fff',
  },
  jobTitle: {
    ...commonStyles.jobTitle,
    color: '#ccc',
  },
  department: {
    ...commonStyles.department,
    color: '#ccc',
  },
});
