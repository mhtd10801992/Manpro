# CSV/Excel File Import Guide

## 🎯 Overview

ManPro now supports importing project data directly from CSV and Excel files. This feature allows you to:

- 📥 Load projects from external sources
- 🔄 Quickly migrate data from other tools
- 📊 Batch import multiple projects
- ⚡ Create new sessions from file data

---

## 🚀 Quick Start

### Step 1: Prepare Your File
Create a CSV or Excel file with the following columns:

```
Name, Assigned, Start, End, Status, Percent
```

### Step 2: Import
1. Click **"📊 Import from CSV/Excel"** button in the left sidebar
2. Select your CSV or Excel file
3. Your projects appear as a new session!

### Step 3: Use Your Data
- Edit projects as needed
- Add sub-activities
- Save the session
- Export if needed

---

## 📋 File Format Guide

### Required Fields

| Column | Description | Example |
|--------|-------------|---------|
| **Name** | Project name (required) | "Website Redesign" |
| **Assigned** | Team member or department | "John Smith" |
| **Start** | Start date (YYYY-MM-DD) | "2024-01-15" |
| **End** | End date (YYYY-MM-DD) | "2024-03-31" |
| **Status** | Project status | "Active", "In Progress", "Completed", "On Hold" |
| **Percent** | Progress percentage (0-100) | "45" |

### Column Name Variations

The import is **case-insensitive** and handles variations:

| Actual Column | Accepted Variations |
|---------------|-------------------|
| Name | NAME, name, Project, PROJECT, Title, TITLE |
| Assigned | ASSIGNED, assigned_to, AssignedTo, Team, TEAM |
| Start | START, start_date, StartDate, BEGIN, begin_date |
| End | END, end_date, EndDate, FINISH, finish_date |
| Status | STATUS, state, STATE, Progress, PROGRESS |
| Percent | PERCENT, percent_complete, Progress, PROGRESS, completion |

### Minimal File (Name only)
```csv
Name
Project A
Project B
Project C
```

### Standard File
```csv
Name,Assigned,Start,End,Status,Percent
Website Redesign,John Smith,2024-01-15,2024-03-31,In Progress,45
Mobile App,Sarah Johnson,2024-01-20,2024-05-15,Active,30
Database,Mike Davis,2024-02-01,2024-02-28,Completed,100
```

### Complete File (with all fields)
```csv
Name,Assigned,Start,End,Status,Percent
Website Redesign,John Smith,2024-01-15,2024-03-31,In Progress,45
Mobile App Development,Sarah Johnson,2024-01-20,2024-05-15,Active,30
Database Migration,Mike Davis,2024-02-01,2024-02-28,Completed,100
API Integration,Emma Wilson,2024-01-25,2024-03-15,Active,60
Cloud Migration,Tom Brown,2024-02-05,2024-04-20,In Progress,35
```

---

## 📁 Supported File Formats

### CSV Files
- **Extension:** `.csv`
- **Format:** Comma-separated values
- **Encoding:** UTF-8 (recommended)
- **Max Size:** 10MB (recommended)

### Excel Files
- **Extensions:** `.xlsx`, `.xls`, `.xlsm`
- **Format:** Microsoft Excel workbooks
- **Sheet:** Data must be in the first sheet
- **Max Size:** 10MB (recommended)

---

## 🎓 Examples

### Example 1: Simple Project List
**File:** `projects.csv`
```csv
Name
Project Alpha
Project Beta
Project Gamma
```

**Result:**
- 3 projects created
- All other fields use defaults
- Status: "Active"
- Percent: 0%

### Example 2: Project Timeline
**File:** `timeline.xlsx`
```csv
Name,Start,End,Status
Q1 Development,2024-01-01,2024-03-31,In Progress
Q2 Testing,2024-04-01,2024-06-30,Planned
Q3 Deployment,2024-07-01,2024-09-30,Planned
Q4 Support,2024-10-01,2024-12-31,Planned
```

**Result:**
- 4 projects with timeline
- Status shows project phase
- Gantt chart displays timeline

