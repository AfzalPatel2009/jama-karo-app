// 100% Crash-Free Firebase Firestore REST Connection + 1-Device Admin Lock
const PROJECT_ID = "YOUR_PROJECT_ID"; // <-- Apni Project ID zaroor rakhein
const BASE_URL = `https://googleapis.com{PROJECT_ID}/databases/(default)/documents`;

export const db = {
  async getRates() {
    try {
      const res = await fetch(`${BASE_URL}/settings/rates`);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data.fields) return null;
      const rates = {};
      for (const [key, val] of Object.entries(data.fields)) {
        rates[key] = Number(val.integerValue || val.doubleValue || 0);
      }
      return rates;
    } catch (e) {
      return null;
    }
  },

  async saveRates(ratesObj) {
    const fields = {};
    for (const [key, val] of Object.entries(ratesObj)) {
      fields[key] = { integerValue: String(Math.round(Number(val) || 0)) };
    }
    const res = await fetch(`${BASE_URL}/settings/rates`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields })
    });
    if (!res.ok) throw new Error("Rates save nahi ho paye");
  },

  async addDoc(collectionName, dataObj) {
    const fields = {};
    for (const [key, val] of Object.entries(dataObj)) {
      if (typeof val === 'number') {
        fields[key] = { doubleValue: val };
      } else {
        fields[key] = { stringValue: String(val) };
      }
    }
    const res = await fetch(`${BASE_URL}/${collectionName}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields })
    });
    if (!res.ok) throw new Error("Data save nahi ho paya");
  },

  async getDocs(collectionName) {
    try {
      const res = await fetch(`${BASE_URL}/${collectionName}`);
      if (!res.ok) return [];
      const data = await res.json();
      if (!data.documents) return [];
      return data.documents.map((doc) => {
        const id = doc.name.split('/').pop();
        const item = { id };
        if (doc.fields) {
          for (const [key, val] of Object.entries(doc.fields)) {
            item[key] = val.stringValue !== undefined
              ? val.stringValue
              : Number(val.doubleValue ?? val.integerValue ?? 0);
          }
        }
        return item;
      });
    } catch (e) {
      return [];
    }
  },

  async updateDoc(collectionName, docId, updateObj) {
    const fields = {};
    const maskParams = [];
    for (const [key, val] of Object.entries(updateObj)) {
      maskParams.push(`updateMask.fieldPaths=${key}`);
      if (typeof val === 'number') {
        fields[key] = { doubleValue: val };
      } else {
        fields[key] = { stringValue: String(val) };
      }
    }
    const res = await fetch(`${BASE_URL}/${collectionName}/${docId}?${maskParams.join('&')}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields })
    });
    if (!res.ok) throw new Error("Update fail ho gaya");
  },

  // 1-Device Admin Lock Check & Register
  async verifyAdminDevice(localDeviceToken) {
    try {
      const res = await fetch(`${BASE_URL}/settings/admin_lock`);
      if (res.ok) {
        const data = await res.json();
        const lockedToken = data.fields?.deviceToken?.stringValue;
        if (lockedToken && lockedToken !== localDeviceToken) {
          return false; // Kisi aur phone par locked hai!
        }
      }
      // Pehli baar hai toh is phone ko permanent lock karein
      await fetch(`${BASE_URL}/settings/admin_lock`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: { deviceToken: { stringValue: localDeviceToken } }
        })
      });
      return true;
    } catch (e) {
      return false;
    }
  }
};
