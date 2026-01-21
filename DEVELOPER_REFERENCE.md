# 🛠️ Developer Quick Reference - Data Conversion Pipeline

## Component Integration Map

### 1. SheetSelector.js - Data Extraction Layer
```javascript
// State
const [sheetData, setSheetData] = useState({}); // { docId: [rows] }

// Key Handler
const handleSheetSelect = async (docId, sheetName, file, doc) => {
  // 1. Get headers
  const headers = await excelSheetService.getSheetHeaders(file, sheetName);
  
  // 2. Get actual data rows ← NEW
  const data = await excelSheetService.getSheetData(file, sheetName);
  
  // 3. Pass to parent
  onSheetSelect({ 
    docId, sheetName, headers, data,  // ← Complete object
    file, firebasePath 
  });
}

// Props
onSheetSelect(sheetInfo) // Called when sheet selected

// Handles Firebase downloads automatically
```

### 2. ChatPanel.js - State Management Layer
```javascript
// State
const [selectedSheetData, setSelectedSheetData] = useState(null);
const [selectedSheetHeaders, setSelectedSheetHeaders] = useState(null);

// Handler receives data from SheetSelector
const handleSheetSelect = (sheetInfo) => {
  setSelectedSheetData(sheetInfo.data);        // Store rows
  setSelectedSheetHeaders(sheetInfo.headers);  // Store columns
  
  // Update AI context
  aiService.setDataContext(sheetInfo.data, 'document');
}

// Render DataPreviewPanel
{selectedSheetData && selectedSheetHeaders && (
  <DataPreviewPanel 
    selectedSheetData={selectedSheetData}
    headers={selectedSheetHeaders}
  />
)}
```

### 3. DataPreviewPanel.js - Display Layer
```javascript
// Props
function DataPreviewPanel({ selectedSheetData, headers }) {
  // selectedSheetData: Array of objects
  // headers: Array of column names

// Features
- Collapsible header (▼/▶)
- Row count display (15 cols × 250 rows)
- Column headers as blue tags
- Table with first 5 rows
- "Show more" pagination

// State
const [collapsed, setCollapsed] = useState(false);
const [rowsToShow, setRowsToShow] = useState(5);
```

### 4. aiService.js - AI Context Layer
```javascript
// Method 1: Set data context
aiService.setDataContext(data, 'document');
// data: Array of objects
// Stores for later use in system message

// Method 2: Build system message (auto-called in chat)
buildSystemMessage() {
  // Includes:
  // - Data type identification
  // - Summary statistics
  // - FULL JSON of up to 50 records
  // - Indicator of remaining records
}

// Method 3: Send message with context
await aiService.chat(userMessage);
// Automatically includes data context
```

## Data Format Transformations

### Excel File → JavaScript Array
```javascript
// Input: Excel file with headers + rows
name    | revenue | status
Acme    | 50000   | Active
Beta    | 75000   | Pending

// After extraction:
[
  { name: 'Acme', revenue: 50000, status: 'Active' },
  { name: 'Beta', revenue: 75000, status: 'Pending' }
]

// In AI System Message:
[
  { "name": "Acme", "revenue": 50000, "status": "Active" },
  { "name": "Beta", "revenue": 75000, "status": "Pending" }
]
```

## Method Call Sequence

### User Selects Sheet
```
User clicks sheet in SheetSelector
  ↓
SheetSelector.handleSheetSelect() called
  ├─ Call excelSheetService.getSheetHeaders()
  ├─ Call excelSheetService.getSheetData() ← Gets rows
  └─ Call props.onSheetSelect(sheetInfo)
  ↓
ChatPanel.handleSheetSelect(sheetInfo) called
  ├─ setSelectedSheetData(sheetInfo.data)
  ├─ setSelectedSheetHeaders(sheetInfo.headers)
  └─ aiService.setDataContext(sheetInfo.data, 'document')
  ↓
ChatPanel re-renders
  └─ DataPreviewPanel appears with data
```

### User Asks Question
```
User types message + clicks send
  ↓
ChatPanel.handleSendMessage() called
  ├─ Add user message to messages array
  └─ Call aiService.chat(userMessage)
  ↓
aiService.chat() executes
  ├─ Call buildSystemMessage()
  │  └─ Includes full selectedSheetData in JSON
  ├─ Send to OpenAI API with system message
  └─ Return AI response
  ↓
ChatPanel re-renders
  └─ AI response displayed in chat
```

## Key Files & Their Roles

| File | Role | Modifications |
|------|------|---------------|
| SheetSelector.js | Extract headers + **data rows** | ✅ Added sheetData state |
| ChatPanel.js | Store & display selected data | ✅ Added DataPreviewPanel |
| DataPreviewPanel.js | Render data table | ✅ NEW COMPONENT |
| aiService.js | Include full data in context | ✅ Already configured |
| excelSheetService.js | Extract sheet content | ✅ getSheetData ready |
| SessionPanel.js | Upload to cloud | ✅ Already working |

