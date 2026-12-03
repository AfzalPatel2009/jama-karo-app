import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, Linking, Image } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { db } from '../firebaseConfig';

export default function UserHomeScreen({ user, rates, onLogout }) {
  const plasticOptions = Object.keys(rates);
  const [plasticType, setPlasticType] = useState(plasticOptions[0] || 'PET Bottles');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [weight, setWeight] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [upiId, setUpiId] = useState('');
  const [gpsLink, setGpsLink] = useState('');
  const [photoUri, setPhotoUri] = useState(null);
  const [photoBase64, setPhotoBase64] = useState('');
  const [loadingLoc, setLoadingLoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const currentRate = rates[plasticType] || 0;
  const numericWeight = parseFloat(weight) || 0;
  const liveEstimate = Math.round(numericWeight * currentRate);

  // Camera ya Gallery se Plastic ki Photo lena
  const pickPlasticPhoto = () => {
    Alert.alert(
      "Plastic Waste Photo 📸",
      "Photo kaise upload karna chahte hain?",
      [
        {
          text: "📷 Camera se Khinchein",
          onPress: async () => {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert("Permission Denied", "Camera permission allow karein.");
              return;
            }
            const result = await ImagePicker.launchCameraAsync({
              quality: 0.3,
              base64: true,
              allowsEditing: true
            });
            if (!result.canceled && result.assets[0]) {
              setPhotoUri(result.assets[0].uri);
              setPhotoBase64(result.assets[0].base64 || '');
            }
          }
        },
        {
          text: "🖼️ Gallery se Chunein",
          onPress: async () => {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert("Permission Denied", "Gallery permission allow karein.");
              return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
              quality: 0.3,
              base64: true,
              allowsEditing: true
            });
            if (!result.canceled && result.assets[0]) {
              setPhotoUri(result.assets[0].uri);
              setPhotoBase64(result.assets[0].base64 || '');
            }
          }
        },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };

  const getLiveLocation = async () => {
    try {
      setLoadingLoc(true);
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Live location ke liye GPS permission allow karein.');
        setLoadingLoc(false);
        return;
      }
      let location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });
      const mapUrl = `https://google.com{location.coords.latitude},${location.coords.longitude}`;
      setGpsLink(mapUrl);
      Alert.alert('Location Captured ✅', 'Aapki Live GPS Location add ho gayi hai!');
    } catch (error) {
      Alert.alert('GPS Error', 'Location nahi mil payi. Kripya phone ka GPS/Location ON karein.');
    } finally {
      setLoadingLoc(false);
    }
  };

  const openWhatsAppDirect = async (message) => {
    const adminWhatsApp = "919511926356";
    const encodedMsg = encodeURIComponent(message);
    const waUrl = `https://wa.me{adminWhatsApp}?text=${encodedMsg}`;

    try {
      await Linking.openURL(waUrl);
    } catch (err) {
      Alert.alert("WhatsApp Error", "WhatsApp open nahi ho paya. Kripya check karein ki WhatsApp install hai.");
    }
  };

  const handleBookPickup = async () => {
    if (!numericWeight || numericWeight <= 0) {
      Alert.alert('Galat Wazan', 'Kripya plastic ka sahi wazan (kg mein) dalein.');
      return;
    }
    if (!address.trim()) {
      Alert.alert('Address Missing', 'Kripya apna pura ghar ya dukaan ka address dalein.');
      return;
    }
    if (paymentMode === 'UPI' && !upiId.trim()) {
      Alert.alert('UPI ID Missing', 'Payment lene ke liye apni UPI ID ya number dalein.');
      return;
    }

    setSubmitting(true);

    const orderData = {
      customerName: user.name,
      customerPhone: user.phone,
      plasticType,
      ratePerKg: currentRate,
      weight: numericWeight,
      estimatedAmount: liveEstimate,
      address: address.trim(),
      gpsLink: gpsLink || 'Not Provided',
      paymentMode,
      upiId: paymentMode === 'UPI' ? upiId.trim() : 'Cash on Pickup',
      hasPhoto: photoBase64 ? 'Yes' : 'No',
      photoData: photoBase64 ? `data:image/jpeg;base64,${photoBase64}` : '',
      status: 'Pending',
      createdAt: new Date().toISOString()
    };

    try {
      await db.addDoc("pickups", orderData);
      } catch (dbErr) {
      console.log("DB save skipped:", dbErr.message);
    }

      const message =
        `♻️ *NAYA PLASTIC PICKUP - JAMA KARO* ♻️\n\n` +
        `👤 *Customer:* ${user.name}\n` +
        `📞 *Mobile:* ${user.phone}\n` +
        `🛍️ *Plastic Type:* ${plasticType} (₹${currentRate}/kg)\n` +
        `⚖️ *Approx Weight:* ${numericWeight} kg\n` +
        `💰 *Est. Amount:* ₹${liveEstimate}\n` +
        `💳 *Payment:* ${paymentMode} ${paymentMode === 'UPI' ? `(${upiId.trim()})` : ''}\n` +
        `🏠 *Address:* ${address.trim()}\n` +
        `📍 *Live GPS Location:* ${gpsLink || 'GPS capture nahi hua'}\n` +
        `📸 *Plastic Photo:* ${photoBase64 ? 'App mein upload ki hai (Main WhatsApp par bhi bhej raha hoon)' : 'Not attached'}`;

      const hadPhoto = !!photoBase64;
      setWeight('');
      setAddress('');
      setGpsLink('');
      setPhotoUri(null);
      setPhotoBase64('');

      if (hadPhoto) {
        Alert.alert(
          "Pickup Booked! 🎉",
          "Ab WhatsApp khulega—message bhejne ke baad WhatsApp ke 📎 (Camera/Gallery) button se plastic ki photo bhi send kar dein!",
          [{ text: "WhatsApp Kholen →", onPress: () => openWhatsAppDirect(message) }]
        );
      } else {
        await openWhatsAppDirect(message);
      }
    } catch (error) {
      Alert.alert("Error", "Order save nahi ho paya. Internet check karein: " + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Namaste, {user.name} 👋</Text>
        <TouchableOpacity onPress={onLogout}><Text style={styles.logout}>Logout</Text></TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>📊 Aaj ke Plastic Rates (₹/kg)</Text>
        {Object.entries(rates).map(([type, price]) => (
          <View key={type} style={styles.rateRow}>
            <Text style={styles.rateText}>{type}</Text>
            <Text style={styles.ratePrice}>₹{price} / kg</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>🚚 Plastic Pickup Book Karein</Text>

        <Text style={styles.label}>Plastic ki Category Chunein:</Text>
        <TouchableOpacity
          style={styles.dropdownHeader}
          onPress={() => setDropdownOpen(!dropdownOpen)}
          activeOpacity={0.8}
        >
          <Text style={styles.dropdownSelectedText}>
            {plasticType} — ₹{currentRate} / kg
          </Text>
          <Text style={styles.dropdownArrow}>{dropdownOpen ? '▲' : '▼'}</Text>
        </TouchableOpacity>

        {dropdownOpen && (
          <View style={styles.dropdownList}>
            {Object.entries(rates).map(([type, price]) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.dropdownItem,
                  plasticType === type && styles.dropdownItemActive
                ]}
                onPress={() => {
                  setPlasticType(type);
                  setDropdownOpen(false);
                }}
              >
                <Text style={[
                  styles.dropdownItemText,
                  plasticType === type && styles.dropdownItemTextActive
                ]}>
                  {type}
                </Text>
                <Text style={[
                  styles.dropdownItemPrice,
                  plasticType === type && styles.dropdownItemTextActive
                ]}>
                  ₹{price} / kg
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={styles.label}>Andaazan Wazan (kg mein):</Text>
        <TextInput
          style={styles.input}
          placeholder="Jaise: 5 ya 2.5"
          keyboardType="decimal-pad"
          value={weight}
          onChangeText={setWeight}
        />

        {numericWeight > 0 && (
          <View style={styles.estimateBox}>
            <Text style={styles.estimateText}>
              💰 Andaazan Kamai ({numericWeight} kg × ₹{currentRate}):{' '}
              <Text style={styles.estimateAmount}>₹{liveEstimate}</Text>
            </Text>
          </View>
        )}

        {/* Plastic Photo Upload Section */}
        <Text style={styles.label}>Plastic Waste ki Photo (Optional):</Text>
        <TouchableOpacity style={styles.photoBtn} onPress={pickPlasticPhoto}>
          <Text style={styles.photoBtnText}>
            {photoUri ? '🔄 Photo Badlein' : '📸 Plastic ki Photo Khinchein / Upload Karein'}
          </Text>
        </TouchableOpacity>

        {photoUri && (
          <View style={styles.previewBox}>
            <Image source={{ uri: photoUri }} style={styles.previewImg} />
            <TouchableOpacity onPress={() => { setPhotoUri(null); setPhotoBase64(''); }}>
              <Text style={styles.removePhoto}>❌ Photo Hatayein</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.label}>Pickup Address:</Text>
        <TextInput
          style={[styles.input, { height: 75, textAlignVertical: 'top' }]}
          placeholder="Pura Ghar / Dukaan ka Address likhein"
          multiline
          value={address}
          onChangeText={setAddress}
        />

        <TouchableOpacity style={styles.gpsBtn} onPress={getLiveLocation} disabled={loadingLoc}>
          <Text style={styles.gpsBtnText}>
            {loadingLoc ? 'Location dhundh rahe hain...' : gpsLink ? '✅ Live GPS Location Added' : '📍 Current Live GPS Location Add Karein'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>Paisa Kaise Lenge?</Text>
        <View style={styles.payRow}>
          {['UPI', 'Cash'].map((mode) => (
            <TouchableOpacity
              key={mode}
              style={[styles.payBtn, paymentMode === mode && styles.payBtnActive]}
              onPress={() => setPaymentMode(mode)}
            >
              <Text style={paymentMode === mode ? styles.payTextActive : styles.payText}>
                {mode === 'UPI' ? '📱 Online UPI' : '💵 Cash on Pickup'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {paymentMode === 'UPI' && (
          <TextInput
            style={styles.input}
            placeholder="Apni UPI ID ya PhonePe/GPay Number dalein"
            value={upiId}
            onChangeText={setUpiId}
          />
        )}

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
          onPress={handleBookPickup}
          disabled={submitting}
        >
          <Text style={styles.submitBtnText}>
            {submitting ? 'Booking ho rahi hai...' : 'Confirm Pickup & Send WhatsApp 🚀'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', padding: 15 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 15 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  logout: { color: '#dc2626', fontWeight: 'bold', fontSize: 15 },
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 15, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#15803d', marginBottom: 10 },
  rateRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 0.5, borderColor: '#e5e7eb' },
  rateText: { fontSize: 15, color: '#374151' },
  ratePrice: { fontSize: 15, fontWeight: 'bold', color: '#16a34a' },
  label: { fontSize: 14, fontWeight: 'bold', color: '#374151', marginTop: 12, marginBottom: 6 },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#16a34a',
    borderRadius: 8,
    padding: 14,
    backgroundColor: '#f0fdf4'
  },
  dropdownSelectedText: { fontSize: 15, fontWeight: 'bold', color: '#15803d' },
  dropdownArrow: { fontSize: 14, color: '#15803d', fontWeight: 'bold' },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    marginTop: 4,
    backgroundColor: '#fff',
    overflow: 'hidden'
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 13,
    borderBottomWidth: 0.5,
    borderColor: '#e5e7eb'
  },
  dropdownItemActive: { backgroundColor: '#16a34a' },
  dropdownItemText: { fontSize: 15, color: '#374151' },
  dropdownItemPrice: { fontSize: 15, fontWeight: 'bold', color: '#16a34a' },
  dropdownItemTextActive: { color: '#fff', fontWeight: 'bold' },
  estimateBox: {
    backgroundColor: '#fef9c3',
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#fde047'
  },
  estimateText: { fontSize: 14, color: '#854d0e' },
  estimateAmount: { fontSize: 16, fontWeight: 'bold', color: '#15803d' },
  photoBtn: {
    backgroundColor: '#0f766e',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center'
  },
  photoBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  previewBox: { alignItems: 'center', marginTop: 10, backgroundColor: '#f9fafb', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  previewImg: { width: 160, height: 160, borderRadius: 8 },
  removePhoto: { color: '#dc2626', fontWeight: 'bold', marginTop: 6, fontSize: 13 },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, backgroundColor: '#f9fafb' },
  gpsBtn: { backgroundColor: '#2563eb', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  gpsBtnText: { color: '#fff', fontWeight: 'bold' },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  payBtn: { flex: 1, padding: 12, borderWidth: 1, borderColor: '#15803d', borderRadius: 8, marginHorizontal: 4, alignItems: 'center' },
  payBtnActive: { backgroundColor: '#15803d' },
  payText: { color: '#15803d', fontWeight: 'bold' },
  payTextActive: { color: '#fff', fontWeight: 'bold' },
  submitBtn: { backgroundColor: '#15803d', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 15 },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
