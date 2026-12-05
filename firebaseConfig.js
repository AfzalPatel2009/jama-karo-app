const PROJECT_ID = "jama-karo";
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

  // Phone-based filtered read: customer can request only records tagged with their number.
  // This is an app-side filter, not authentication; secure rules/backend auth are still required.
  async getDocsByPhone(collectionName, phone) {
    try {
      const res = await fetch(`${BASE_URL}:runQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: collectionName }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'customerPhone' },
                op: 'EQUAL',
                value: { stringValue: String(phone).replace(/[^0-9]/g, '') }
              }
            }
          }
        })
      });
      if (!res.ok) return [];
      const rows = await res.json();
      return rows.filter(row => row.document).map(row => {
        const doc = row.document;
        const item = { id: doc.name.split('/').pop() };
        for (const [key, val] of Object.entries(doc.fields || {})) {
          item[key] = val.stringValue !== undefined
            ? val.stringValue
            : Number(val.doubleValue ?? val.integerValue ?? 0);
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

  async verifyAdminDevice(localDeviceToken) {
    try {
      const res = await fetch(`${BASE_URL}/settings/admin_lock`);
      if (res.ok) {
        const data = await res.json();
        const lockedToken = data.fields?.deviceToken?.stringValue;
        if (lockedToken && lockedToken !== localDeviceToken) {
          return false;
        }
      }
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
