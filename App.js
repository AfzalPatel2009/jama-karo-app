import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebaseConfig';
import LoginScreen from './screens/LoginScreen';
import UserHomeScreen from './screens/UserHomeScreen';
import AgentScreen from './screens/AgentScreen';
import AdminScreen from './screens/AdminScreen';

export default function App() {
  const [user, setUser] = useState(null);
  const [rates, setRates] = useState({
    'PET Bottles': 15,
    'Hard Plastic': 20,
    'Polythene / Panni': 10,
    'Mix Plastic': 12
  });

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, "settings", "rates"),
      (docSnap) => {
        if (docSnap.exists()) {
          setRates(docSnap.data());
        }
      },
      (error) => {
        console.log("Rates sync info:", error.message);
      }
    );
    return () => unsub();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor="#15803d" barStyle="light-content" />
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
  }
});
