import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { db } from '../firebaseConfig';

export default function LoginScreen({ onLogin, language = 'hi', onLanguageChange }) {\n  const languageNames = { hi: 'हिंदी', mr: 'मराठी', en: 'English' };
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [staffMode, setStaffMode] = useState(false);
  const [staffType, setStaffType] = useState('agent'); // 'agent' or 'admin'
  const [secretCode, setSecretCode] = useState('');
  const [checking, setChecking] = useState(false);

  // Is phone ka unique session/device token
  const deviceTokenRef = useRef(`DEV_${Platform.OS}_${Math.random().toString(36).substring(2, 12)}`);

  const handleCustomerLogin = () => {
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
    onLogin({ name: cleanName, phone: cleanPhone, role: 'user' });
  };

  const handleStaffLogin = async () => {
    const cleanName = name.trim() || 'Staff';
    const cleanPhone = phone.replace(/[^0-9]/g, '');

    if (cleanPhone.length !== 10) {
      Alert.alert("Galat Number", "Apna 10-digit mobile number dalein.");
      return;
    }

    if (staffType === 'agent') {
      if (secretCode !== 'agent123') {
        Alert.alert("Access Denied", "Galat Pickup Partner Code!");
        return;
      }
      onLogin({ name: cleanName, phone: cleanPhone, role: 'agent' });
      return;
    }

    // ADMIN 1-DEVICE + OWNER NUMBER SECURITY CHECK
    if (staffType === 'admin') {
      if (cleanPhone !== '9511926356') {
        Alert.alert("Unauthorized", "Admin Panel sirf Owner ke registered number par khul sakta hai!");
        return;
      }
      if (secretCode !== 'admin123') {
        Alert.alert("Access Denied", "Galat Admin Password!");
        return;
      }

      setChecking(true);
      const isAllowed = await db.verifyAdminDevice(deviceTokenRef.current);
      setChecking(false);

      if (!isAllowed) {
        Alert.alert(
          "Device Locked 🔒",
          "Admin Panel pehle hi Owner ke primary phone par register ho chuka hai. Dusre device par access band hai."
        );
        return;
      }

      onLogin({ name: cleanName, phone: cleanPhone, role: 'admin' });
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.card}>
        <Text style={styles.logo}>♻️ JAMA KARO</Text>\n        <View style={styles.languageRow}>{['hi', 'mr', 'en'].map((code) => (\n          <TouchableOpacity key={code} style={[styles.languageBtn, language === code && styles.languageActive]} onPress={() => onLanguageChange && onLanguageChange(code)}>\n            <Text style={[styles.languageText, language === code && styles.languageTextActive]}>{languageNames[code]}</Text>\n          </TouchableOpacity>\n        ))}</View>
        <Text style={styles.subtitle}>
          {staffMode ? 'Partner & Admin Portal' : 'Ghar Baithe Plastic Bechein, Paisa Kamao!'}
        </Text>

        {staffMode && (
          <View style={styles.roleContainer}>
            <TouchableOpacity
              style={[styles.roleBtn, staffType === 'agent' && styles.roleBtnActive]}
              onPress={() => { setStaffType('agent'); setSecretCode(''); }}
            >
              <Text style={[styles.roleText, staffType === 'agent' && styles.roleTextActive]}>
                🚚 Pickup Partner
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleBtn, staffType === 'admin' && styles.roleBtnActive]}
              onPress={() => { setStaffType('admin'); setSecretCode(''); }}
            >
              <Text style={[styles.roleText, staffType === 'admin' && styles.roleTextActive]}>
                👑 Owner Admin
              </Text>
            </TouchableOpacity>
          </View>
        )}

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

        {staffMode && (
          <TextInput
            style={styles.input}
            placeholder={staffType === 'admin' ? "Admin Secret Password" : "Pickup Partner Code"}
            secureTextEntry
            value={secretCode}
            onChangeText={setSecretCode}
          />
        )}

        <TouchableOpacity
          style={styles.loginBtn}
          onPress={staffMode ? handleStaffLogin : handleCustomerLogin}
          disabled={checking}
        >
          <Text style={styles.loginBtnText}>
            {checking ? 'Device Verify Ho Raha Hai...' : 'Continue →'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Discrete Switch (Like Flipkart Seller/Partner Link) */}
      <TouchableOpacity
        style={styles.staffSwitch}
        onPress={() => {
          setStaffMode(!staffMode);
          setSecretCode('');
        }}
      >
        <Text style={styles.staffSwitchText}>
          {staffMode ? '← Customer Login par Wapas Jayein' : 'Delivery Partner / Staff Login'}
        </Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#f0fdf4' },
  card: { backgroundColor: '#fff', padding: 22, borderRadius: 16, elevation: 3 },
  logo: { fontSize: 30, fontWeight: 'bold', color: '#15803d', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#4b5563', textAlign: 'center', marginTop: 4, marginBottom: 24 },
  languageRow: { flexDirection: 'row', justifyContent: 'center', marginVertical: 14 },\n  languageBtn: { paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: '#15803d', borderRadius: 20, marginHorizontal: 5 },\n  languageActive: { backgroundColor: '#15803d' },\n  languageText: { color: '#15803d', fontWeight: 'bold' },\n  languageTextActive: { color: '#fff' },\n  roleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  roleBtn: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#15803d', borderRadius: 8, marginHorizontal: 4, alignItems: 'center' },
  roleBtnActive: { backgroundColor: '#15803d' },
  roleText: { color: '#15803d', fontWeight: 'bold', fontSize: 13 },
  roleTextActive: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  input: { backgroundColor: '#f9fafb', padding: 14, borderRadius: 8, marginBottom: 14, borderWidth: 1, borderColor: '#d1d5db', fontSize: 15 },
  loginBtn: { backgroundColor: '#16a34a', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 5 },
  loginBtnText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  staffSwitch: { marginTop: 25, alignItems: 'center' },
  staffSwitchText: { color: '#6b7280', fontSize: 13, textDecorationLine: 'underline' }
});
