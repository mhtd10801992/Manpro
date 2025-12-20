// Session service - handles cloud and local storage for sessions
import { collection, doc, setDoc, getDoc, getDocs } from 'firebase/firestore';

const hasFirestore = () => typeof window !== 'undefined' && window.db;
const _memorySessions = typeof localStorage !== 'undefined' 
  ? JSON.parse(localStorage.getItem('cloudSessions') || '{}')
  : {};

export const sessionService = {
  async saveSession(sessionName, data) {
    if (hasFirestore()) {
      try {
        const db = window.db;
        // Store in organized structure: manpro/sessions/data/{sessionName}
        const sessionRef = doc(db, 'manpro', 'sessions', 'data', sessionName);
        await setDoc(sessionRef, {
          data,
          timestamp: Date.now(),
          type: 'session'
        });
        return;
      } catch (error) {
        console.error('Firebase save error, falling back to localStorage:', error);
      }
    }
    // Fallback to localStorage
    _memorySessions[sessionName] = { data, timestamp: Date.now() };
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
          const sessionDoc = docSnap.data();
          // Return data field if it exists, otherwise return rows for backward compatibility
          return sessionDoc.data || sessionDoc.rows;
        }
      } catch (error) {
        console.error('Firebase load error, falling back to localStorage:', error);
      }
    }
    // Fallback to localStorage
    const session = _memorySessions[sessionName];
    return session?.data || session?.rows || null;
  },

  async getAllSessions() {
    if (hasFirestore()) {
      try {
        const db = window.db;
        // Get all sessions from organized structure
        const sessionsRef = collection(db, 'manpro', 'sessions', 'data');
        const snapshot = await getDocs(sessionsRef);
        return snapshot.docs.map(doc => doc.id);
      } catch (error) {
        console.error('Firebase getAllSessions error, falling back to localStorage:', error);
      }
    }
    return Object.keys(_memorySessions);
  },

  // Users storage functions
  async saveUsers(users) {
    if (hasFirestore()) {
      try {
        const db = window.db;
        // Store in organized structure: manpro/users/data/userList
        const usersRef = doc(db, 'manpro', 'users', 'data', 'userList');
        await setDoc(usersRef, {
          users,
          timestamp: Date.now(),
          type: 'users'
        });
        return;
      } catch (error) {
        console.error('Firebase save users error, falling back to localStorage:', error);
      }
    }
    // Fallback to localStorage
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('users', JSON.stringify(users));
    }
    return Promise.resolve();
  },

  async loadUsers() {
    if (hasFirestore()) {
      try {
        const db = window.db;
        // Load from organized structure: manpro/users/data/userList
        const usersRef = doc(db, 'manpro', 'users', 'data', 'userList');
        const docSnap = await getDoc(usersRef);
        if (docSnap.exists()) {
          return docSnap.data().users;
        }
      } catch (error) {
        console.error('Firebase load users error, falling back to localStorage:', error);
      }
    }
    // Fallback to localStorage
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('users');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  }
};

export default sessionService;
