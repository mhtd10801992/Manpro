/**
 * AI Service - Handles OpenAI API integration for data analysis and insights
 */

import axios from 'axios';

class AIService {
  constructor() {
    this.apiKey = process.env.REACT_APP_OPENAI_API_KEY;
    this.model = 'gpt-3.5-turbo';
    this.conversationHistory = [];
    this.dataContext = null;
  }

  /**
   * Initialize conversation with data context
   * @param {Array} data - Defect or project data to analyze
   * @param {String} dataType - Type of data ('defects' or 'projects')
   */
  setDataContext(data, dataType = 'defects') {
    this.dataContext = {
      data,
      dataType,
      summary: this.generateDataSummary(data, dataType)
    };
  }

  /**
   * Generate a summary of the data for context
   */
  generateDataSummary(data, dataType) {
    if (!Array.isArray(data) || data.length === 0) {
      return 'No data available';
    }

    if (dataType === 'defects') {
      const severities = {};
      const statuses = {};
      data.forEach(d => {
        severities[d.severity] = (severities[d.severity] || 0) + 1;
        statuses[d.status] = (statuses[d.status] || 0) + 1;
      });

      return `Total defects: ${data.length}. By severity: ${Object.entries(severities)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ')}. By status: ${Object.entries(statuses)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ')}`;
    }

    if (dataType === 'projects') {
      const totalTasks = data.reduce((sum, p) => sum + (p.tasks?.length || 0), 0);
      const avgProgress = (
        data.reduce((sum, p) => sum + (p.progress || 0), 0) / data.length
      ).toFixed(1);

      return `Total projects: ${data.length}. Total tasks: ${totalTasks}. Average progress: ${avgProgress}%`;
    }

    return `Data contains ${data.length} records`;
  }

  /**
   * Send a message to OpenAI and get a response
   * @param {String} userMessage - User's message
   * @returns {Promise<String>} AI response
   */
  async chat(userMessage) {
    if (!this.apiKey) {
      throw new Error(
        'OpenAI API key not configured. Set REACT_APP_OPENAI_API_KEY environment variable.'
      );
    }

    // Add user message to history
    this.conversationHistory.push({
      role: 'user',
      content: userMessage
    });

    // Build system message with data context
    const systemMessage = this.buildSystemMessage();

    try {
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: this.model,
          messages: [
            { role: 'system', content: systemMessage },
            ...this.conversationHistory
          ],
          temperature: 0.7,
          max_tokens: 1000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const assistantMessage = response.data.choices[0].message.content;

      // Add assistant response to history
      this.conversationHistory.push({
        role: 'assistant',
        content: assistantMessage
      });

      return assistantMessage;
    } catch (error) {
      const errorMsg = error.response?.data?.error?.message || error.message;
      throw new Error(`OpenAI API Error: ${errorMsg}`);
    }
  }

  /**
   * Build system message with context about the data
   */
  buildSystemMessage() {
    let message = `You are a helpful AI assistant for analyzing project and defect data. 
You help users understand trends, identify issues, and suggest improvements.
Be concise but informative in your responses.

When asked to create visualizations or graphs, respond with a JSON block like this:
\`\`\`json
{
  "type": "chart",
  "chartType": "bar|line|pie|area",
  "title": "Chart Title",
  "data": {
    "labels": ["Label1", "Label2"],
    "datasets": [{
      "label": "Dataset1",
      "data": [10, 20, 30],
      "backgroundColor": "rgba(102, 126, 234, 0.5)"
    }]
  }
}
\`\`\`

When asked for insights, provide clear analysis with specific numbers and trends.`;

    if (this.dataContext && this.dataContext.data) {
      message += `\n\nDATA CONTEXT:
Type: ${this.dataContext.dataType}
Summary: ${this.dataContext.summary}

ACTUAL DATA (${this.dataContext.data.length} records - showing first 10):
${JSON.stringify(this.dataContext.data.slice(0, 10), null, 2)}
${this.dataContext.data.length > 10 ? `\n... and ${this.dataContext.data.length - 10} more records` : ''}

You have access to this dataset for analysis. Use the actual values to provide specific insights and data-driven recommendations.`;
    } else {
      message += `\n\nNote: No data has been loaded yet. Ask users to upload a CSV or Excel file first.`;
    }

    return message;
  }

  /**
   * Analyze data and return key insights
   * @param {Array} data - Data to analyze
   * @param {String} dataType - Type of data
   * @returns {Promise<Object>} Analysis results with insights and suggested visualizations
   */
  async analyzeData(data, dataType = 'defects') {
    this.setDataContext(data, dataType);

    const analysisPrompt = `Analyze this ${dataType} data and provide:
1. Top 3 key insights
2. Main patterns or trends
3. Recommended visualizations (specify chart types)
4. Suggested actions

Keep it concise - bullet points are fine.`;

    return this.chat(analysisPrompt);
  }

  /**
   * Generate a chart based on user request
   * @param {String} userRequest - What chart to create
   * @returns {Promise<Object>} Chart configuration in Recharts format
   */
  async generateChart(userRequest) {
    const prompt = `Based on the current data, ${userRequest}. 
Respond ONLY with a JSON object (no markdown, no code blocks) with this exact structure:
{
  "type": "chart",
  "chartType": "bar|line|pie|area|scatter",
  "title": "string",
  "data": {
    "labels": ["string"],
    "datasets": [{
      "label": "string",
      "data": [number],
      "backgroundColor": "rgba(102, 126, 234, 0.5)",
      "borderColor": "rgb(102, 126, 234)"
    }]
  }
}`;

    try {
      const response = await this.chat(prompt);
      // Try to extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Could not parse chart configuration');
    } catch (error) {
      throw new Error(`Failed to generate chart: ${error.message}`);
    }
  }

  /**
   * Extract headers from data (no API call needed)
   * @param {Array} data - Data to extract headers from
   * @returns {Array} List of headers
   */
  getHeadersFromData(data) {
    if (!Array.isArray(data) || data.length === 0) {
      return [];
    }
    
    const firstRow = data[0];
    if (typeof firstRow === 'object' && firstRow !== null) {
      return Object.keys(firstRow);
    }
    
    return [];
  }

  /**
   * Analyze only headers without sending full data (token-efficient)
   * @param {Array} data - Data to analyze headers from
   * @returns {Promise<String>} Headers analysis
   */
  async listHeaders(data) {
    const headers = this.getHeadersFromData(data);
    
    if (headers.length === 0) {
      return 'No headers found in the data.';
    }

    // Use a minimal prompt that doesn't need the full dataset
    const userMessage = `I have a dataset with these headers: ${headers.join(', ')}. 
What do these columns represent and how might they be used for analysis?
The dataset contains ${data.length} records total.`;

    this.conversationHistory.push({
      role: 'user',
      content: userMessage
    });

    try {
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: this.model,
          messages: [
            { role: 'system', content: 'You are a data analyst assistant. Help users understand their data columns.' },
            ...this.conversationHistory
          ],
          temperature: 0.7,
          max_tokens: 1000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const assistantMessage = response.data.choices[0].message.content;
      this.conversationHistory.push({
        role: 'assistant',
        content: assistantMessage
      });

      return assistantMessage;
    } catch (error) {
      const errorMsg = error.response?.data?.error?.message || error.message;
      throw new Error(`OpenAI API Error: ${errorMsg}`);
    }
  }

  /**
   * Clear conversation history
   */
  clearHistory() {
    this.conversationHistory = [];
  }

  /**
   * Get conversation history
   */
  getHistory() {
    return [...this.conversationHistory];
  }
}

export default new AIService();
