import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, View, Text } from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebaseConfig';
import LoginScreen from './screens/LoginScreen';
import UserHomeScreen from './screens/UserHomeScreen';
import AgentScreen from './screens/AgentScreen';
import AdminScreen from './screens/AdminScreen';

export default function App() {
  const [user, setUser] = useState(null);
  const [dbError, setDbError] = useState(null);
  const [rates, setRates] = useState({
    'PET Bottles': 15,
    'Hard Plastic': 20,
    'Polythene / Panni': 10,
    'Mix Plastic': 12
  });

  useEffect(() => {
    try {
      const unsub = onSnapshot(
        doc(db, "settings", "rates"),
        (docSnap) => {
          if (docSnap.exists()) {
            setRates(docSnap.data());
          }
        },
        (error) => {
          setDbError(error.message);
        }
      );
      return () => unsub();
    } catch (err) {
      setDbError(err.message);
    }
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor="#15803d" barStyle="light-content" />
      {dbError && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>⚠️ Database Info: {dbError}</Text>
        </View>
      )}
      {!user && <LoginScreen onLogin={setUser} />}
      {user?.role === 'user' && (
        <UserHomeScreen user={user} rates={rates} onLogout={() => setUser(null)} />
      )}
      {user?.role === 'agent' && (
        <AgentScreen user={user} rates={rates} onLogout={() => setUser(null)} />
      )}
      {user?.role === 'admin' && (
        <AdminScreen rates={rates} onLogout={() => setUser(null)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f3f4f6'
  },
  errorBanner: {
    backgroundColor: '#fee2e2',
    padding: 8
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 12,
    textAlign: 'center'
  }
});
