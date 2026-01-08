// Session service - handles cloud and local storage for sessions
import { collection, doc, setDoc, getDoc, getDocs } from 'firebase/firestore';

const hasFirestore = () => {
  const hasDb = typeof window !== 'undefined' && window.db;
  if (!hasDb) {
    console.warn('⚠️ Firebase Firestore not available (window.db is undefined)');
  }
  return hasDb;
};

const _memorySessions = typeof localStorage !== 'undefined' 
  ? JSON.parse(localStorage.getItem('cloudSessions') || '{}')
  : {};

export const sessionService = {
  async saveSession(sessionName, data) {
    console.log(`🔄 Saving session: ${sessionName}`);
    if (hasFirestore()) {
      try {
        const db = window.db;
        console.log('✅ Firebase Firestore is available');
        // Store in sessions collection with sessionName as doc id
        const sessionRef = doc(db, 'sessions', sessionName);
        console.log(`📝 Session reference path: sessions/${sessionName}`);
        console.log(`📦 Data to save:`, data);
        await setDoc(sessionRef, {
          ...data,
          timestamp: Date.now(),
          type: 'session'
        }, { merge: false });
        console.log(`✅ Session successfully saved to Firestore: sessions/${sessionName}`);
        return;
      } catch (error) {
        console.error('Firebase save error, falling back to localStorage:', error);
      }
    }
    // Fallback to localStorage
    _memorySessions[sessionName] = { ...data, timestamp: Date.now() };
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('cloudSessions', JSON.stringify(_memorySessions));
    }
    return Promise.resolve();
  },

  async loadSession(sessionName) {
    console.log(`🔄 Loading session: ${sessionName}`);
    if (hasFirestore()) {
      try {
        const db = window.db;
        console.log('✅ Firebase Firestore is available');
        // Load from sessions collection
        const sessionRef = doc(db, 'sessions', sessionName);
        console.log(`📝 Session reference path: sessions/${sessionName}`);
        const docSnap = await getDoc(sessionRef);
        if (docSnap.exists()) {
          const sessionDoc = docSnap.data();
          console.log(`✅ Session loaded from Firestore:`, sessionDoc);
          // Return the session data (which includes projects, timestamp, etc.)
          // Remove the metadata fields (timestamp, type) that shouldn't be in the returned data
          const { timestamp, type, ...sessionData } = sessionDoc;
          console.log('📦 Returning session data:', sessionData);
          return sessionData;
        } else {
          console.warn(`⚠️ Session not found in Firestore: ${sessionName}`);
        }
      } catch (error) {
        console.error('Firebase load error, falling back to localStorage:', error);
      }
    }
    // Fallback to localStorage
    const session = _memorySessions[sessionName];
    if (!session) return null;
    // Remove metadata fields from localStorage too
    const { timestamp, type, ...sessionData } = session;
    return sessionData;
  },

  async getAllSessions() {
    console.log('🔄 Fetching all sessions...');
    if (hasFirestore()) {
      try {
        const db = window.db;
        console.log('✅ Firebase Firestore is available');
        // Get all sessions from sessions collection
        const sessionsRef = collection(db, 'sessions');
        const snapshot = await getDocs(sessionsRef);
        const sessionIds = snapshot.docs.map(d => d.id);
        console.log(`✅ Found ${snapshot.docs.length} sessions in Firestore:`, sessionIds);
        snapshot.docs.forEach(doc => {
          console.log(`  📄 ${doc.id}:`, doc.data());
        });
        return sessionIds;
      } catch (error) {
        console.error('Firebase getAllSessions error:', error);
        // Fall through to localStorage if Firebase fails
      }
    }
    console.log('Using localStorage sessions:', Object.keys(_memorySessions));
    return Object.keys(_memorySessions);
  },

  // Users storage functions
  async saveUsers(users) {
    if (hasFirestore()) {
      try {
        const db = window.db;
        // Store in users collection
        const usersRef = doc(db, 'users', 'list');
        await setDoc(usersRef, {
          users,
          timestamp: Date.now(),
          type: 'users'
        }, { merge: false });
        console.log('Users saved to users/list');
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
        // Load from users collection
        const usersRef = doc(db, 'users', 'list');
        const docSnap = await getDoc(usersRef);
        if (docSnap.exists()) {
          console.log('Users loaded from users/list');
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
  },

  // Import workflow from AI-Workflow-Tool
  async importFromWorkflow() {
    if (!hasFirestore()) {
      throw new Error('Firebase is required for workflow import');
    }

    try {
      const { getStorage, ref, listAll, getDownloadURL } = await import('firebase/storage');
      const storage = getStorage();
      
      // List all exported workflows
      const listRef = ref(storage, 'integrations/workflow-to-manpro/');
      const result = await listAll(listRef);
      
      if (result.items.length === 0) {
        throw new Error('No workflows found. Please export a workflow from AI-Workflow-Tool first.');
      }

      // Get the most recent export
      const latestFile = result.items.sort((a, b) => 
        b.name.localeCompare(a.name)
      )[0];

      // Fetch the workflow data
      const downloadURL = await getDownloadURL(latestFile);
      const response = await fetch(downloadURL);
      const workflowData = await response.json();

      // Transform workflow to ManPro projects structure
      return this.transformWorkflowToProjects(workflowData);
    } catch (error) {
      console.error('Import workflow error:', error);
      throw error;
    }
  },

  // Transform workflow nodes to ManPro project structure
  transformWorkflowToProjects(workflowData) {
    const { className, nodes, connections } = workflowData;

    // Collect all unique metadata fields to create custom columns
    const customColumns = new Set();
    nodes.forEach(node => {
      if (node.metadata) {
        Object.keys(node.metadata).forEach(key => customColumns.add(key));
      }
    });

    // Build hierarchy map based on connections
    const childrenMap = new Map();
    const parentMap = new Map();
    connections.forEach(conn => {
      if (!childrenMap.has(conn.from)) {
        childrenMap.set(conn.from, []);
      }
      childrenMap.get(conn.from).push(conn.to);
      parentMap.set(conn.to, conn.from);
    });

    // Find root nodes (nodes with no incoming connections)
    const incomingConnections = new Set(connections.map(c => c.to));
    const rootNodes = nodes.filter(node => !incomingConnections.has(node.id));

    // If no root found, use first node
    if (rootNodes.length === 0 && nodes.length > 0) {
      rootNodes.push(nodes[0]);
    }

    const projects = [];
    let idCounter = 0;

    rootNodes.forEach(rootNode => {
      // Create main project from root node
      const project = {
        id: Date.now() + (idCounter++),
        name: rootNode.label || className,
        assigned: 'Workflow Import',
        start: new Date().toISOString().split('T')[0],
        end: '',
        status: 'Planning',
        percent: 0,
        subActivities: [],
        customData: this.extractMetadata(rootNode.metadata)
      };

      // Flatten all connected nodes as direct sub-activities
      const processedNodes = new Set([rootNode.id]);
      const nodesToProcess = [...(childrenMap.get(rootNode.id) || [])];

      while (nodesToProcess.length > 0) {
        const nodeId = nodesToProcess.shift();
        if (processedNodes.has(nodeId)) continue;
        
        const node = nodes.find(n => n.id === nodeId);
        if (!node) continue;
        
        processedNodes.add(nodeId);

        // Get parent node label for context
        const parentId = parentMap.get(nodeId);
        const parentNode = nodes.find(n => n.id === parentId);
        const connectionLabel = parentNode ? ` (from ${parentNode.label})` : '';

        // Create sub-activity
        const subActivity = {
          id: Date.now() + (idCounter++),
          name: node.label + connectionLabel,
          assigned: 'Workflow',
          start: '',
          end: '',
          status: 'Active',
          percent: 0,
          customData: this.extractMetadata(node.metadata)
        };

        // Add subsets as nested items if they exist
        if (node.subsets && Array.isArray(node.subsets) && node.subsets.length > 0) {
          subActivity.subActivities = node.subsets.map((subset, idx) => ({
            id: Date.now() + (idCounter++) + idx * 0.01,
            name: subset,
            assigned: 'Info',
            start: '',
            end: '',
            status: 'Active',
            percent: 0,
            customData: {}
          }));
        }

        project.subActivities.push(subActivity);

        // Add children to process queue
        const children = childrenMap.get(nodeId) || [];
        nodesToProcess.push(...children);
      }

      // Remove empty subActivities if none exist
      if (project.subActivities.length === 0) {
        delete project.subActivities;
      }

      projects.push(project);
    });

    return { projects, customColumns: Array.from(customColumns) };
  },

  // Extract metadata values into customData format
  extractMetadata(metadata) {
    if (!metadata) return {};
    const customData = {};
    Object.entries(metadata).forEach(([key, data]) => {
      customData[key] = data.value || '';
    });
    return customData;
  }
};

export default sessionService;

