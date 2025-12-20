// Project data utilities
export const projectService = {
  getTableData(projects) {
    return projects.map(p => ({
      project: p.name || '',
      assigned: p.assigned || '',
      start: p.start || '',
      end: p.end || '',
      status: p.status || '',
      percent: p.percent || 0
    }));
  },

  exportJSON(projects) {
    const data = this.getTableData(projects);
    return JSON.stringify(data, null, 2);
  },

  exportCSV(projects) {
    const data = this.getTableData(projects);
    const header = ['project', 'assigned', 'start', 'end', 'status', 'percent'];
    const rows = data.map(d => 
      header.map(h => `"${d[h] ?? ''}"`).join(',')
    );
    return header.join(',') + '\n' + rows.join('\n');
  },

  download(filename, text) {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(text));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  }
};

export default projectService;
