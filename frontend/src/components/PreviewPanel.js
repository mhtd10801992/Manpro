import React, { useState, useRef, useEffect } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

function PreviewPanel({ collapsed, setCollapsed }) {
  const [previewSrc, setPreviewSrc] = useState('');
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [height, setHeight] = useState(null); // null means use default CSS
  const isDragging = useRef(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDragging.current) {
        const panelRect = panelRef.current.getBoundingClientRect();
        const newHeight = e.clientY - panelRect.top;
        
        if (newHeight >= 300 && newHeight <= 900) {
          setHeight(newHeight);
        }
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleMouseDown = () => {
    isDragging.current = true;
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setPreviewSrc(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    const fileInput = document.getElementById('imageInput');
    const file = fileInput.files[0];
    
    if (!file) {
      setUploadStatus('No file selected');
      return;
    }

    setUploadStatus('Uploading to Firebase Storage...');
    setUploadProgress(0);

    try {
      // Check if Firebase Storage is available
      if (!storage) {
        throw new Error('Firebase Storage not initialized. Please configure Firebase.');
      }

      // Create a storage reference in organized structure: manpro/images/{timestamp}_{filename}
      const timestamp = Date.now();
      const storageRef = ref(storage, `manpro/images/${timestamp}_${file.name}`);
      
      // Upload with progress tracking
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          // Track upload progress
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(Math.round(progress));
        },
        (error) => {
          // Handle error
          console.error('Upload error:', error);
          setUploadStatus('Upload failed: ' + error.message);
          setUploadProgress(0);
        },
        async () => {
          // Upload complete - get download URL
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          setUploadStatus(`Uploaded! URL: ${downloadURL}`);
          setUploadProgress(100);
          
          // Optionally update preview with the uploaded URL
          setPreviewSrc(downloadURL);
        }
      );
    } catch (err) {
      console.error('Upload error:', err);
      setUploadStatus('Upload error: ' + err.message);
      setUploadProgress(0);
    }
  };

  return (
    <div 
      ref={panelRef}
      className={`preview-panel right-panel ${collapsed ? 'collapsed' : ''}`}
      style={{ height: height ? `${height}px` : undefined }}
    >
      {!collapsed && (
        <>
          <div className="preview-resize-handle" onMouseDown={handleMouseDown} />
          <div className="preview-header">
            <h3>Image Preview</h3>
            <div className="row">
              <input
                type="file"
                id="imageInput"
                accept="image/*"
                onChange={handleImageChange}
                style={{ fontSize: '11px' }}
              />
              <button className="secondary" onClick={handleUpload}>
                Upload
              </button>
            </div>
          </div>

          {uploadProgress > 0 && (
            <div className="upload-progress">
              <div className="bar" style={{ width: `${uploadProgress}%` }} />
            </div>
          )}

          {uploadStatus && <p style={{ fontSize: '12px' }}>{uploadStatus}</p>}

          <div className="preview-body">
            {previewSrc ? (
              <img src={previewSrc} alt="Preview" />
            ) : (
              <p style={{ color: '#6b7280' }}>No image selected</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default PreviewPanel;
