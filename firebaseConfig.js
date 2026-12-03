import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
 apiKey: "AIzaSyAAhY6OHDT9Nt3BjtLF-UIlL20L0RFBzYI",
  authDomain: "jama-karo.firebaseapp.com",
  projectId: "jama-karo",
  storageBucket: "jama-karo.firebasestorage.app",
  messagingSenderId: "1078150060471",
  appId: "1:1078150060471:web:07ec44c8e3457ce9b73032",
  measurementId: "G-SE7H0E09WW"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app);
