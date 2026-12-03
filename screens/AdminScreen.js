import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { collection, onSnapshot, doc, setDoc, addDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export default function AdminScreen({ rates, onLogout }) {
  const [newRates, setNewRates] = useState(rates);
  const [completedOrders, setCompletedOrders] = useState([]);
  const [b2bSales, setB2bSales] = useState([]);

  const [companyName, setCompanyName] = useState('');
  const [soldWeight, setSoldWeight] = useState('');
  const [soldAmount, setSoldAmount] = useState('');

  useEffect(() => {
    setNewRates(rates);
  }, [rates]);

  useEffect(() => {
    const unsubPickups = onSnapshot(collection(db, "pickups"), (snap) => {
      const done = snap.docs.map(d => d.data()).filter(item => item.status === 'Completed');
      setCompletedOrders(done);
    });
    const unsubSales = onSnapshot(collection(db, "b2b_sales"), (snap) => {
      setB2bSales(snap.docs.map(d => d.data()));
    });
    return () => {
      unsubPickups();
      unsubSales();
    };
  }, []);

  const updateRates = async () => {
    try {
      await setDoc(doc(db, "settings", "rates"), newRates);
      Alert.alert("Rates Updated ✅", "Aaj ke naye plastic rates sabhi users ko dikhne lage hain!");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  const addB2BSale = async () => {
    const w = parseFloat(soldWeight);
    const amt = parseFloat(soldAmount);
    if (!companyName.trim() || !w || !amt) {
      Alert.alert("Adhuri Jankari", "Company ka naam, wazan aur total amount dalein.");
      return;
    }
    try {
      await addDoc(collection(db, "b2b_sales"), {
        companyName: companyName.trim(),
        soldWeight: w,
        soldAmount: amt,
        date: new Date().toLocaleDateString()
      });
      setCompanyName('');
      setSoldWeight('');
      setSoldAmount('');
      Alert.alert("Saved! ✅", "Recycling company ki sale record ho gayi!");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  const totalBoughtKg = completedOrders.reduce((sum, o) => sum + (o.finalWeight || 0), 0);
  const totalSpent = completedOrders.reduce((sum, o) => sum + (o.finalAmount || 0), 0);
  const totalSoldKg = b2bSales.reduce((sum, s) => sum + (s.soldWeight || 0), 0);
  const totalRevenue = b2bSales.reduce((sum, s) => sum + (s.soldAmount || 0), 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={styles.header}>
        <Text style={styles.title}>👑 Admin - Jama Karo</Text>
        <TouchableOpacity onPress={onLogout}><Text style={styles.logout}>Logout</Text></TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>📈 Business & Stock Hisaab</Text>
        <Text style={styles.stat}>📥 Total Khareeda: {totalBoughtKg.toFixed(1)} kg (Kharcha: ₹{totalSpent})</Text>
        <Text style={styles.stat}>📤 Recycling Co. ko Becha: {totalSoldKg.toFixed(1)} kg (Kamai: ₹{totalRevenue})</Text>
        <Text style={styles.statHighlight}>📦 Bacha Hua Stock: {(totalBoughtKg - totalSoldKg).toFixed(1)} kg</Text>
        <Text style={styles.statHighlight}>💰 Net Cashflow: ₹{totalRevenue - totalSpent}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>⚙️ Plastic Rates Update Karein (₹/kg)</Text>
        {Object.keys(newRates).map((type) => (
          <View key={type} style={styles.rateInputRow}>
            <Text style={styles.rateLabel}>{type}</Text>
            <TextInput
              style={styles.rateInput}
              keyboardType="numeric"
              value={String(newRates[type])}
              onChangeText={(val) => setNewRates({ ...newRates, [type]: Number(val) || 0 })}
            />
          </View>
        ))}
        <TouchableOpacity style={styles.btn} onPress={updateRates}>
          <Text style={styles.btnText}>Rates Save Karein</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>🏭 Recycling Company ko Plastic Bechein</Text>
        <TextInput style={styles.input} placeholder="Recycling Company ka Naam" value={companyName} onChangeText={setCompanyName} />
        <TextInput style={styles.input} placeholder="Kitna Wazan Becha (kg)" keyboardType="decimal-pad" value={soldWeight} onChangeText={setSoldWeight} />
        <TextInput style={styles.input} placeholder="Total Kitne Paise Mile (₹)" keyboardType="decimal-pad" value={soldAmount} onChangeText={setSoldAmount} />
        <TouchableOpacity style={[styles.btn, { backgroundColor: '#2563eb' }]} onPress={addB2BSale}>
          <Text style={styles.btnText}>B2B Sale Record Karein</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 15 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, marginBottom: 15 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#111827' },
  logout: { color: '#dc2626', fontWeight: 'bold', fontSize: 15 },
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 15, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#15803d', marginBottom: 10 },
  stat: { fontSize: 14, color: '#374151', marginBottom: 4 },
  statHighlight: { fontSize: 15, fontWeight: 'bold', color: '#15803d', marginTop: 4 },
  rateInputRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  rateLabel: { fontSize: 15, color: '#374151' },
  rateInput: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 6, padding: 8, width: 80, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 10, marginBottom: 8 },
  btn: { backgroundColor: '#15803d', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontWeight: 'bold' }
});
