import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';

export default function LoginScreen({ onLogin }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('user');
  const [secretCode, setSecretCode] = useState('');

  const handleLogin = () => {
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/[^0-9]/g, '');

    if (!cleanName) {
      Alert.alert("Naam Zaroori Hai", "Kripya apna pura naam dalein.");
      return;
    }
    if (cleanPhone.length !== 10) {
      Alert.alert("Galat Number", "Kripya 10-digit ka sahi mobile number dalein.");
      return;
    }
    if (role === 'admin' && secretCode !== 'admin123') {
      Alert.alert("Access Denied", "Galat Admin Password!");
      return;
    }
    if (role === 'agent' && secretCode !== 'agent123') {
      Alert.alert("Access Denied", "Galat Pickup Agent Code!");
      return;
    }

    onLogin({ name: cleanName, phone: cleanPhone, role });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <Text style={styles.logo}>♻️ JAMA KARO</Text>
      <Text style={styles.subtitle}>Plastic Becho, Paisa Kamao!</Text>

      <View style={styles.roleContainer}>
        {[
          { key: 'user', label: 'Customer' },
          { key: 'agent', label: 'Pickup Boy' },
          { key: 'admin', label: 'Admin' }
        ].map((r) => (
          <TouchableOpacity
            key={r.key}
            style={[styles.roleBtn, role === r.key && styles.roleBtnActive]}
            onPress={() => {
              setRole(r.key);
              setSecretCode('');
            }}
          >
            <Text style={[styles.roleText, role === r.key && styles.roleTextActive]}>
              {r.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        style={styles.input}
        placeholder="Aapka Pura Naam"
        value={name}
        onChangeText={setName}
      />
      <TextInput
        style={styles.input}
        placeholder="Mobile Number (10 digits)"
        keyboardType="phone-pad"
        maxLength={10}
        value={phone}
        onChangeText={setPhone}
      />

      {role === 'admin' && (
        <TextInput
          style={styles.input}
          placeholder="Admin Password (admin123)"
          secureTextEntry
          value={secretCode}
          onChangeText={setSecretCode}
        />
      )}

      {role === 'agent' && (
        <TextInput
          style={styles.input}
          placeholder="Agent Code (agent123)"
          secureTextEntry
          value={secretCode}
          onChangeText={setSecretCode}
        />
      )}

      <TouchableOpacity style={styles.loginBtn} onPress={handleLogin}>
        <Text style={styles.loginBtnText}>Aage Badhein →</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#f0fdf4' },
  logo: { fontSize: 32, fontWeight: 'bold', color: '#15803d', textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#4b5563', textAlign: 'center', marginBottom: 30 },
  roleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  roleBtn: { flex: 1, padding: 12, borderWidth: 1, borderColor: '#15803d', borderRadius: 8, marginHorizontal: 4, alignItems: 'center' },
  roleBtnActive: { backgroundColor: '#15803d' },
  roleText: { color: '#15803d', fontWeight: 'bold', fontSize: 13 },
  roleTextActive: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  input: { backgroundColor: '#fff', padding: 14, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#d1d5db' },
  loginBtn: { backgroundColor: '#16a34a', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  loginBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});
