/**
 * Firebase Storage Service
 * Handles uploading, downloading, and managing documents in Firebase Storage
 */

import { storage } from '../firebase';
import {
  ref,
  uploadBytes,
  getBytes,
  deleteObject,
  listAll,
  getMetadata,
  getDownloadURL
} from 'firebase/storage';

class FirebaseStorageService {
  // Directory structure in Firebase Storage
  // uploads/
  //   ├── documents/
  //   │   ├── defects/
  //   │   └── projects/
  //   └── archived/

  /**
   * Upload a file to Firebase Storage
   * @param {File} file - The file to upload
   * @param {string} fileType - Type of file: 'defect', 'project', or 'other'
   * @param {string} userId - Optional user ID for organizing files
   * @returns {Promise<Object>} Object with file metadata and Firebase path
   */
  async uploadDocument(file, fileType = 'other', userId = 'default') {
    try {
      if (!file) {
        throw new Error('No file provided');
      }

      const timestamp = Date.now();
      const fileExtension = file.name.split('.').pop().toLowerCase();
      const fileName = `${timestamp}-${file.name}`;
      
      // Organize by file type and user
      const directory = fileType === 'defect' ? 'defects' : fileType === 'project' ? 'projects' : 'other';
      const storagePath = `uploads/documents/${directory}/${userId}/${fileName}`;
      
      const storageRef = ref(storage, storagePath);
      
      console.log(`Uploading ${file.name} to Firebase Storage...`, storagePath);
      
      // Upload the file
      const snapshot = await uploadBytes(storageRef, file, {
        contentType: file.type || 'application/octet-stream',
        customMetadata: {
          originalName: file.name,
          uploadedAt: new Date().toISOString(),
          fileType: fileType,
          userId: userId
        }
      });
      
      console.log(`Upload successful: ${file.name}`);
      
      // Get download URL
      const downloadURL = await getDownloadURL(snapshot.ref);
      
      return {
        id: `doc-${timestamp}`,
        name: file.name,
        size: file.size,
        sizeKB: (file.size / 1024).toFixed(2),
        type: fileExtension,
        uploadedAt: new Date().toLocaleString(),
        firebasePath: storagePath,
        downloadURL: downloadURL,
        fileType: fileType,
        userId: userId,
        metadata: snapshot.metadata
      };
    } catch (error) {
      console.error('Error uploading document:', error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Delete a file from Firebase Storage
   * @param {string} firebasePath - Full path to file in Firebase Storage
   * @returns {Promise<void>}
   */
  async deleteDocument(firebasePath) {
    try {
      const storageRef = ref(storage, firebasePath);
      await deleteObject(storageRef);
      console.log(`Deleted: ${firebasePath}`);
    } catch (error) {
      console.error('Error deleting document:', error);
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  /**
   * Download file bytes from Firebase Storage
   * @param {string} firebasePath - Full path to file in Firebase Storage
   * @returns {Promise<Uint8Array>} File bytes
   */
  async downloadDocument(firebasePath) {
    try {
      const storageRef = ref(storage, firebasePath);
      const bytes = await getBytes(storageRef);
      console.log(`Downloaded: ${firebasePath}`);
      return bytes;
    } catch (error) {
      console.error('Error downloading document:', error);
      throw new Error(`Failed to download file: ${error.message}`);
    }
  }

  /**
   * Get download URL for a file
   * @param {string} firebasePath - Full path to file in Firebase Storage
   * @returns {Promise<string>} Download URL
   */
  async getDownloadURL(firebasePath) {
    try {
      const storageRef = ref(storage, firebasePath);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.error('Error getting download URL:', error);
      throw new Error(`Failed to get download URL: ${error.message}`);
    }
  }

  /**
   * List all files in a directory
   * @param {string} directory - Directory path (e.g., 'uploads/documents/defects/default')
   * @returns {Promise<Array>} Array of file metadata
   */
  async listDocuments(directory = 'uploads/documents') {
    try {
      const dirRef = ref(storage, directory);
      const result = await listAll(dirRef);
      
      const files = [];
      for (const fileRef of result.items) {
        try {
          const metadata = await getMetadata(fileRef);
          const downloadURL = await getDownloadURL(fileRef);
          files.push({
            name: metadata.name,
            path: fileRef.fullPath,
            size: metadata.size,
            sizeKB: (metadata.size / 1024).toFixed(2),
            uploadedAt: metadata.timeCreated,
            downloadURL: downloadURL,
            customMetadata: metadata.customMetadata
          });
        } catch (err) {
          console.warn(`Could not load metadata for ${fileRef.name}:`, err);
        }
      }
      
      return files;
    } catch (error) {
      console.error('Error listing documents:', error);
      throw new Error(`Failed to list files: ${error.message}`);
    }
  }

  /**
   * Convert file bytes to File object for further processing
   * @param {Uint8Array} bytes - File bytes from Firebase
   * @param {string} fileName - Original file name
   * @param {string} fileType - MIME type
   * @returns {File} File object
   */
  bytesToFile(bytes, fileName, fileType = 'application/octet-stream') {
    return new File([bytes], fileName, { type: fileType });
  }

  /**
   * Archive a file (move to archived folder)
   * @param {string} sourceFirebasePath - Current path in Firebase
   * @param {string} fileName - Original file name
   * @returns {Promise<string>} New path in archived folder
   */
  async archiveDocument(sourceFirebasePath, fileName) {
    try {
      // Download the file
      const bytes = await this.downloadDocument(sourceFirebasePath);
      
      // Create archived path
      const timestamp = Date.now();
      const archivedPath = `uploads/archived/${timestamp}-${fileName}`;
      
      // Upload to archived location
      const archivedRef = ref(storage, archivedPath);
      await uploadBytes(archivedRef, bytes);
      
      // Delete from original location
      await this.deleteDocument(sourceFirebasePath);
      
      console.log(`Archived: ${sourceFirebasePath} -> ${archivedPath}`);
      return archivedPath;
    } catch (error) {
      console.error('Error archiving document:', error);
      throw new Error(`Failed to archive file: ${error.message}`);
    }
  }

  /**
   * Get file metadata from Firebase
   * @param {string} firebasePath - Path to file in Firebase
   * @returns {Promise<Object>} File metadata
   */
  async getFileMetadata(firebasePath) {
    try {
      const storageRef = ref(storage, firebasePath);
      const metadata = await getMetadata(storageRef);
      return {
        name: metadata.name,
        size: metadata.size,
        sizeKB: (metadata.size / 1024).toFixed(2),
        contentType: metadata.contentType,
        uploadedAt: metadata.timeCreated,
        updatedAt: metadata.updated,
        customMetadata: metadata.customMetadata
      };
    } catch (error) {
      console.error('Error getting file metadata:', error);
      throw new Error(`Failed to get file metadata: ${error.message}`);
    }
  }

  /**
   * Clear all files in a directory (use with caution!)
   * @param {string} directory - Directory path to clear
   * @returns {Promise<number>} Number of files deleted
   */
  async clearDirectory(directory) {
    try {
      const files = await this.listDocuments(directory);
      let deletedCount = 0;
      
      for (const file of files) {
        try {
          await this.deleteDocument(file.path);
          deletedCount++;
        } catch (err) {
          console.warn(`Could not delete ${file.name}:`, err);
        }
      }
      
      console.log(`Cleared ${deletedCount} files from ${directory}`);
      return deletedCount;
    } catch (error) {
      console.error('Error clearing directory:', error);
      throw new Error(`Failed to clear directory: ${error.message}`);
    }
  }
}

export default new FirebaseStorageService();
