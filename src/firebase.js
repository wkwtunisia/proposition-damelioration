import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBELZviyamaT9KCbUW0ZMd6nOssA4h1UG8",
  authDomain: "wkw-project.firebaseapp.com",
  projectId: "wkw-project",
  storageBucket: "wkw-project.firebasestorage.app",
  messagingSenderId: "843926472810",
  appId: "1:843926472810:web:b9b48636ea21fbee096213",
  measurementId: "G-PEBCNBVJ6L",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
