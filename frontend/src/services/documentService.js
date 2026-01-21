/**
 * Document Service - Handles querying and retrieving uploaded documents
 */

import { db } from '../firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';

class DocumentService {
  /**
   * Get all documents for a specific user from Firestore
   * @param {String} userId - User ID (default: 'default-user')
   * @returns {Promise<Array>} Array of documents
   */
  async getUserDocuments(userId = 'default-user') {
    try {
      const documentsRef = collection(db, 'userDocuments');
      const q = query(
        documentsRef,
        where('userId', '==', userId),
        orderBy('uploadedAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const documents = [];
      
      querySnapshot.forEach((doc) => {
        documents.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      console.log(`Loaded ${documents.length} documents for user ${userId}`);
      return documents;
    } catch (error) {
      console.error('Error loading documents from Firestore:', error);
      // Return empty array if collection doesn't exist yet
      return [];
    }
  }

  /**
   * Get documents by type
   * @param {String} fileType - Type of document ('defect' or 'project')
   * @param {String} userId - User ID
   * @returns {Promise<Array>} Array of documents matching type
   */
  async getDocumentsByType(fileType, userId = 'default-user') {
    try {
      const documentsRef = collection(db, 'userDocuments');
      const q = query(
        documentsRef,
        where('userId', '==', userId),
        where('fileType', '==', fileType),
        orderBy('uploadedAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const documents = [];
      
      querySnapshot.forEach((doc) => {
        documents.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      return documents;
    } catch (error) {
      console.error(`Error loading ${fileType} documents:`, error);
      return [];
    }
  }

  /**
   * Get Excel documents only (for SheetSelector)
   * @param {String} userId - User ID
   * @returns {Promise<Array>} Array of Excel documents
   */
  async getExcelDocuments(userId = 'default-user') {
    try {
      const documentsRef = collection(db, 'userDocuments');
      const q = query(
        documentsRef,
        where('userId', '==', userId),
        where('isExcel', '==', true),
        orderBy('uploadedAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const documents = [];
      
      querySnapshot.forEach((doc) => {
        documents.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      return documents;
    } catch (error) {
      console.error('Error loading Excel documents:', error);
      return [];
    }
  }

  /**
   * Save a document reference to Firestore
   * @param {Object} documentData - Document information
   * @returns {Promise<String>} Document ID in Firestore
   */
  async saveDocumentReference(documentData) {
    try {
      const { addDoc } = require('firebase/firestore');
      
      const docData = {
        ...documentData,
        uploadedAt: new Date().toISOString(),
        isExcel: ['xlsx', 'xls', 'xlsm'].includes(documentData.type?.toLowerCase())
      };
      
      const documentsRef = collection(db, 'userDocuments');
      const docRef = await addDoc(documentsRef, docData);
      
      console.log('Document reference saved to Firestore:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('Error saving document reference:', error);
      throw error;
    }
  }

  /**
   * Delete document reference from Firestore
   * @param {String} docId - Firestore document ID
   */
  async deleteDocumentReference(docId) {
    try {
      const { deleteDoc, doc } = require('firebase/firestore');
      await deleteDoc(doc(db, 'userDocuments', docId));
      console.log('Document reference deleted from Firestore:', docId);
    } catch (error) {
      console.error('Error deleting document reference:', error);
      throw error;
    }
  }
}

const documentService = new DocumentService();
export default documentService;