### Example 3: Team Assignment
**File:** `assignments.csv`
```csv
Name,Assigned,Status,Percent
Feature A,John Smith,In Progress,50
Feature B,Sarah Johnson,Active,30
Feature C,Mike Davis,Completed,100
```

**Result:**
- Clear team assignments
- Progress tracking
- Completion status visible

### Example 4: Full Project Management
**File:** `sample_projects.csv`
```csv
Name,Assigned,Start,End,Status,Percent
Website Redesign,John Smith,2024-01-15,2024-03-31,In Progress,45
Mobile App Development,Sarah Johnson,2024-01-20,2024-05-15,Active,30
Database Migration,Mike Davis,2024-02-01,2024-02-28,Completed,100
API Integration,Emma Wilson,2024-01-25,2024-03-15,Active,60
Cloud Migration,Tom Brown,2024-02-05,2024-04-20,In Progress,35
Security Audit,Lisa Anderson,2024-01-30,2024-02-15,Completed,100
Performance Optimization,Alex Chen,2024-02-01,2024-03-31,In Progress,50
Documentation Update,Jessica Lee,2024-02-10,2024-02-28,Active,25
Testing Framework,Robert Martinez,2024-01-25,2024-03-10,Active,70
User Training,Amanda Davis,2024-03-01,2024-03-15,Planned,0
```

**Result:**
- 10 projects imported
- Full team visibility
- Timeline and progress tracking
- Ready for Gantt chart display

---

## 🔄 How It Works

### Import Process

```
1. User clicks "Import from CSV/Excel" button
                    ↓
2. File dialog opens (filters for CSV/Excel)
                    ↓
3. User selects file
                    ↓
4. File is parsed:
   - CSV: Split by commas, first row is headers
   - Excel: Uses XLSX library to read sheet
                    ↓
5. Data is normalized:
   - Column names matched (case-insensitive)
   - Values trimmed of whitespace
   - Defaults applied for missing fields
                    ↓
6. Projects created with:
   - Unique ID (timestamp-based)
   - File name becomes session name
   - Empty subActivities array
                    ↓
7. Session saved to:
   - Browser localStorage
   - Firebase (if configured)
                    ↓
8. UI updates:
   - Projects appear in tracker
   - New session available in dropdown
   - Ready to edit/manage
```

---

## ✨ Features

### Flexible Input
- ✅ Case-insensitive column names
- ✅ Extra spaces trimmed automatically
- ✅ Missing columns use defaults
- ✅ Various date formats supported
- ✅ Optional fields can be skipped

### Data Validation
- ✅ File type validation
- ✅ Column detection
- ✅ Data type checking
- ✅ Error messages for issues

### Session Management
- ✅ File name becomes session name
- ✅ Automatic session creation
- ✅ Easy to load/switch sessions
- ✅ Preserve existing projects

### User Experience
- ✅ Simple one-click import
- ✅ Visual feedback (success/error)
- ✅ No manual data entry
- ✅ Projects ready to use immediately

---

## 🛠️ Tips & Tricks

### Create Files Quickly
**Excel:**
1. Open Excel
2. Enter data with headers
3. Save as CSV or Excel
4. Import to ManPro

**CSV (Text Editor):**
```
Name,Assigned,Start,End,Status,Percent
Project 1,John,2024-01-01,2024-03-31,Active,50
Project 2,Sarah,2024-02-01,2024-04-30,Active,30
```

### Import from Other Tools
**From Jira:**
1. Export issues as CSV
2. Map columns to ManPro format
3. Import directly

**From Microsoft Project:**
1. Export as CSV/Excel
2. Keep required columns
3. Import to ManPro

**From Google Sheets:**
1. Create sheet with columns
2. Download as CSV or Excel
3. Import to ManPro

### Bulk Updates
1. Import initial projects
2. Edit as needed in ManPro
3. Add sub-activities
4. Save session
5. Re-import updated file anytime

---

## 🐛 Troubleshooting

### "File not recognized"
**Issue:** File type not supported
**Solution:** 
- Use .csv or .xlsx extension
- Ensure UTF-8 encoding for CSV
- Check file format compatibility

### "No projects imported"
**Issue:** File read but no data created
**Solution:**
- Verify "Name" column exists
- Check file isn't empty
- Ensure proper CSV format
- Check first row has headers

