import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, Linking } from 'react-native';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export default function AgentScreen({ user, rates, onLogout }) {
  const [pickups, setPickups] = useState([]);
  const [actualWeights, setActualWeights] = useState({});

  useEffect(() => {
    const q = query(collection(db, "pickups"), where("status", "==", "Pending"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: doc.id, ...d.data() }));
      setPickups(list);
    });
    return () => unsubscribe();
  }, []);

  const openMap = (url) => {
    if (url && url.startsWith('http')) {
      Linking.openURL(url);
    } else {
      Alert.alert("GPS Link Nahi Hai", "Customer ne GPS link nahi bheja hai, likhe hue address par jayein.");
    }
  };

  const completePickup = async (item) => {
    const rawWeight = actualWeights[item.id] ? parseFloat(actualWeights[item.id]) : parseFloat(item.weight);
    if (!rawWeight || rawWeight <= 0) {
      Alert.alert("Galat Wazan", "Kripya sahi wazan dalein.");
      return;
    }

    const rate = rates[item.plasticType] || 15;
    const finalAmount = Math.round(rawWeight * rate);

    try {
      await updateDoc(doc(db, "pickups", item.id), {
        status: 'Completed',
        finalWeight: rawWeight,
        finalAmount,
        completedBy: user.name,
        completedAt: new Date().toISOString()
      });
      Alert.alert(
        "Pickup Complete! ✅",
        `Customer ko ₹${finalAmount} (${item.paymentMode}) dekar pickup close kar diya gaya hai.`
      );
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={styles.header}>
        <Text style={styles.title}>🚚 Agent: {user.name}</Text>
        <TouchableOpacity onPress={onLogout}><Text style={styles.logout}>Logout</Text></TouchableOpacity>
      </View>

      {pickups.length === 0 ? (
        <Text style={styles.empty}>Abhi koi pending pickup nahi hai.</Text>
      ) : (
        pickups.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.custName}>👤 {item.customerName} ({item.customerPhone})</Text>
            <Text style={styles.info}>🛍️ {item.plasticType} | Approx: {item.weight} kg</Text>
            <Text style={styles.info}>🏠 Address: {item.address}</Text>
            <Text style={styles.payBadge}>
              💳 Mode: {item.paymentMode} {item.upiId !== 'Cash on Pickup' ? `(${item.upiId})` : ''}
            </Text>

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.callBtn} onPress={() => Linking.openURL(`tel:${item.customerPhone}`)}>
                <Text style={styles.btnText}>📞 Call</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.mapBtn} onPress={() => openMap(item.gpsLink)}>
                <Text style={styles.btnText}>📍 Open GPS Map</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder={`Exact Wazan Dalein (Default: ${item.weight} kg)`}
              keyboardType="decimal-pad"
              value={actualWeights[item.id] || ''}
              onChangeText={(val) => setActualWeights({ ...actualWeights, [item.id]: val })}
            />

            <TouchableOpacity style={styles.doneBtn} onPress={() => completePickup(item)}>
              <Text style={styles.doneBtnText}>✅ Weight Confirm & Payment Done</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 15 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, marginBottom: 15 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#15803d' },
  logout: { color: '#dc2626', fontWeight: 'bold', fontSize: 15 },
  empty: { textAlign: 'center', marginTop: 50, color: '#6b7280', fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 15, elevation: 2 },
  custName: { fontSize: 16, fontWeight: 'bold', color: '#111827' },
  info: { fontSize: 14, color: '#374151', marginTop: 4 },
  payBadge: { fontSize: 14, fontWeight: 'bold', color: '#2563eb', marginTop: 4 },
  btnRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  callBtn: { flex: 1, backgroundColor: '#059669', padding: 10, borderRadius: 8, marginRight: 5, alignItems: 'center' },
  mapBtn: { flex: 1, backgroundColor: '#2563eb', padding: 10, borderRadius: 8, marginLeft: 5, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 10, marginTop: 10, backgroundColor: '#f9fafb' },
  doneBtn: { backgroundColor: '#15803d', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  doneBtnText: { color: '#fff', fontWeight: 'bold' }
  });
