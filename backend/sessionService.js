// Session service - handles cloud and local storage for sessions
import { collection, doc, setDoc, getDoc, getDocs } from 'firebase/firestore';

const hasFirestore = () => typeof window !== 'undefined' && window.db;
const _memorySessions = typeof localStorage !== 'undefined' 
  ? JSON.parse(localStorage.getItem('cloudSessions') || '{}')
  : {};

export const sessionService = {
  async saveSession(sessionName, rows) {
    if (hasFirestore()) {
      try {
        const db = window.db;
        // Store in organized structure: manpro/sessions/{sessionName}
        const sessionRef = doc(db, 'manpro', 'sessions', 'data', sessionName);
        await setDoc(sessionRef, {
          rows,
          timestamp: Date.now(),
          type: 'session'
        });
        return;
      } catch (error) {
        console.error('Firebase save error, falling back to localStorage:', error);
      }
    }
    // Fallback to localStorage
    _memorySessions[sessionName] = { rows, timestamp: Date.now() };
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('cloudSessions', JSON.stringify(_memorySessions));
    }
    return Promise.resolve();
  },

  async loadSession(sessionName) {
    if (hasFirestore()) {
      try {
        const db = window.db;
        // Load from organized structure: manpro/sessions/data/{sessionName}
        const sessionRef = doc(db, 'manpro', 'sessions', 'data', sessionName);
        const docSnap = await getDoc(sessionRef);
        if (docSnap.exists()) {
          return docSnap.data().rows;
        }
      } catch (error) {
        console.error('Firebase load error, falling back to localStorage:', error);
      }
    }
    // Fallback to localStorage
    return _memorySessions[sessionName]?.rows || null;
  },

  async getAllSessions() {
    if (hasFirestore()) {
      try {
        // Get all sessions from organized structure
        const sessionsRef = collection(db, 'manpro', 'sessions', 'data
        const sessionsRef = collection(db, 'manpro_sessions');
        const snapshot = await getDocs(sessionsRef);
        return snapshot.docs.map(doc => doc.id);
      } catch (error) {
        console.error('Firebase getAllSessions error, falling back to localStorage:', error);
      }
    }
    return Object.keys(_memorySessions);
  }
};

export default sessionService;
