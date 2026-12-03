import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from './firebaseConfig';
import LoginScreen from './screens/LoginScreen';
import UserHomeScreen from './screens/UserHomeScreen';
import AgentScreen from './screens/AgentScreen';
import AdminScreen from './screens/AdminScreen';

const SESSION_KEY = 'jama_karo_login_session';\nconst LANGUAGE_KEY = 'jama_karo_language';

export default function App() {
  const [user, setUser] = useState(null);\n  const [language, setLanguage] = useState('hi');
  const [restoringSession, setRestoringSession] = useState(true);
  const [rates, setRates] = useState({
    'PET Bottles': 15,
    'Hard Plastic': 20,
    'Polythene / Panni': 10,
    'Mix Plastic': 12
  });

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const savedLanguage = await AsyncStorage.getItem(LANGUAGE_KEY);\n        if (savedLanguage && ['hi', 'mr', 'en'].includes(savedLanguage)) setLanguage(savedLanguage);\n        const savedSession = await AsyncStorage.getItem(SESSION_KEY);
        if (savedSession) {
          const savedUser = JSON.parse(savedSession);
          // Admin access is deliberately not restored automatically for security.
          if (savedUser && (savedUser.role === 'user' || savedUser.role === 'agent')) {
            setUser(savedUser);
          }
        }
      } catch (error) {
        console.log('Saved login session restore failed:', error);
      } finally {
        setRestoringSession(false);
      }
    };

    restoreSession();
  }, []);

  const handleLogin = async (newUser) => {
    try {
      if (newUser.role === 'user' || newUser.role === 'agent') {
        await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
      } else {
        await AsyncStorage.removeItem(SESSION_KEY);
      }
    } catch (error) {
      console.log('Login session save failed:', error);
    }
    setUser(newUser);
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem(SESSION_KEY);
    } catch (error) {
      console.log('Login session clear failed:', error);
    }
    setUser(null);
  };

  const loadRates = async () => {
    const liveRates = await db.getRates();
    if (liveRates && Object.keys(liveRates).length > 0) {
      setRates(liveRates);
    }
  };

  useEffect(() => {
    loadRates();
  }, [user]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor="#15803d" barStyle="light-content" />
      {restoringSession ? null : !user && <LoginScreen onLogin={handleLogin} language={language} onLanguageChange={async (next) => { setLanguage(next); await AsyncStorage.setItem(LANGUAGE_KEY, next); }} />}
      {user?.role === 'user' && (
        <UserHomeScreen user={user} rates={rates} onLogout={handleLogout} language={language} />
      )}
      {user?.role === 'agent' && (
        <AgentScreen user={user} rates={rates} onLogout={handleLogout} />
      )}
      {user?.role === 'admin' && (
        <AdminScreen rates={rates} onRatesUpdated={loadRates} onLogout={handleLogout} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f3f4f6' }
});
