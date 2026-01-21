# CSV/Excel Import - Quick Reference Card

## 🚀 How to Import Projects

### Step 1: Click Button
```
Left Sidebar → Project Sessions → "📊 Import from CSV/Excel"
```

### Step 2: Select File
```
Choose a .csv or .xlsx file from your computer
```

### Step 3: Done! ✨
```
Your projects appear as a new session
File name becomes the session name
```

---

## 📋 File Format

### Minimum (just names):
```csv
Name
Project A
Project B
```

### Standard (recommended):
```csv
Name,Assigned,Start,End,Status,Percent
Website Redesign,John,2024-01-15,2024-03-31,In Progress,45
Mobile App,Sarah,2024-01-20,2024-05-15,Active,30
```

---

## 📁 File Requirements

| Requirement | Details |
|-------------|---------|
| **Format** | CSV or Excel (.csv, .xlsx, .xls, .xlsm) |
| **First Row** | Column headers |
| **Encoding** | UTF-8 (for CSV) |
| **Size** | Recommended < 10MB |
| **Name Column** | Required (case-insensitive) |

---

## 🎯 Supported Columns

| Column | Purpose | Examples |
|--------|---------|----------|
| Name | Project name | "Website Redesign" |
| Assigned | Team member | "John Smith" |
| Start | Start date | "2024-01-15" |
| End | End date | "2024-03-31" |
| Status | Project status | "Active", "In Progress", "Completed" |
| Percent | Progress % | 0-100 |

---

## 💡 Tips

✨ **Column names are flexible:**
- "Name" = "NAME" = "name" = "Title" ✅
- "Assigned" = "assigned" = "Team" ✅
- Extra spaces trimmed automatically ✅

✨ **Dates support multiple formats:**
- 2024-01-15 ✅
- 01/15/2024 ✅
- January 15, 2024 ✅

✨ **Percent can be entered as:**
- 45 (number) ✅
- 45% (with symbol) ✅

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| File won't upload | Check format (.csv or .xlsx) |
| No projects appear | Verify "Name" column exists |
| Wrong data in fields | Check column header names |
| Dates show as numbers | Try different date format |

---

## 📊 Sample Files

Included in project:
- `sample_projects.csv` - Ready to import!

---

## 📚 Learn More

- **Full Guide:** `CSV_EXCEL_IMPORT_GUIDE.md`
- **Implementation:** `CSV_EXCEL_IMPORT_SUMMARY.md`
- **Quick Start:** `DEFECT_TREND_QUICKSTART.md`

---

## ✅ Quick Checklist

Before importing:
- [ ] File is .csv or .xlsx
- [ ] First row has headers
- [ ] "Name" column exists
- [ ] Dates in consistent format
- [ ] File size < 10MB

---

**Ready to import?**
Click **"📊 Import from CSV/Excel"** now! 🎉
