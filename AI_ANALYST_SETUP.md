# AI Data Analyst - Setup & Usage Guide

## 🤖 Overview

The **AI Data Analyst** feature allows you to:
- **Analyze defect and project data** with natural language AI queries
- **Generate insights** about trends, patterns, and issues
- **Create charts and visualizations** based on your data
- **Have interactive conversations** with an AI assistant about your data

## ⚙️ Setup

### 1. Get an OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com)
2. Sign up or log in to your account
3. Click on **API keys** in the left sidebar
4. Click **Create new secret key**
5. Copy the generated key

### 2. Configure the API Key

Create a `.env.local` file in the `frontend` directory:

```bash
cd /workspaces/Manpro/frontend
```

Create `.env.local` with your API key:

```
REACT_APP_OPENAI_API_KEY=sk-your-actual-key-here
```

**⚠️ Important Security Notes:**
- Never commit `.env.local` to version control
- Keep your API key confidential
- The `.env.local` file is already in `.gitignore`

### 3. Restart the Frontend

The application will automatically use the API key from your `.env.local` file:

```bash
npm start
```

## 📊 Usage

### Import Defect Data

1. **From Chat Panel:**
   - Click on the "AI Data Analyst" section in the right panel
   - The panel automatically detects when defect files are uploaded

2. **From SessionPanel:**
   - Click **"📊 Import from CSV/Excel"** button
   - Upload a file with "defect" in the name (e.g., `defects.csv`, `defect_data.xlsx`)
   - The system will automatically parse it as defect data

### Sample Defect File Format

**CSV Example:** `defects.csv`
```csv
id,name,date,severity,status,description
1,Login button not working,2024-01-10,High,Open,Users unable to log in
2,UI misalignment,2024-01-11,Medium,Closed,Layout fixed on mobile
3,Database timeout,2024-01-12,Critical,In Progress,Connection pooling issue
```

**Excel:** Create similar structure in an Excel file with headers

**Required Columns (auto-detected):**
- `date` or `date_of_occurrence` - When the defect was found
- `name`, `title`, or `description` - What the defect is about
- `severity` - Severity level (Critical, High, Medium, Low)
- `status` - Current status (Open, In Progress, Closed, etc.)

### Chat Interface

#### 1. Ask Analytical Questions
```
"What are the top severity defects?"
"Show me defects by status"
"Analyze the defect trends"
"How many defects are critical?"
```

#### 2. Request Visualizations
```
"Create a chart showing defects by severity"
"Generate a bar chart of defects by status"
"Show a pie chart of severity distribution"
"Create a trend line of defects over time"
```

#### 3. Get Insights
```
"What patterns do you see in the data?"
"Which areas have the most issues?"
"Recommend actions based on the data"
"Summarize the defect status"
```

### Chart Generation

When you ask for a chart, the AI will:
1. Analyze your data
2. Generate a chart configuration
3. Display a preview with the visualization details
4. Show the data structure for reference

**Supported Chart Types:**
- `bar` - Bar charts for categorical comparisons
- `line` - Line charts for trends over time
- `pie` - Pie charts for distributions
- `area` - Area charts for cumulative trends
- `scatter` - Scatter plots for correlations

### Control Buttons

- **🤖 Analyze** - Run AI analysis on your loaded defects
- **🗑️ Clear** - Clear chat history and start fresh
- **📤 Send** - Send your message to the AI

## 📋 Example Workflows

### Workflow 1: Quick Data Analysis
1. Import `defects.csv` via SessionPanel
2. Click **Analyze** button in ChatPanel
3. AI provides overview with top insights
4. Ask follow-up questions about specific areas

### Workflow 2: Generate Reports
1. Upload defect data
2. Ask: "Create a bar chart showing defects by severity"
3. Get visualization with data breakdown
4. Ask: "What should we prioritize?"
5. Get actionable recommendations

### Workflow 3: Trend Analysis
1. Upload defects spanning multiple dates
2. Ask: "Show me defect trends over time"
3. AI generates line chart with temporal patterns
4. Ask: "Are defects increasing or decreasing?"
5. Discuss trends and causes

## 🔧 Troubleshooting

### Issue: "API key not configured"
**Solution:**
- Create `.env.local` file in `frontend` directory
- Add `REACT_APP_OPENAI_API_KEY=your_key`
- Restart the frontend server

### Issue: API gives rate limit error
**Solution:**
- OpenAI has rate limits on free tier
- Wait a moment before sending next message
- Consider upgrading to paid API tier

### Issue: Chart not appearing
**Solution:**
- Use clear language: "Create a bar chart of defects by severity"
- Ensure you have data loaded
- Check browser console for error details

### Issue: Data not being recognized
**Solution:**
- Ensure file has "defect" in the filename
- Check column names match expected format
- Try uploading a smaller test file first

## 💡 Tips & Best Practices

1. **Be Specific:** Instead of "Show me charts", say "Create a bar chart showing defects by severity"

2. **Use Context:** Ask follow-up questions to drill down into insights

3. **Clear History:** Use **Clear** button between different analysis sessions

4. **File Naming:** Name defect files clearly (e.g., `defects_jan2024.csv`)

5. **Column Headers:** Use standard names (date, severity, status, name, description)

## 📈 Data Context

The AI maintains:
- **Conversation History** - Remembers previous messages in the chat
- **Data Context** - Knows about your loaded defect data
- **Statistics** - Automatically calculates defect counts, severities, statuses

The AI uses this context to provide relevant, data-aware responses.

## 🔐 Privacy & Security

- Your API key is stored locally in `.env.local`
- Your data is sent to OpenAI for analysis (review their privacy policy)
- Never share your `.env.local` file or API key
- Consider using organization-level API keys for team use

## 📚 Advanced Features

### Custom Analysis
Ask the AI for specific analyses:
- "Compare defect rates between modules"
- "Identify patterns in high-severity defects"
- "Predict defect trends for next month"

### Integration with Gantt Chart
- Upload defects that automatically sync with the Gantt timeline
- Visualize defects on project schedules
- Cross-reference defect dates with project phases

### Export Insights
- Copy text from chat responses
- Screenshot generated charts
- Use AI insights for reports and presentations

## 🚀 Getting Started

1. **Get API Key** from OpenAI
2. **Create .env.local** with your key
3. **Restart frontend** - `npm start`
4. **Prepare CSV/Excel** file with your defects
5. **Upload in SessionPanel** or Chat
6. **Start asking questions!**

## 📖 More Information

- [OpenAI API Documentation](https://platform.openai.com/docs)
- [Defect Trend Analysis Guide](./DEFECT_TREND_QUICKSTART.md)
- [CSV/Excel Import Guide](./CSV_EXCEL_IMPORT_GUIDE.md)

---

**Questions?** Check the troubleshooting section or review the example workflows above.