## State Dependencies

```
uploadedDocuments (App)
  ↓
SheetSelector (reads uploadedDocuments)
  ├─ sets sheets {}
  ├─ sets selectedSheet {}
  ├─ sets headers {}
  └─ sets sheetData {} ← NEW
  ↓
ChatPanel (listens to handleSheetSelect)
  ├─ sets selectedSheetData
  ├─ sets selectedSheetHeaders
  └─ calls aiService.setDataContext()
  ↓
DataPreviewPanel (reads selectedSheetData + selectedSheetHeaders)
  └─ renders table
```

## Error Handling Points

### In SheetSelector
```javascript
try {
  // Load file from Firebase if needed
  if (doc?.isCloudStored && !fileObject) {
    fileObject = await firebaseStorageService.downloadDocument(...);
  }
  
  // Extract headers
  const headers = await excelSheetService.getSheetHeaders(...);
  
  // Extract data ← Can fail if sheet empty or corrupted
  const data = await excelSheetService.getSheetData(...);
  
  // Notify parent
  onSheetSelect({ ..., data, headers });
  
} catch (err) {
  setError(prev => ({ ...prev, [docId]: err.message }));
}
```

## Testing Code Snippets

### Test 1: Verify data loading
```javascript
// In handleSheetSelect, add console.log
console.log(`Loaded ${sheetDataArray.length} rows`);
console.log('First row:', sheetDataArray[0]);

// Expected output:
// "Loaded 250 rows"
// "First row: { Name: 'Acme', Revenue: 50000, ... }"
```

### Test 2: Verify AI context
```javascript
// In ChatPanel, add before sending message
console.log('Data context:', {
  dataType: 'document',
  rowCount: selectedSheetData?.length,
  columnCount: selectedSheetHeaders?.length
});

// Expected output:
// { dataType: 'document', rowCount: 250, columnCount: 12 }
```

### Test 3: Verify preview rendering
```javascript
// Check if DataPreviewPanel mounts
// Open DevTools → Components → ChatPanel → DataPreviewPanel
// Should show props:
// - selectedSheetData: Array(250)
// - headers: Array(12)
```

## Common Issues & Solutions

| Issue | Root Cause | Fix |
|-------|-----------|-----|
| DataPreviewPanel not showing | selectedSheetData is null | Verify sheet selected |
| AI analyzing wrong data | Data not passed to aiService | Check handleSheetSelect calls setDataContext |
| No rows in preview | sheetData is empty | Check Excel sheet has data |
| Headers show but no rows | getSheetData not called | Check SheetSelector calls getSheetData |
| Firebase download fails | File not in cloud | Re-upload file |
| Build fails | Import missing | Check all imports in ChatPanel |

## Performance Tips

### Large Files (1000+ rows)
```javascript
// DataPreviewPanel handles pagination
// Only shows 5 rows initially + "Show more" button
// This keeps DOM lightweight

// AI receives all 50 records in system message
// Good balance: users see sample, AI analyzes all
```

### Cloud Storage
```javascript
// Download happens once during sheet selection
// File is cached in fileObject variable
// No repeated downloads for same sheet
```

### React Optimization
```javascript
// DataPreviewPanel uses collapse/expand
// Prevents rendering large tables unnecessarily
// Improves perceived performance
```

## Debugging Checklist

- [ ] SheetSelector loads sheet names (check console.log)
- [ ] SheetSelector calls getSheetData (check console.log)
- [ ] sheetInfo has `data` property (not just headers)
- [ ] ChatPanel receives sheetInfo with data
- [ ] selectedSheetData state is set (not null)
- [ ] DataPreviewPanel renders (visible above chat)
- [ ] DataPreviewPanel shows table with rows
- [ ] aiService.setDataContext called with data
- [ ] AI system message includes JSON data (check Network tab)
- [ ] AI response references actual data values

## Key Exports

```javascript
// SheetSelector.js
export default SheetSelector;
// Props: { uploadedDocuments, onSheetSelect }
// Event: onSheetSelect({ docId, sheetName, headers, data, ... })

// DataPreviewPanel.js
export default DataPreviewPanel;
// Props: { selectedSheetData, headers }
// No events

// aiService.js
export default new AIService();
// Methods: setDataContext(), chat(), buildSystemMessage()

// excelSheetService.js
export default new ExcelSheetService();
// Methods: getSheetNames(), getSheetHeaders(), getSheetData()
```

## Environment Variables Needed

```bash
# .env file (already set up)
REACT_APP_OPENAI_API_KEY=sk-...  # OpenAI API key
```

## Build & Deploy

```bash
# Development
npm start  # Runs dev server with hot reload

# Production
npm run build  # Creates optimized build
# Output: build/ folder ready for deployment

# Firebase
firebase deploy --only storage  # Deploy storage rules
```

---

**Last Updated**: [Current Session]  
**Status**: ✅ Implementation Complete  
**Ready for**: Developer testing and deployment
