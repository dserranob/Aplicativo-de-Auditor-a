class AuditWorkPaperSystem {
  constructor() {
    this.papers = JSON.parse(localStorage.getItem('auditPapers')) || [];
    this.currentSection = 'dashboard';
    this.charts = {};
    this.loadedScripts = new Set(); // To track loaded scripts
    
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.loadDashboard();
    this.updateStats();
    this.showSection('dashboard');
  }

  setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const section = e.target.dataset.section;
        this.showSection(section);
      });
    });

    // Create paper form
    document.getElementById('create-paper-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.createPaper();
    });

    // Save draft
    document.getElementById('save-draft').addEventListener('click', () => {
      this.saveDraft();
    });

    // Archive filters
    document.getElementById('search-archive').addEventListener('input', () => {
      this.filterArchive();
    });

    document.getElementById('filter-type').addEventListener('change', () => {
      this.filterArchive();
    });

    document.getElementById('filter-status').addEventListener('change', () => {
      this.filterArchive();
    });

    // Modal
    document.querySelector('.close-modal').addEventListener('click', () => {
      this.closeModal();
    });

    document.getElementById('paper-modal').addEventListener('click', (e) => {
      if (e.target.id === 'paper-modal') {
        this.closeModal();
      }
    });

    document.getElementById('download-paper').addEventListener('click', () => {
      this.downloadPaper();
    });

    document.getElementById('delete-paper').addEventListener('click', () => {
      this.deletePaper();
    });

    // Export buttons
    document.getElementById('export-pdf').addEventListener('click', () => {
      this.exportReports('pdf');
    });
    
    document.getElementById('export-excel').addEventListener('click', () => {
      this.exportReports('excel');
    });
    
    document.getElementById('export-word').addEventListener('click', () => {
      this.exportReports('word');
    });
  }

  // Utility to load scripts dynamically
  loadScript(src, id) {
    return new Promise((resolve, reject) => {
      if (this.loadedScripts.has(id)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => {
        this.loadedScripts.add(id);
        resolve();
      };
      script.onerror = (e) => {
        console.error(`Error loading script: ${src}`, e);
        reject(e);
      };
      document.head.appendChild(script);
    });
  }

  showSection(sectionName) {
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

    // Show section
    document.querySelectorAll('.content-section').forEach(section => {
      section.classList.remove('active');
    });
    document.getElementById(sectionName).classList.add('active');

    this.currentSection = sectionName;

    // Load section-specific content
    if (sectionName === 'dashboard') {
      this.loadDashboard();
    } else if (sectionName === 'archive') {
      this.loadArchive();
    } else if (sectionName === 'reports') {
      this.loadReports();
    }
  }

  createPaper() {
    const formData = new FormData(document.getElementById('create-paper-form'));
    const paper = {
      id: Date.now(),
      type: document.getElementById('paper-type').value,
      entityName: document.getElementById('entity-name').value,
      auditArea: document.getElementById('audit-area').value,
      period: document.getElementById('period').value,
      auditorName: document.getElementById('auditor-name').value,
      workIndex: document.getElementById('work-index').value,
      supervisor: document.getElementById('supervisor').value,
      crossReferences: document.getElementById('cross-references').value,
      auditMarks: document.getElementById('audit-marks').value,
      procedures: document.getElementById('procedures').value,
      results: document.getElementById('results').value,
      observations: document.getElementById('observations-text').value,
      conclusions: document.getElementById('conclusions').value,
      status: 'completado',
      createdDate: new Date().toISOString(),
      lastModified: new Date().toISOString()
    };

    this.papers.push(paper);
    this.savePapers();
    this.updateStats();
    
    // Show success message
    this.showNotification('Papel de trabajo creado exitosamente', 'success');
    
    // Clear form
    document.getElementById('create-paper-form').reset();
    
    // Switch to archive
    this.showSection('archive');
  }

  saveDraft() {
    const paper = {
      id: Date.now(),
      type: document.getElementById('paper-type').value || 'borrador',
      entityName: document.getElementById('entity-name').value,
      auditArea: document.getElementById('audit-area').value,
      period: document.getElementById('period').value,
      auditorName: document.getElementById('auditor-name').value,
      workIndex: document.getElementById('work-index').value,
      supervisor: document.getElementById('supervisor').value,
      crossReferences: document.getElementById('cross-references').value,
      auditMarks: document.getElementById('audit-marks').value,
      procedures: document.getElementById('procedures').value,
      results: document.getElementById('results').value,
      observations: document.getElementById('observations-text').value,
      conclusions: document.getElementById('conclusions').value,
      status: 'borrador',
      createdDate: new Date().toISOString(),
      lastModified: new Date().toISOString()
    };

    this.papers.push(paper);
    this.savePapers();
    this.updateStats();
    
    this.showNotification('Borrador guardado', 'info');
    document.getElementById('create-paper-form').reset();
    this.showSection('archive');
  }

  loadDashboard() {
    const recentPapers = this.papers
      .sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified))
      .slice(0, 5);

    const recentWorkList = document.getElementById('recent-work-list');
    recentWorkList.innerHTML = '';

    if (recentPapers.length === 0) {
      recentWorkList.innerHTML = '<p class="no-data">No hay papeles de trabajo recientes</p>';
      return;
    }

    recentPapers.forEach(paper => {
      const workItem = document.createElement('div');
      workItem.className = 'work-item';
      workItem.onclick = () => this.showPaperDetail(paper.id);
      
      workItem.innerHTML = `
        <div class="work-info">
          <h4>${paper.entityName}</h4>
          <p>${paper.auditArea} - ${this.getTypeLabel(paper.type)}</p>
        </div>
        <div class="work-status">
          <span class="status-badge status-${paper.status}">${this.getStatusLabel(paper.status)}</span>
          <small>${this.formatDate(paper.lastModified)}</small>
        </div>
      `;
      
      recentWorkList.appendChild(workItem);
    });
  }

  loadArchive() {
    this.filterArchive();
  }

  filterArchive() {
    const searchTerm = document.getElementById('search-archive').value.toLowerCase();
    const typeFilter = document.getElementById('filter-type').value;
    const statusFilter = document.getElementById('filter-status').value;

    let filteredPapers = this.papers.filter(paper => {
      const matchesSearch = !searchTerm || 
        paper.entityName.toLowerCase().includes(searchTerm) ||
        paper.auditorName.toLowerCase().includes(searchTerm) ||
        paper.auditArea.toLowerCase().includes(searchTerm) ||
        this.getTypeLabel(paper.type).toLowerCase().includes(searchTerm);
      
      const matchesType = !typeFilter || paper.type === typeFilter;
      const matchesStatus = !statusFilter || paper.status === statusFilter;
      
      return matchesSearch && matchesType && matchesStatus;
    });

    const papersGrid = document.getElementById('papers-grid');
    papersGrid.innerHTML = '';

    if (filteredPapers.length === 0) {
      papersGrid.innerHTML = '<div class="no-data">No se encontraron papeles de trabajo</div>';
      return;
    }

    filteredPapers
      .sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified))
      .forEach(paper => {
        const paperCard = document.createElement('div');
        paperCard.className = 'paper-card';
        paperCard.onclick = () => this.showPaperDetail(paper.id);
        
        paperCard.innerHTML = `
          <div class="paper-card-header">
            <div>
              <h3>${paper.entityName}</h3>
              <span class="paper-type">${this.getTypeLabel(paper.type)}</span>
            </div>
            <span class="status-badge status-${paper.status}">${this.getStatusLabel(paper.status)}</span>
          </div>
          <div class="paper-meta">
            <div class="paper-meta-item">
              <span class="paper-meta-label">Área:</span>
              <span class="paper-meta-value">${paper.auditArea}</span>
            </div>
            <div class="paper-meta-item">
              <span class="paper-meta-label">Período:</span>
              <span class="paper-meta-value">${paper.period}</span>
            </div>
            <div class="paper-meta-item">
              <span class="paper-meta-label">Auditor:</span>
              <span class="paper-meta-value">${paper.auditorName}</span>
            </div>
            <div class="paper-meta-item">
              <span class="paper-meta-label">Índice:</span>
              <span class="paper-meta-value">${paper.workIndex}</span>
            </div>
            <div class="paper-meta-item">
              <span class="paper-meta-label">Fecha:</span>
              <span class="paper-meta-value">${this.formatDate(paper.lastModified)}</span>
            </div>
          </div>
        `;
        
        papersGrid.appendChild(paperCard);
      });
  }

  async loadReports() {
    // Import Chart.js dynamically if not already loaded
    if (!window.Chart && !this.chartLoading) {
      this.chartLoading = true;
      try {
        await this.loadScript('https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.js', 'chartjs');
        this.createTypeChart();
        this.createStatusChart();
        this.createAuditorStats();
        this.createObservationsChart();
        this.chartLoading = false;
      } catch (error) {
        console.error('Error loading Chart.js:', error);
        this.chartLoading = false;
        return;
      }
    } else if (window.Chart) { // If Chart.js is already loaded
      this.createTypeChart();
      this.createStatusChart();
      this.createAuditorStats();
      this.createObservationsChart();
    }
  }

  createTypeChart() {
    const ctx = document.getElementById('type-chart');
    if (!ctx || !window.Chart) return;

    const typeCounts = {};
    this.papers.forEach(paper => {
      const type = this.getTypeLabel(paper.type);
      typeCounts[type] = (typeCounts[type] || 0) + 1;
    });

    if (this.charts.typeChart) {
      this.charts.typeChart.destroy();
    }

    this.charts.typeChart = new window.Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: Object.keys(typeCounts),
        datasets: [{
          data: Object.values(typeCounts),
          backgroundColor: [
            '#3b82f6',
            '#10b981',
            '#f59e0b',
            '#ef4444',
            '#8b5cf6',
            '#06b6d4',
            '#84cc16'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          }
        }
      }
    });
  }

  createStatusChart() {
    const ctx = document.getElementById('status-chart');
    if (!ctx || !window.Chart) return;

    const statusCounts = {
      'Borrador': 0,
      'En Revisión': 0,
      'Completado': 0
    };

    this.papers.forEach(paper => {
      const status = this.getStatusLabel(paper.status);
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    if (this.charts.statusChart) {
      this.charts.statusChart.destroy();
    }

    this.charts.statusChart = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels: Object.keys(statusCounts),
        datasets: [{
          label: 'Cantidad',
          data: Object.values(statusCounts),
          backgroundColor: ['#f59e0b', '#3b82f6', '#10b981']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  createAuditorStats() {
    const auditorCounts = {};
    this.papers.forEach(paper => {
      const auditor = paper.auditorName || 'Sin asignar';
      auditorCounts[auditor] = (auditorCounts[auditor] || 0) + 1;
    });

    const auditorStatsContainer = document.getElementById('auditor-stats');
    auditorStatsContainer.innerHTML = '';

    Object.entries(auditorCounts)
      .sort(([,a], [,b]) => b - a)
      .forEach(([auditor, count]) => {
        const item = document.createElement('div');
        item.className = 'auditor-stat-item';
        item.innerHTML = `
          <span>${auditor}</span>
          <strong>${count} papeles</strong>
        `;
        auditorStatsContainer.appendChild(item);
      });
  }

  createObservationsChart() {
    const ctx = document.getElementById('observations-chart');
    if (!ctx || !window.Chart) return;

    // Group papers by month and count those with observations
    const monthlyObs = {};
    this.papers.forEach(paper => {
      const date = new Date(paper.createdDate);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyObs[monthKey]) {
        monthlyObs[monthKey] = 0;
      }
      
      if (paper.observations && paper.observations.trim()) {
        monthlyObs[monthKey]++;
      }
    });

    const sortedMonths = Object.keys(monthlyObs).sort();
    const labels = sortedMonths.map(month => {
      const [year, monthNum] = month.split('-');
      return new Date(year, monthNum - 1).toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
    });

    if (this.charts.observationsChart) {
      this.charts.observationsChart.destroy();
    }

    this.charts.observationsChart = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Papeles con Observaciones',
          data: sortedMonths.map(month => monthlyObs[month]),
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  showPaperDetail(paperId) {
    const paper = this.papers.find(p => p.id === paperId);
    if (!paper) return;

    document.getElementById('modal-title').textContent = `${paper.entityName} - ${this.getTypeLabel(paper.type)}`;
    
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
      <div class="paper-detail">
        <div class="detail-section">
          <h3>Información General</h3>
          <div class="detail-grid">
            <div class="detail-item">
              <strong>Entidad:</strong> ${paper.entityName}
            </div>
            <div class="detail-item">
              <strong>Área/Cuenta:</strong> ${paper.auditArea}
            </div>
            <div class="detail-item">
              <strong>Período:</strong> ${paper.period}
            </div>
            <div class="detail-item">
              <strong>Auditor:</strong> ${paper.auditorName}
            </div>
            <div class="detail-item">
              <strong>Supervisor:</strong> ${paper.supervisor || 'No asignado'}
            </div>
            <div class="detail-item">
              <strong>Índice:</strong> ${paper.workIndex}
            </div>
            <div class="detail-item">
              <strong>Estado:</strong> <span class="status-badge status-${paper.status}">${this.getStatusLabel(paper.status)}</span>
            </div>
            <div class="detail-item">
              <strong>Fecha de creación:</strong> ${this.formatDate(paper.createdDate)}
            </div>
             <div class="detail-item">
              <strong>Última Modificación:</strong> ${this.formatDate(paper.lastModified)}
            </div>
          </div>
        </div>

        <div class="detail-section">
          <h3>Procedimientos Aplicados</h3>
          <p>${paper.procedures || 'No especificado'}</p>
        </div>

        <div class="detail-section">
          <h3>Resultados Obtenidos</h3>
          <p>${paper.results || 'No especificado'}</p>
        </div>

        <div class="detail-section">
          <h3>Conclusiones</h3>
          <p>${paper.conclusions || 'No especificado'}</p>
        </div>

        ${paper.observations ? `
        <div class="detail-section">
          <h3>Observaciones</h3>
          <p>${paper.observations}</p>
        </div>
        ` : ''}

        ${paper.auditMarks ? `
        <div class="detail-section">
          <h3>Marcas de Auditoría</h3>
          <p>${paper.auditMarks}</p>
        </div>
        ` : ''}

        ${paper.crossReferences ? `
        <div class="detail-section">
          <h3>Referencias Cruzadas</h3>
          <p>${paper.crossReferences}</p>
        </div>
        ` : ''}
      </div>

      <style>
        .paper-detail {
          max-width: 100%;
        }
        .detail-section {
          margin-bottom: 2rem;
        }
        .detail-section h3 {
          color: var(--primary-color);
          margin-bottom: 1rem;
          border-bottom: 1px solid var(--border);
          padding-bottom: 0.5rem;
        }
        .detail-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1rem;
        }
        .detail-item {
          padding: 0.75rem;
          background: var(--surface);
          border-radius: var(--border-radius);
        }
        .detail-item strong {
          color: var(--text-muted);
          display: block;
          margin-bottom: 0.25rem;
          font-size: 0.875rem;
        }
      </style>
    `;

    // Store current paper ID for actions
    this.currentPaperId = paperId;
    
    document.getElementById('paper-modal').classList.add('active');
  }

  closeModal() {
    document.getElementById('paper-modal').classList.remove('active');
    this.currentPaperId = null;
  }

  deletePaper() {
    if (!this.currentPaperId) return;

    if (confirm('¿Está seguro de que desea eliminar este papel de trabajo? Esta acción no se puede deshacer.')) {
        this.papers = this.papers.filter(p => p.id !== this.currentPaperId);
        this.savePapers();
        this.updateStats();
        this.loadArchive();
        this.loadDashboard();
        this.closeModal();
        this.showNotification('Papel de trabajo eliminado exitosamente.', 'success');
    }
  }

  async downloadPaper() {
    if (!this.currentPaperId) return;

    try {
      await this.loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', 'jspdf');
      const { jsPDF } = window.jspdf;

      const paper = this.papers.find(p => p.id === this.currentPaperId);
      if (!paper) return;

      const pdf = new jsPDF();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 14;
      const lineHeight = 7;
      let yPos = 20;

      // Title
      pdf.setFontSize(16);
      pdf.setFont(undefined, 'bold');
      pdf.text('PAPEL DE TRABAJO DE AUDITORÍA', pageWidth / 2, yPos, { align: 'center' });
      yPos += 10;

      // Entity info
      pdf.setFontSize(12);
      pdf.setFont(undefined, 'normal');
      const info = [
        `Entidad: ${paper.entityName}`,
        `Tipo: ${this.getTypeLabel(paper.type)}`,
        `Área/Cuenta: ${paper.auditArea}`,
        `Período: ${paper.period}`,
        `Auditor: ${paper.auditorName}`,
        `Índice: ${paper.workIndex}`,
        `Estado: ${this.getStatusLabel(paper.status)}`,
        `Fecha: ${this.formatDate(paper.createdDate)}`
      ];

      info.forEach(line => {
        pdf.text(line, margin, yPos);
        yPos += lineHeight;
      });
      yPos += 10;

      // Content sections
      const sections = [
        { title: 'PROCEDIMIENTOS APLICADOS', content: paper.procedures },
        { title: 'RESULTADOS OBTENIDOS', content: paper.results },
        { title: 'CONCLUSIONES', content: paper.conclusions }
      ];

      if (paper.observations) {
        sections.push({ title: 'OBSERVACIONES', content: paper.observations });
      }
      if (paper.auditMarks) {
        sections.push({ title: 'MARCAS DE AUDITORÍA', content: paper.auditMarks });
      }
      if (paper.crossReferences) {
        sections.push({ title: 'REFERENCIAS CRUZADAS', content: paper.crossReferences });
      }

      for (const section of sections) {
        if (yPos > pdf.internal.pageSize.getHeight() - margin - 30) {
          pdf.addPage();
          yPos = margin + 10;
        }

        pdf.setFont(undefined, 'bold');
        pdf.text(section.title.toUpperCase(), margin, yPos);
        yPos += lineHeight;
        
        pdf.setFont(undefined, 'normal');
        const text = section.content || 'No especificado';
        const splitText = pdf.splitTextToSize(text, pageWidth - 2 * margin);
        pdf.text(splitText, margin, yPos);
        yPos += splitText.length * lineHeight + 10;
      }

      // Footer
      pdf.setFontSize(10);
      pdf.text(`Generado el: ${new Date().toLocaleDateString('es-ES')}`, margin, pdf.internal.pageSize.getHeight() - 10);

      // Download
      pdf.save(`${paper.entityName}_${paper.workIndex}.pdf`);
      
      this.showNotification('PDF generado exitosamente', 'success');
    } catch (error) {
      console.error('Error generating PDF:', error);
      this.showNotification('Error al generar el PDF', 'error');
    }
  }

  async exportReports(format) {
    try {
      switch (format) {
        case 'pdf':
          await this.exportPDFReport();
          break;
        case 'excel':
          await this.exportExcelReport();
          break;
        case 'word':
          await this.exportWordReport();
          break;
      }
      this.showNotification(`Reporte exportado exitosamente en formato ${format.toUpperCase()}`, 'success');
    } catch (error) {
      console.error('Error exporting report:', error);
      this.showNotification('Error al exportar reporte', 'error');
    }
  }

  async exportPDFReport() {
    try {
      await this.loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', 'jspdf');
      const { jsPDF } = window.jspdf;
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 14;
      const col1Width = 80;
      const lineHeight = 7;
      let yPos = 20;

      // Title
      pdf.setFontSize(16);
      pdf.setFont(undefined, 'bold');
      pdf.text('Reporte de Auditoría - Papeles de Trabajo', pageWidth / 2, yPos, { align: 'center' });
      yPos += 10;

      // Date
      pdf.setFontSize(10);
      pdf.setFont(undefined, 'normal');
      pdf.text(`Generado el: ${new Date().toLocaleDateString('es-ES')}`, pageWidth / 2, yPos, { align: 'center' });
      yPos += 20;

      // Summary statistics
      pdf.setFontSize(12);
      pdf.setFont(undefined, 'bold');
      pdf.text('Resumen General', margin, yPos);
      yPos += 10;

      const stats = [
        ['Papeles Activos', this.papers.filter(p => p.status === 'borrador').length.toString()],
        ['En Revisión', this.papers.filter(p => p.status === 'revision').length.toString()],
        ['Completados', this.papers.filter(p => p.status === 'completado').length.toString()],
        ['Total Papeles', this.papers.length.toString()],
        ['Total Observaciones', this.papers.filter(p => p.observations && p.observations.trim()).length.toString()]
      ];

      pdf.setFontSize(10);
      pdf.setFont(undefined, 'normal');
      stats.forEach(([label, value]) => {
        if (yPos > pdf.internal.pageSize.getHeight() - margin - 20) {
          pdf.addPage();
          yPos = margin + 10;
        }
        pdf.text(label, margin, yPos);
        pdf.text(value, margin + col1Width, yPos);
        yPos += lineHeight;
      });

      yPos += 10;
      pdf.setFontSize(12);
      pdf.setFont(undefined, 'bold');
      pdf.text('Papeles por Tipo', margin, yPos);
      yPos += 10;

      const typeCounts = {};
      this.papers.forEach(paper => {
        const type = this.getTypeLabel(paper.type);
        typeCounts[type] = (typeCounts[type] || 0) + 1;
      });

      pdf.setFontSize(10);
      Object.entries(typeCounts).forEach(([type, count]) => {
        if (yPos > pdf.internal.pageSize.getHeight() - margin - 20) {
          pdf.addPage();
          yPos = margin + 10;
        }
        pdf.text(type, margin, yPos);
        pdf.text(count.toString(), margin + col1Width, yPos);
        yPos += lineHeight;
      });

      yPos += 10;
      pdf.setFontSize(12);
      pdf.setFont(undefined, 'bold');
      pdf.text('Productividad por Auditor', margin, yPos);
      yPos += 10;

      const auditorCounts = {};
      this.papers.forEach(paper => {
        const auditor = paper.auditorName || 'Sin asignar';
        auditorCounts[auditor] = (auditorCounts[auditor] || 0) + 1;
      });

      pdf.setFontSize(10);
      Object.entries(auditorCounts)
        .sort(([,a], [,b]) => b - a)
        .forEach(([auditor, count]) => {
          if (yPos > pdf.internal.pageSize.getHeight() - margin - 20) {
            pdf.addPage();
            yPos = margin + 10;
          }
          pdf.text(auditor, margin, yPos);
          pdf.text(count.toString() + ' papeles', margin + col1Width, yPos);
          yPos += lineHeight;
        });

      pdf.save('Reporte_Auditoria_Papeles_Trabajo.pdf');
    } catch (error) {
      console.error('Error exporting PDF report:', error);
      throw error;
    }
  }

  async exportExcelReport() {
    try {
      await this.loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js', 'xlsx');
      const XLSX = window.XLSX;
      
      // Create workbook
      const wb = XLSX.utils.book_new();
      
      // Summary sheet
      const summaryData = [
        ['Resumen General', ''],
        ['Papeles Activos', this.papers.filter(p => p.status === 'borrador').length],
        ['En Revisión', this.papers.filter(p => p.status === 'revision').length],
        ['Completados', this.papers.filter(p => p.status === 'completado').length],
        ['Total Papeles', this.papers.length],
        ['Total Observaciones', this.papers.filter(p => p.observations && p.observations.trim()).length]
      ];
      
      const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');
      
      // By type sheet
      const typeCounts = {};
      this.papers.forEach(paper => {
        const type = this.getTypeLabel(paper.type);
        typeCounts[type] = (typeCounts[type] || 0) + 1;
      });
      
      const typeData = [['Tipo', 'Cantidad']];
      Object.entries(typeCounts).forEach(([type, count]) => {
        typeData.push([type, count]);
      });
      
      const wsType = XLSX.utils.aoa_to_sheet(typeData);
      XLSX.utils.book_append_sheet(wb, wsType, 'Por Tipo');
      
      // By auditor sheet
      const auditorCounts = {};
      this.papers.forEach(paper => {
        const auditor = paper.auditorName || 'Sin asignar';
        auditorCounts[auditor] = (auditorCounts[auditor] || 0) + 1;
      });
      
      const auditorData = [['Auditor', 'Papeles Realizados']];
      Object.entries(auditorCounts)
        .sort(([,a], [,b]) => b - a)
        .forEach(([auditor, count]) => {
          auditorData.push([auditor, count]);
        });
      
      const wsAuditor = XLSX.utils.aoa_to_sheet(auditorData);
      XLSX.utils.book_append_sheet(wb, wsAuditor, 'Por Auditor');
      
      // Detailed papers sheet
      const papersData = this.papers.map(paper => ({
        Entidad: paper.entityName,
        Tipo: this.getTypeLabel(paper.type),
        Area: paper.auditArea,
        Periodo: paper.period,
        Auditor: paper.auditorName,
        Supervisor: paper.supervisor || 'N/A',
        'Indice de Trabajo': paper.workIndex,
        Estado: this.getStatusLabel(paper.status),
        Fecha_Creacion: new Date(paper.createdDate).toLocaleDateString('es-ES'),
        Observaciones: paper.observations || 'N/A'
      }));
      
      const wsDetail = XLSX.utils.json_to_sheet(papersData);
      XLSX.utils.book_append_sheet(wb, wsDetail, 'Detalle_Papeles');
      
      // Save file
      XLSX.writeFile(wb, 'Reporte_Auditoria_Papeles_Trabajo.xlsx');
    } catch (error) {
      console.error('Error exporting Excel report:', error);
      throw error;
    }
  }

  async exportWordReport() {
    try {
      // Use a simpler approach for Word export - generate HTML and download as .doc
      const htmlContent = this.generateWordHTML();
      const blob = new Blob([htmlContent], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Reporte_Auditoria_Papeles_Trabajo.doc';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting Word report:', error);
      throw error;
    }
  }

  generateWordHTML() {
    const typeCounts = {};
    this.papers.forEach(paper => {
      const type = this.getTypeLabel(paper.type);
      typeCounts[type] = (typeCounts[type] || 0) + 1;
    });

    const auditorCounts = {};
    this.papers.forEach(paper => {
      const auditor = paper.auditorName || 'Sin asignar';
      auditorCounts[auditor] = (auditorCounts[auditor] || 0) + 1;
    });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Reporte de Auditoría - Papeles de Trabajo</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #2563eb; text-align: center; }
          h2 { color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; }
          th { background-color: #f3f4f6; }
          .summary { margin: 20px 0; }
        </style>
      </head>
      <body>
        <h1>Reporte de Auditoría - Papeles de Trabajo</h1>
        <p style="text-align: center;">Generado el: ${new Date().toLocaleDateString('es-ES')}</p>
        
        <div class="summary">
          <h2>Resumen General</h2>
          <table>
            <tr><th>Métrica</th><th>Valor</th></tr>
            <tr><td>Papeles Activos</td><td>${this.papers.filter(p => p.status === 'borrador').length}</td></tr>
            <tr><td>En Revisión</td><td>${this.papers.filter(p => p.status === 'revision').length}</td></tr>
            <tr><td>Completados</td><td>${this.papers.filter(p => p.status === 'completado').length}</td></tr>
            <tr><td>Total Papeles</td><td>${this.papers.length}</td></tr>
            <tr><td>Total Observaciones</td><td>${this.papers.filter(p => p.observations && p.observations.trim()).length}</td></tr>
          </table>
        </div>

        <div class="summary">
          <h2>Papeles por Tipo</h2>
          <table>
            <tr><th>Tipo</th><th>Cantidad</th></tr>
            ${Object.entries(typeCounts).map(([type, count]) => 
              `<tr><td>${type}</td><td>${count}</td></tr>`
            ).join('')}
          </table>
        </div>

        <div class="summary">
          <h2>Productividad por Auditor</h2>
          <table>
            <tr><th>Auditor</th><th>Papeles Realizados</th></tr>
            ${Object.entries(auditorCounts)
              .sort(([,a], [,b]) => b - a)
              .map(([auditor, count]) => 
                `<tr><td>${auditor}</td><td>${count}</td></tr>`
              ).join('')}
          </table>
        </div>

        <div class="summary">
          <h2>Detalle de Papeles de Trabajo</h2>
          <table>
            <tr><th>Entidad</th><th>Tipo</th><th>Área</th><th>Auditor</th><th>Estado</th><th>Fecha</th></tr>
            ${this.papers.map(paper => `
              <tr>
                <td>${paper.entityName}</td>
                <td>${this.getTypeLabel(paper.type)}</td>
                <td>${paper.auditArea}</td>
                <td>${paper.auditorName}</td>
                <td>${this.getStatusLabel(paper.status)}</td>
                <td>${this.formatDate(paper.createdDate)}</td>
              </tr>
            `).join('')}
          </table>
        </div>
      </body>
      </html>
    `;
  }

  updateStats() {
    const stats = {
      active: this.papers.filter(p => p.status === 'borrador').length,
      review: this.papers.filter(p => p.status === 'revision').length,
      completed: this.papers.filter(p => p.status === 'completado').length,
      observations: this.papers.filter(p => p.observations && p.observations.trim()).length
    };

    document.getElementById('active-papers').textContent = stats.active;
    document.getElementById('review-papers').textContent = stats.review;
    document.getElementById('completed-papers').textContent = stats.completed;
    document.getElementById('observations').textContent = stats.observations;

    // Animate numbers
    this.animateNumbers();
  }

  animateNumbers() {
    document.querySelectorAll('.stat-number').forEach(element => {
      element.style.transform = 'scale(1.05)';
      setTimeout(() => {
        element.style.transform = 'scale(1)';
      }, 200);
    });
  }

  getTypeLabel(type) {
    const types = {
      'sumaria': 'Cédula Sumaria',
      'analitica': 'Cédula Analítica',
      'observaciones': 'Cédula de Observaciones',
      'seguimiento': 'Cédula de Seguimiento',
      'programa': 'Programa de Auditoría',
      'memorando': 'Memorando',
      'confirmacion': 'Carta de Confirmación',
      'borrador': 'Borrador'
    };
    return types[type] || type;
  }

  getStatusLabel(status) {
    const statuses = {
      'borrador': 'Borrador',
      'revision': 'En Revisión',
      'completado': 'Completado'
    };
    return statuses[status] || status;
  }

  formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Add styles
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 1rem 1.5rem;
      border-radius: 8px;
      color: white;
      font-weight: 500;
      z-index: 10000;
      animation: slideIn 0.3s ease;
    `;
    
    const colors = {
      success: '#059669',
      error: '#dc2626',
      info: '#2563eb',
      warning: '#d97706'
    };
    
    notification.style.backgroundColor = colors[type] || colors.info;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease forwards';
      setTimeout(() => {
        document.body.removeChild(notification);
      }, 300);
    }, 3000);
  }

  savePapers() {
    localStorage.setItem('auditPapers', JSON.stringify(this.papers));
  }
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
  
  .no-data {
    text-align: center;
    color: var(--text-muted);
    padding: 2rem;
    font-style: italic;
  }
`;
document.head.appendChild(style);

// Initialize the system when the page loads
document.addEventListener('DOMContentLoaded', () => {
  new AuditWorkPaperSystem();
});