### "Wrong data in fields"
**Issue:** Data assigned to wrong columns
**Solution:**
- Match column names exactly (case-insensitive OK)
- Check for extra spaces in headers
- Ensure no special characters in column names
- Use standard column names from guide

### "Dates not formatted correctly"
**Issue:** Dates showing as numbers or errors
**Solution:**
- Use YYYY-MM-DD format
- Or system date format (varies by browser)
- Avoid ambiguous formats (MM/DD/YY)
- Test with sample file first

### "Memory error for large files"
**Issue:** Browser slows down or crashes
**Solution:**
- Split file into smaller chunks
- Import multiple times
- Close other applications
- Use Day view instead of Month
- Clear browser cache

---

## 📊 Data Mapping Examples

### From Jira Export
```
Original Jira CSV:
Issue Key, Summary, Assignee, Status, Story Points

Converted for ManPro:
Name,Assigned,Status,Percent
[Summary], [Assignee], [Status], [Story Points]*10
```

### From Monday.com
```
Original Monday CSV:
Item Name, Assigned, Due Date, % Done

Converted for ManPro:
Name,Assigned,End,Percent
[Item Name], [Assigned], [Due Date], [% Done]
```

### From Asana
```
Original Asana CSV:
Task Name, Assigned To, Start Date, Due Date, Status

Converted for ManPro:
Name,Assigned,Start,End,Status
[Task Name], [Assigned To], [Start Date], [Due Date], [Status]
```

---

## 🎯 Best Practices

### 1. Prepare Data
- ✅ Clean data before export
- ✅ Remove unnecessary columns
- ✅ Fix formatting issues
- ✅ Verify dates

### 2. Name Sessions Clearly
- ✅ Use descriptive file names
- ✅ Include date: `Projects_2024_Q1.csv`
- ✅ Include team: `TeamA_Projects.xlsx`
- ✅ Avoid special characters

### 3. Test First
- ✅ Create small test file
- ✅ Import to verify
- ✅ Check output format
- ✅ Then import full data

### 4. Backup Sessions
- ✅ Save working sessions
- ✅ Export before major edits
- ✅ Keep version history
- ✅ Document changes

### 5. Organize Files
- ✅ Keep import files organized
- ✅ Use consistent naming
- ✅ Archive old imports
- ✅ Document field mappings

---

## 📈 Use Cases

### 1. Project Portfolio Import
Import all company projects for portfolio view

### 2. Sprint Planning
Import planned sprints as projects with timeline

### 3. Department Projects
Import department-specific projects with assignments

### 4. Client Projects
Import client deliverables with status tracking

### 5. Resource Planning
Import resource allocation as projects

### 6. Roadmap Creation
Import product roadmap with phases and dates

---

## 🔒 Data Privacy

### What Happens to Your Data
- ✅ Files processed locally in browser
- ✅ No data sent to external servers
- ✅ Data stored in browser (localStorage)
- ✅ Can be synced to Firebase if enabled

### How to Keep Data Safe
- ✅ Don't share CSV files with sensitive data
- ✅ Use browser's private mode for sensitive imports
- ✅ Clear browser data if needed
- ✅ Export and backup regularly

---

## 📞 Support

### Common Questions

**Q: Can I import multiple files?**
A: Yes! Each import creates a new session. You can manage multiple imports.

**Q: Can I update existing projects?**
A: Re-import the file to create a new session, or edit projects manually.

**Q: What if my file has extra columns?**
A: Extra columns are ignored. Only recognized columns are used.

**Q: Can I change the session name after import?**
A: Import creates the session with file name. Edit the session name in the UI afterwards.

**Q: Is there a file size limit?**
A: No hard limit, but 10MB+ files may be slow. Split large files for better performance.

---

## 🎊 Ready to Import?

1. Prepare your CSV or Excel file
2. Click **"📊 Import from CSV/Excel"**
3. Select your file
4. See your projects appear!

**Sample files included in project:**
- `sample_projects.csv` - Ready to import!

---

**Last Updated:** January 2024  
**Version:** 1.0.0  
**Status:** ✅ Ready to Use
