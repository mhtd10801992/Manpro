// Firebase configuration for ManPro app
// This connects to your existing Firebase project: try1-7d848

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCMqj-eHi1t3Hok4iE3L5rFuboTg5U8m-I",
  authDomain: "try1-7d848.firebaseapp.com",
  databaseURL: "https://try1-7d848-default-rtdb.firebaseio.com",
  projectId: "try1-7d848",
  storageBucket: "try1-7d848.firebasestorage.app",
  messagingSenderId: "632927777196",
  appId: "1:632927777196:web:db808d7e57cb81a95b8a09",
  measurementId: "G-3WT7XMBXWJ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Storage (for image uploads)
export const storage = getStorage(app);

// Make db available globally for backward compatibility with sessionService
if (typeof window !== 'undefined') {
  window.db = db;
}

export default app;
