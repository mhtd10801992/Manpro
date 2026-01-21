import React, { useState, useRef, useEffect } from 'react';

function PreviewPanel({ collapsed, setCollapsed, documentToPreview, docConversions, updateDocConversion, persistConvertedPdf }) {
  const [previewType, setPreviewType] = useState('document'); // 'document', 'ppt', or 'image'
  const [previewSrc, setPreviewSrc] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [height, setHeight] = useState(null); // null means use default CSS
  const [width, setWidth] = useState(340); // default width in pixels
  const [pptObjectUrl, setPptObjectUrl] = useState(null);
  const [pptObjectUrlReady, setPptObjectUrlReady] = useState(false);
  const [sharePointUrl, setSharePointUrl] = useState('');
  const [baseSharePointUrl, setBaseSharePointUrl] = useState('');
  const [currentSlide, setCurrentSlide] = useState(1);
  const [totalSlides, setTotalSlides] = useState(1);
  const isDraggingVertical = useRef(false);
  const isDraggingHorizontal = useRef(false);
  const panelRef = useRef(null);
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  // Update preview when documentToPreview changes
  useEffect(() => {
    if (documentToPreview) {
      // Use storageUrl if available, otherwise fallback to data URL
      const previewData = documentToPreview.storageUrl || documentToPreview.data;
      setPreviewSrc(previewData);
      setDocumentName(documentToPreview.name);
      
      if (documentToPreview.type.includes('pdf')) {
        setPreviewType('pdf');
      } else if (documentToPreview.type.includes('powerpoint') || documentToPreview.type.includes('presentation')) {
        // If it's a SharePoint URL, load it directly
        if (documentToPreview.isSharePointUrl) {
          setPreviewType('ppt');
          setConvertError('');
        } else {
          setPreviewType('ppt');
          setConvertError('');
        }
      } else {
        setPreviewType('document');
      }
    }
  }, [documentToPreview]);

  const handleLoadSharePointPreview = () => {
    if (!sharePointUrl.trim()) {
      alert('Paste a SharePoint URL or embed code');
      return;
    }

    try {
      let docUrl = sharePointUrl.trim();
      
      // Extract URL from iframe embed code if needed
      if (docUrl.includes('<iframe')) {
        const srcMatch = docUrl.match(/src="([^"]+)"/);
        if (srcMatch) {
          docUrl = srcMatch[1];
        }
      }

      // Decode HTML entities
      docUrl = docUrl.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

      // Remove existing slide parameter if any
      docUrl = docUrl.replace(/&slide=\d+/g, '');

      // Extract the document ID from SharePoint URL for thumbnail API
      const docIdMatch = docUrl.match(/sourcedoc=\{([^}]+)\}/);
      if (docIdMatch) {
        setBaseSharePointUrl(docUrl);
        setCurrentSlide(1);
        setTotalSlides(20); // Default estimate, can be adjusted
        updateSlidePreview(docUrl, 1);
      } else {
        setPreviewSrc(docUrl);
        setPreviewType('ppt');
        setDocumentName('SharePoint Document');
        setConvertError('');
      }
    } catch (error) {
      setConvertError('Could not parse URL. Paste the direct SharePoint link or iframe code.');
      console.error('Preview error:', error);
    }
  };

  const updateSlidePreview = (baseUrl, slideNum) => {
    const slideUrl = `${baseUrl}&slide=${slideNum}`;
    setPreviewSrc(slideUrl);
    setPreviewType('thumbnail');
    setDocumentName(`SharePoint PPT - Slide ${slideNum}`);
    setConvertError('');
  };

  const handlePreviousSlide = () => {
    if (currentSlide > 1) {
      const newSlide = currentSlide - 1;
      setCurrentSlide(newSlide);
      updateSlidePreview(baseSharePointUrl, newSlide);
    }
  };

  const handleNextSlide = () => {
    if (currentSlide < totalSlides) {
      const newSlide = currentSlide + 1;
      setCurrentSlide(newSlide);
      updateSlidePreview(baseSharePointUrl, newSlide);
    }
  };

  // Create an object URL for uploaded PPT data URLs so we can show a view-only preview
  useEffect(() => {
    let nextUrl = null;
    setPptObjectUrlReady(false);
    if (previewType === 'ppt' && previewSrc && previewSrc.startsWith('data:')) {
      try {
        // Convert the data URL to a Blob manually to avoid fetch/data URL quirks
        const base64Data = previewSrc.split(',')[1];
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
        nextUrl = URL.createObjectURL(blob);
        setPptObjectUrl(nextUrl);
        setPptObjectUrlReady(true);
      } catch (err) {
        console.error('PPT preview error:', err);
        setPptObjectUrl(null);
        setPptObjectUrlReady(false);
      }
    } else {
      setPptObjectUrl(null);
      setPptObjectUrlReady(false);
    }

    return () => {
      if (nextUrl) {
        URL.revokeObjectURL(nextUrl);
      }
    };
  }, [previewType, previewSrc]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDraggingVertical.current && panelRef.current) {
        const panelRect = panelRef.current.getBoundingClientRect();
        const newHeight = e.clientY - panelRect.top;
        
        if (newHeight >= 300 && newHeight <= 900) {
          setHeight(newHeight);
        }
      }
      
      if (isDraggingHorizontal.current && panelRef.current) {
        const newWidth = window.innerWidth - e.clientX - 12;
        
        if (newWidth >= 280 && newWidth <= 1400) {
          setWidth(newWidth);
        }
      }
    };

    const handleMouseUp = () => {
      isDraggingVertical.current = false;
      isDraggingHorizontal.current = false;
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

  const handleVerticalMouseDown = () => {
    isDraggingVertical.current = true;
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';
  };

  const handleHorizontalMouseDown = () => {
    isDraggingHorizontal.current = true;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  };

  if (isExpanded && !collapsed) {
    return (
      <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'linear-gradient(135deg, #fce7f3 0%, #dbeafe 25%, #dcfce7 50%, #fef3c7 75%, #f3e8ff 100%)',zIndex:1000,display:'flex',flexDirection:'column'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'16px 24px',background:'rgba(255,255,255,0.95)',borderBottom:'1px solid #e5e7eb',flexShrink:0}}>
          <h2 style={{margin:0,fontSize:'18px',fontWeight:600,color:'#1f2937'}}>{documentName || 'Preview'}</h2>
          <button onClick={()=>setIsExpanded(false)} style={{background:'#f3f4f6',border:'1px solid #d1d5db',borderRadius:'6px',padding:'8px 12px',cursor:'pointer',fontSize:'14px',color:'#374151'}}>✕ Close</button>
        </div>
        <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',padding:'24px'}}>
          <div style={{width:'90%',height:'100%',maxWidth:'1400px',background:'#fff',borderRadius:'12px',boxShadow:'0 20px 60px rgba(0,0,0,0.15)',padding:'20px',overflow:'auto'}}>
            {previewType==='pdf'&&previewSrc?<iframe src={previewSrc} title="PDF" style={{width:'100%',height:'100%',border:'none',borderRadius:'8px'}} />:previewType==='ppt'&&previewSrc?<iframe src={previewSrc} title="PPT" style={{width:'100%',height:'100%',border:'none',borderRadius:'8px'}} allowFullScreen />:<p style={{color:'#6b7280',textAlign:'center'}}>Click a document to preview</p>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={panelRef}
      className={`preview-panel right-panel ${collapsed ? 'collapsed' : ''}`}
      style={{ 
        height: height ? `${height}px` : undefined,
        width: `${width}px`
      }}
    >
      <div className="preview-resize-handle-horizontal" onMouseDown={handleHorizontalMouseDown} />
      {!collapsed && (
        <>
          <div className="preview-resize-handle" onMouseDown={handleVerticalMouseDown} />
          <div style={{position:'absolute',top:'8px',right:'8px',zIndex:100}}>
            <button onClick={()=>setIsExpanded(true)} title="Expand to fullscreen" style={{background:'#ecfdf5',border:'1px solid #10b981',borderRadius:'6px',padding:'6px 10px',cursor:'pointer',fontSize:'13px',color:'#10b981',fontWeight:500,transition:'all 0.2s'}} onMouseEnter={(e)=>{e.target.style.background='#d1fae5'}} onMouseLeave={(e)=>{e.target.style.background='#ecfdf5'}}>⛶ Expand</button>
          </div>
          <div className="preview-body">
            {documentName && (
              <p style={{ fontSize: '12px', color: '#6b7280', margin: '0 0 8px 0', textAlign: 'center' }}>
                {documentName}
              </p>
            )}
            {converting ? (
              <div style={{ color: '#6b7280', textAlign: 'center' }}>Converting PowerPoint to PDF...</div>
            ) : convertError ? (
              <div style={{ color: '#f97316', textAlign: 'center', fontSize: '12px', padding: '12px' }}>
                <p style={{ margin: '0 0 8px 0' }}>⚠️ {convertError}</p>
                <p style={{ margin: 0, fontSize: '11px', color: '#6b7280' }}>Paste a SharePoint/OneDrive PowerPoint URL above to preview.</p>
              </div>
            ) : previewType === 'pdf' && previewSrc ? (
              <iframe
                src={previewSrc}
                title="PDF Preview"
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  borderRadius: '8px'
                }}
              />
            ) : previewType === 'ppt' && previewSrc ? (
              <iframe
                src={previewSrc}
                title="PowerPoint Preview"
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  borderRadius: '8px'
                }}
                allowFullScreen
              />
            ) : previewType === 'thumbnail' && previewSrc ? (
              <iframe
                src={previewSrc}
                title="PowerPoint Thumbnail"
                style={{
                  width: '100%',
                  height: '100%',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px'
                }}
                scrolling="no"
              />
            ) : (
              <p style={{ color: '#6b7280', textAlign: 'center', padding: '20px' }}>
                Click a document to preview, or paste a SharePoint/OneDrive PowerPoint URL above
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default PreviewPanel;
