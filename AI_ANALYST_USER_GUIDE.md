# 📊 Using AI Data Analyst with Uploaded Documents

## Quick Start Guide

### Step 1: Upload Your Data
1. Open the **Session Panel** (left sidebar)
2. Click **"Upload Document"** button
3. Select an Excel (.xlsx, .xls) or CSV file with your data
4. File uploads to cloud storage (Firebase)

### Step 2: Select Data Sheet
1. In the **AI Chat Panel** (right sidebar), look for **"📊 Excel Files & Sheets"** section
2. Click on your uploaded file name to expand it
3. Available sheets will appear
4. Click on the sheet you want to analyze
5. SheetSelector will load:
   - ✓ Column names
   - ✓ Row data

### Step 3: View Data Preview
1. **DataPreviewPanel** appears above the chat (blue header)
2. Shows:
   - **Column names** as blue tags (e.g., "Name", "Revenue", "Status")
   - **Row count** example: "15 columns × 250 rows"
   - **Sample data** in table format (first 5 rows)
   - **"Show more"** button if you want to see additional rows

### Step 4: Ask AI Questions
1. Type your question in the **chat input box**
2. AI analyzes the uploaded data (not the tracker table)
3. Example questions:
   - "Summarize this data"
   - "What's the top value in the Revenue column?"
   - "Create a chart showing sales by region"
   - "Identify patterns in customer status"
   - "Calculate the average revenue per customer"

### Step 5: Get Insights
1. AI responds with data-driven analysis
2. Insights based on YOUR actual data
3. Can provide specific numbers and trends
4. Can suggest visualizations

---

## How It Works Behind the Scenes

```
Your File (Excel/CSV)
    ↓
Uploaded to Firebase Cloud Storage
    ↓
SheetSelector extracts:
  • Sheet names
  • Column headers
  • All data rows
    ↓
DataPreviewPanel shows:
  • Table of your data
  • Columns and rows count
  • Sample rows visible
    ↓
AI Context receives:
  • Complete JSON data
  • All column names
  • All data values
    ↓
AI analyzes YOUR actual data
  (not the built-in tracker)
    ↓
AI provides insights
```

---

## Key Features

### ✅ Data Transparency
- See exactly what data AI will analyze
- Preview rendered as interactive table
- Column names clearly labeled

### ✅ Cloud Storage
- Files automatically backed up to Firebase
- Access anywhere, anytime
- Secure cloud storage with permission controls

### ✅ Multi-Sheet Support
- Upload files with multiple sheets
- Select which sheet to analyze
- Each sheet can be analyzed separately

### ✅ Complete Data Access
- AI gets ALL rows and columns
- Not just a summary
- Full JSON format for accurate analysis

### ✅ Real-Time Analysis
- Ask questions about your data
- Get instant AI-powered insights
- No need for manual calculations

---

## File Format Requirements

### ✅ Supported Formats
- **Excel**: .xlsx, .xls, .xlsm
- **CSV**: .csv files

### 📋 Data Structure
- **First row**: Should contain column headers
- **Subsequent rows**: Data values
- **Columns**: Any data type (text, numbers, dates, etc.)

### Example File Structure
```
Name          | Email              | Revenue | Status
Acme Corp     | contact@acme.com   | 50000   | Active
Beta Inc      | info@beta.com      | 75000   | Pending
Gamma Tech    | sales@gamma.com    | 125000  | Active
...
```

---

## Troubleshooting

### ❓ Data not appearing after upload?
- **Check**: File size (very large files may take longer)
- **Verify**: Excel sheet contains data (not blank)
- **Try**: Re-uploading the file

### ❓ Preview shows but no data?
- **Check**: Sheet contains headers in first row
- **Verify**: Data rows below the headers
- **Try**: Selecting a different sheet

### ❓ AI not analyzing the right data?
- **Confirm**: DataPreviewPanel shows correct data
- **Check**: Chat shows "Selected sheet: [name]" notification
- **Verify**: AI response references your data values

### ❓ Upload failed?
- **Check**: File format is .xlsx or .csv
- **Verify**: File size is reasonable (< 50MB recommended)
- **Ensure**: Internet connection is stable
- **Try**: Refreshing page and re-uploading

---

## Tips & Tricks

### 💡 Best Practices
1. **Use clear column headers** - AI understands descriptive names better
2. **Clean data** - Remove extra spaces and inconsistent formats
3. **Include context** - Column names like "Revenue_2024_USD" better than "Amount"
4. **Use consistent types** - Keep numbers as numbers, dates as dates

### 💡 Good Questions to Ask AI
- "What are the top 5 [column name] values?"
- "Show me the distribution of [status column]"
- "Calculate average [numeric column]"
- "Identify trends in [time-based column]"
- "Create a summary of this data"
- "What are the main patterns you see?"

### 💡 Using AI for Visualization
- "Create a bar chart showing [column1] vs [column2]"
- "Make a pie chart of [category column]"
- "Show a line graph of [metric over time]"
- AI will provide chart preview in chat

### 💡 Managing Multiple Sheets
- Upload file with multiple sheets once
- Switch between sheets in SheetSelector
- Ask different questions about each sheet
- No need to re-upload the file

---

## Security & Privacy

### 🔒 Your Data is Secure
- Files stored in Firebase Cloud Storage
- Encrypted in transit and at rest
- Only you can access your files
- Firebase security rules enforce permissions

### 🔒 AI Analysis
- AI only sees data you explicitly select
- AI context cleared between sessions
- No data stored permanently with AI
- Follows OpenAI privacy policies

### 🔒 Deletion
- Click delete button in Session Panel to remove file
- File removed from Firebase Storage
- No traces left in system

---

## Examples

### Example 1: Analyze Sales Data
```
Upload: sales_data.xlsx
Select: "Q4_Sales" sheet
Preview: Shows 5000 rows × 12 columns
Ask AI: "What are our top 10 products by revenue?"
Result: AI analyzes actual sales data and provides ranking
```

### Example 2: Customer Analysis
```
Upload: customers.csv
Select: Only sheet available
Preview: Shows 500 rows × 8 columns (Name, Email, Revenue, Status, etc.)
Ask AI: "How many customers are in 'Active' status?"
Result: AI counts actual data and gives exact number
```

### Example 3: Project Tracking
```
Upload: projects.xlsx
Select: "Tasks" sheet
Preview: Shows 250 rows × 15 columns
Ask AI: "Create a chart showing task status distribution"
Result: AI analyzes task statuses and provides visualization suggestion
```

---

## Getting Help

### 📚 Documentation
- See [DATA_CONVERSION_IMPLEMENTATION.md](./DATA_CONVERSION_IMPLEMENTATION.md) for technical details
- See [README.md](./README.md) for general project info

### 🐛 Report Issues
- Check browser console (F12) for error messages
- Take note of the error text
- Try the troubleshooting section above
- Document steps to reproduce

### ✉️ Questions?
- Refer to in-app help text (💡 at bottom of chat)
- Review this guide again
- Check example workflows above

---

**Last Updated**: [Current Session]  
**AI Model**: GPT-3.5-turbo  
**Data Format**: JSON Array  
**Cloud Storage**: Firebase Storage
