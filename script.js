/**
 * ============================================
 * CONSTRUCCIÓN DEL RECTÁNGULO ÁUREO
 * Versión Final Corregida - Arco Horario
 * ============================================
 */

class GoldenRectangleBuilder {
    constructor() {
        this.canvas = document.getElementById('constructionCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.currentStep = 0;
        this.totalSteps = 11;
        this.isPlaying = false;
        this.animationFrame = null;
        
        this.speed = 'normal';
        this.size = 'M';
        this.theme = 'dark';
        this.showCompleteConstruction = true;
        
        this.scale = 60;
        
        this.colors = {
            stroke: '#C9A84C',
            strokeLight: '#F0D080',
            fill: 'rgba(201, 168, 76, 0.15)',
            text: '#E8E8E8',
            accent: '#C9A84C'
        };
        
        this.points = {};
        this.sqrt5 = Math.sqrt(5);
        this.arcStartAngle = 0;
        this.arcEndAngle = 0;
        
        this.init();
    }
    
    init() {
        this.calculatePoints();
        this.setupCanvas();
        this.setupEventListeners();
        this.applyTheme();
        this.applySize();
        this.updateStepIndicator(0);
        this.updateExportButton();
        this.clearCanvas();
    }
    
    setupCanvas() {
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();
        
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        
        this.ctx.scale(dpr, dpr);
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
    }
    
    setupEventListeners() {
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.toggleTheme());
        }
        
        document.querySelectorAll('[data-speed]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('[data-speed]').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.speed = e.target.dataset.speed;
            });
        });
        
        document.querySelectorAll('[data-size]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('[data-size]').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.size = e.target.dataset.size;
                this.applySize();
            });
        });
        
        const btnPlayPause = document.getElementById('btnPlayPause');
        if (btnPlayPause) {
            btnPlayPause.addEventListener('click', () => this.togglePlayPause());
        }
        
        const btnRestart = document.getElementById('btnRestart');
        if (btnRestart) {
            btnRestart.addEventListener('click', () => this.restart());
        }
        
        const btnNext = document.getElementById('btnNext');
        if (btnNext) {
            btnNext.addEventListener('click', () => this.nextStep());
        }
        
        const toggleVisibility = document.getElementById('toggleVisibility');
        if (toggleVisibility) {
            toggleVisibility.addEventListener('change', (e) => {
                this.showCompleteConstruction = e.target.checked;
                this.draw();
            });
        }
        
        const btnExport = document.getElementById('btnExport');
        if (btnExport) {
            btnExport.addEventListener('click', () => this.exportImage());
        }
        
        const btnCloseModal = document.getElementById('btnCloseModal');
        if (btnCloseModal) {
            btnCloseModal.addEventListener('click', () => {
                document.getElementById('exportModal').classList.add('hidden');
            });
        }
        
        window.addEventListener('resize', () => {
            this.setupCanvas();
            this.draw();
        });
    }
    
    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', this.theme);
        
        const themeIcon = document.querySelector('.theme-icon');
        if (themeIcon) {
            themeIcon.textContent = this.theme === 'dark' ? '🌙' : '☀️';
        }
        
        this.updateColors();
        this.draw();
    }
    
    updateColors() {
        if (this.theme === 'dark') {
            this.colors = {
                stroke: '#C9A84C',
                strokeLight: '#F0D080',
                fill: 'rgba(201, 168, 76, 0.15)',
                text: '#E8E8E8',
                accent: '#C9A84C'
            };
        } else {
            this.colors = {
                stroke: '#8B6914',
                strokeLight: '#C9A84C',
                fill: 'rgba(139, 105, 20, 0.15)',
                text: '#1A1A1A',
                accent: '#8B6914'
            };
        }
    }
    
    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        this.updateColors();
    }
    
    applySize() {
        const sizeMap = { 'S': 0.75, 'M': 1.0, 'L': 1.25 };
        this.scale = 60 * sizeMap[this.size];
        this.draw();
    }
    
    getSpeedDuration() {
        const speedMap = { 'slow': 2000, 'normal': 1000, 'fast': 500 };
        return speedMap[this.speed];
    }
    
    toCanvasX(x) {
        const rect = this.canvas.getBoundingClientRect();
        const centerX = rect.width / 2 - (this.scale * 0.5);
        return centerX + (x * this.scale);
    }
    
    toCanvasY(y) {
        const rect = this.canvas.getBoundingClientRect();
        const centerY = rect.height / 2;
        return centerY - (y * this.scale);
    }
    
    clearCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        this.ctx.clearRect(0, 0, rect.width, rect.height);
    }
    
    drawPoint(x, y, label = null, color = null, size = 3) {
        const canvasX = this.toCanvasX(x);
        const canvasY = this.toCanvasY(y);
        
        this.ctx.beginPath();
        this.ctx.arc(canvasX, canvasY, size, 0, Math.PI * 2);
        this.ctx.fillStyle = color || this.colors.stroke;
        this.ctx.fill();
        
        if (label) {
            this.ctx.font = '14px EB Garamond';
            this.ctx.fillStyle = this.colors.text;
            this.ctx.textAlign = 'center';
            this.ctx.fillText(label, canvasX, canvasY - 10);
        }
    }
    
    drawLine(x1, y1, x2, y2, color = null, lineWidth = 2, dashed = false) {
        this.ctx.beginPath();
        this.ctx.moveTo(this.toCanvasX(x1), this.toCanvasY(y1));
        this.ctx.lineTo(this.toCanvasX(x2), this.toCanvasY(y2));
        this.ctx.strokeStyle = color || this.colors.stroke;
        this.ctx.lineWidth = lineWidth;
        
        if (dashed) {
            this.ctx.setLineDash([5, 5]);
        } else {
            this.ctx.setLineDash([]);
        }
        
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }
    
    drawCircle(x, y, radius, color = null, lineWidth = 2, fill = false) {
        const canvasX = this.toCanvasX(x);
        const canvasY = this.toCanvasY(y);
        const canvasRadius = radius * this.scale;
        
        this.ctx.beginPath();
        this.ctx.arc(canvasX, canvasY, canvasRadius, 0, Math.PI * 2);
        this.ctx.strokeStyle = color || this.colors.stroke;
        this.ctx.lineWidth = lineWidth;
        
        if (fill) {
            this.ctx.fillStyle = this.colors.fill;
            this.ctx.fill();
        }
        
        this.ctx.stroke();
    }
    
    // Arco animado - Sentido HORARIO (manecillas del reloj)
    drawAnimatedArc(centerX, centerY, radius, startAngle, endAngle, progress, color = null, lineWidth = 2) {
        const canvasX = this.toCanvasX(centerX);
        const canvasY = this.toCanvasY(centerY);
        const canvasRadius = radius * this.scale;
        
        // Animar desde el vértice superior hacia la prolongación (derecha)
        const currentAngle = startAngle + (endAngle - startAngle) * progress;
        
        this.ctx.beginPath();
        // counterclockwise = true para sentido HORARIO
        this.ctx.arc(canvasX, canvasY, canvasRadius, startAngle, currentAngle, true);
        this.ctx.strokeStyle = color || this.colors.stroke;
        this.ctx.lineWidth = lineWidth;
        this.ctx.lineCap = 'round';
        this.ctx.stroke();
    }
    
    // Arco estático - Sentido HORARIO (manecillas del reloj)
    drawArc(x, y, radius, startAngle, endAngle, color = null, lineWidth = 2) {
        const canvasX = this.toCanvasX(x);
        const canvasY = this.toCanvasY(y);
        const canvasRadius = radius * this.scale;
        
        this.ctx.beginPath();
        // counterclockwise = true para sentido HORARIO
        this.ctx.arc(canvasX, canvasY, canvasRadius, startAngle, endAngle, true);
        this.ctx.strokeStyle = color || this.colors.stroke;
        this.ctx.lineWidth = lineWidth;
        this.ctx.lineCap = 'round';
        this.ctx.stroke();
    }
    
    drawRectangle(x, y, width, height, color = null, lineWidth = 2, fill = false) {
        const canvasX = this.toCanvasX(x);
        const canvasY = this.toCanvasY(y);
        const canvasWidth = width * this.scale;
        const canvasHeight = height * this.scale;
        
        this.ctx.beginPath();
        this.ctx.rect(canvasX, canvasY - canvasHeight, canvasWidth, canvasHeight);
        this.ctx.strokeStyle = color || this.colors.stroke;
        this.ctx.lineWidth = lineWidth;
        
        if (fill) {
            this.ctx.fillStyle = this.colors.fill;
            this.ctx.fill();
        }
        
        this.ctx.stroke();
    }
    
    drawText(text, x, y, fontSize = 16, color = null, align = 'center') {
        const canvasX = this.toCanvasX(x);
        const canvasY = this.toCanvasY(y);
        
        this.ctx.font = `${fontSize}px EB Garamond`;
        this.ctx.fillStyle = color || this.colors.text;
        this.ctx.textAlign = align;
        this.ctx.fillText(text, canvasX, canvasY);
    }
    
    animateLine(x1, y1, x2, y2, progress, color = null, lineWidth = 2) {
        const currentX = x1 + (x2 - x1) * progress;
        const currentY = y1 + (y2 - y1) * progress;
        this.drawLine(x1, y1, currentX, currentY, color, lineWidth);
    }
    
    calculatePoints() {
        this.points.B = { x: 0, y: 0 };
        this.points.A = { x: -1, y: 0 };
        this.points.C = { x: 0, y: 1 };
        this.points.D = { x: 0, y: -1 };
        
        this.points.SQ_TL = { x: -1, y: 1 };
        this.points.SQ_TR = { x: 1, y: 1 };
        this.points.SQ_BR = { x: 1, y: -1 };
        this.points.SQ_BL = { x: -1, y: -1 };
        
        this.points.HYP_START = this.points.D;
        this.points.HYP_END = this.points.SQ_TR;
        
        this.points.INTERSECTION = { x: this.sqrt5, y: -1 };
        
        this.points.GOLDEN_BL = { x: -1, y: -1 };
        this.points.GOLDEN_BR = this.points.INTERSECTION;
        this.points.GOLDEN_TR = { x: this.sqrt5, y: 1 };
        this.points.GOLDEN_TL = { x: -1, y: 1 };
        
        // CORRECCIÓN: Ángulos para arco HORARIO (sentido manecillas del reloj)
        // En canvas: 0° = derecha, positivo = antihorario
        // Para arco HORARIO desde vértice superior hasta la derecha:
        
        // Ángulo del vértice superior desde el centro (D)
        // Vector en canvas (Y invertido): (1, -2)
        const vertexAngle = Math.atan2(-2, 1);  // ≈ -1.107 rad (-63.4°)
        
        // Para sentido HORARIO:
        this.arcStartAngle = vertexAngle;   // INICIO: vértice superior (-63.4°)
        this.arcEndAngle = 0;               // FIN: derecha/prolongación (0°)
        // counterclockwise = true → sentido HORARIO
    }
    
    drawStep(step, progress = 1) {
        this.calculatePoints();
        this.clearCanvas();
        
        for (let i = 1; i < step; i++) {
            this.drawStepContent(i, 1);
        }
        
        this.drawStepContent(step, progress);
        this.updateStepIndicator(step);
    }
    
    drawStepContent(step, progress) {
        switch(step) {
            case 1:
                this.animateLine(
                    this.points.A.x, this.points.A.y,
                    this.points.B.x, this.points.B.y,
                    progress, this.colors.stroke, 3
                );
                this.drawPoint(this.points.A.x, this.points.A.y, 'A');
                this.drawPoint(this.points.B.x, this.points.B.y, 'B');
                break;
                
            case 2:
                this.drawCircle(this.points.B.x, this.points.B.y, 1, this.colors.stroke, 2);
                this.drawPoint(this.points.B.x, this.points.B.y, 'B');
                this.drawPoint(this.points.C.x, this.points.C.y, 'C');
                this.drawPoint(this.points.D.x, this.points.D.y, 'D');
                break;
                
            case 3:
                this.drawCircle(this.points.B.x, this.points.B.y, 1, this.colors.strokeLight, 1);
                this.drawRectangle(
                    this.points.SQ_BL.x, this.points.SQ_BL.y,
                    2, 2, this.colors.stroke, 2
                );
                break;
                
            case 4:
                this.drawCircle(this.points.B.x, this.points.B.y, 1, this.colors.strokeLight, 1);
                this.drawRectangle(
                    this.points.SQ_BL.x, this.points.SQ_BL.y,
                    2, 2, this.colors.stroke, 2
                );
                this.animateLine(
                    this.points.SQ_BR.x, this.points.SQ_BR.y,
                    this.points.SQ_BR.x + 2.5, this.points.SQ_BR.y,
                    progress, this.colors.stroke, 2, true
                );
                break;
                
            case 5:
                this.drawCircle(this.points.B.x, this.points.B.y, 1, this.colors.strokeLight, 1);
                this.drawRectangle(
                    this.points.SQ_BL.x, this.points.SQ_BL.y,
                    2, 2, this.colors.stroke, 2
                );
                this.drawLine(
                    this.points.SQ_BR.x, this.points.SQ_BR.y,
                    this.points.SQ_BR.x + 2.5, this.points.SQ_BR.y,
                    this.colors.stroke, 2, true
                );
                this.drawLine(
                    this.points.C.x, this.points.C.y,
                    this.points.D.x, this.points.D.y,
                    this.colors.accent, 2
                );
                this.drawPoint(this.points.C.x, this.points.C.y, 'C');
                this.drawPoint(this.points.D.x, this.points.D.y, 'D');
                break;
                
            case 6:
                this.drawCircle(this.points.B.x, this.points.B.y, 1, this.colors.strokeLight, 1);
                this.drawRectangle(
                    this.points.SQ_BL.x, this.points.SQ_BL.y,
                    2, 2, this.colors.stroke, 2
                );
                this.drawLine(
                    this.points.SQ_BR.x, this.points.SQ_BR.y,
                    this.points.SQ_BR.x + 2.5, this.points.SQ_BR.y,
                    this.colors.stroke, 2, true
                );
                this.drawLine(
                    this.points.C.x, this.points.C.y,
                    this.points.D.x, this.points.D.y,
                    this.colors.accent, 2
                );
                this.animateLine(
                    this.points.HYP_START.x, this.points.HYP_START.y,
                    this.points.HYP_END.x, this.points.HYP_END.y,
                    progress, this.colors.accent, 3
                );
                if(progress >= 1) {
                    this.drawText('√5', 0.6, 0.6, 14, this.colors.accent);
                }
                break;
                
            case 7:
                // SOLO EL ARCO (no circunferencia completa)
                this.drawCircle(this.points.B.x, this.points.B.y, 1, this.colors.strokeLight, 1);
                this.drawRectangle(
                    this.points.SQ_BL.x, this.points.SQ_BL.y,
                    2, 2, this.colors.stroke, 2
                );
                this.drawLine(
                    this.points.SQ_BR.x, this.points.SQ_BR.y,
                    this.points.SQ_BR.x + 2.5, this.points.SQ_BR.y,
                    this.colors.stroke, 2, true
                );
                this.drawLine(
                    this.points.C.x, this.points.C.y,
                    this.points.D.x, this.points.D.y,
                    this.colors.accent, 2
                );
                this.drawLine(
                    this.points.HYP_START.x, this.points.HYP_START.y,
                    this.points.HYP_END.x, this.points.HYP_END.y,
                    this.colors.accent, 3
                );
                
                // Arco HORARIO desde vértice superior hacia la prolongación
                this.drawAnimatedArc(
                    this.points.D.x, this.points.D.y,
                    this.sqrt5,
                    this.arcStartAngle,
                    this.arcEndAngle,
                    progress,
                    this.colors.accent, 2
                );
                
                if (progress >= 1) {
                    this.drawPoint(
                        this.points.INTERSECTION.x, 
                        this.points.INTERSECTION.y, 
                        'E', 
                        this.colors.accent,
                        5
                    );
                    this.drawText(
                        'Intersección', 
                        this.points.INTERSECTION.x, 
                        this.points.INTERSECTION.y - 0.3, 
                        12, 
                        this.colors.accent
                    );
                }
                break;
                
            case 8:
                this.drawCircle(this.points.B.x, this.points.B.y, 1, this.colors.strokeLight, 1);
                this.drawRectangle(
                    this.points.SQ_BL.x, this.points.SQ_BL.y,
                    2, 2, this.colors.stroke, 2
                );
                this.drawLine(
                    this.points.SQ_BR.x, this.points.SQ_BR.y,
                    this.points.SQ_BR.x + 2.5, this.points.SQ_BR.y,
                    this.colors.stroke, 2, true
                );
                this.drawLine(
                    this.points.C.x, this.points.C.y,
                    this.points.D.x, this.points.D.y,
                    this.colors.accent, 2
                );
                this.drawLine(
                    this.points.HYP_START.x, this.points.HYP_START.y,
                    this.points.HYP_END.x, this.points.HYP_END.y,
                    this.colors.accent, 3
                );
                
                // Arco estático HORARIO
                this.drawArc(
                    this.points.D.x, this.points.D.y,
                    this.sqrt5,
                    this.arcStartAngle,
                    this.arcEndAngle,
                    this.colors.accent, 2
                );
                
                this.drawPoint(
                    this.points.INTERSECTION.x, 
                    this.points.INTERSECTION.y, 
                    'E', 
                    this.colors.accent,
                    5
                );
                
                this.animateLine(
                    this.points.GOLDEN_BR.x, this.points.GOLDEN_BR.y,
                    this.points.GOLDEN_TR.x, this.points.GOLDEN_TR.y,
                    progress, this.colors.accent, 3
                );
                
                if (progress >= 0.5) {
                    const sideProgress = (progress - 0.5) * 2;
                    this.animateLine(
                        this.points.GOLDEN_TR.x, this.points.GOLDEN_TR.y,
                        this.points.GOLDEN_TL.x, this.points.GOLDEN_TL.y,
                        sideProgress, this.colors.accent, 3
                    );
                }
                
                if (progress >= 1) {
                    this.drawRectangle(
                        this.points.GOLDEN_BL.x, this.points.GOLDEN_BL.y,
                        this.sqrt5 + 1, 2,
                        this.colors.accent, 3, true
                    );
                }
                break;
                
            case 9:
                this.drawStepContent(8, 1);
                
                const pulseOpacity = 0.15 + 0.1 * Math.sin(progress * Math.PI);
                this.ctx.fillStyle = `rgba(201, 168, 76, ${pulseOpacity})`;
                this.ctx.fillRect(
                    this.toCanvasX(this.points.GOLDEN_BL.x),
                    this.toCanvasY(this.points.GOLDEN_BL.y) - 2 * this.scale,
                    (this.sqrt5 + 1) * this.scale,
                    2 * this.scale
                );
                break;
                
            case 10:
                this.drawStepContent(8, 1);
                
                this.drawText('2', 0, -1.3, 14, this.colors.text);
                
                const extCenter = (1 + this.sqrt5) / 2;
                this.drawText('√5−1', extCenter, -1.3, 14, this.colors.text);
                
                const totalCenter = (this.sqrt5 - 1) / 2;
                this.drawText('1+√5', totalCenter, -1.7, 16, this.colors.accent, 'center');
                break;
                
            case 11:
                this.drawStepContent(10, 1);
                const verificationCard = document.getElementById('verificationCard');
                if (verificationCard) {
                    verificationCard.classList.remove('hidden');
                }
                this.updateExportButton();
                break;
        }
    }
    
    updateStepIndicator(step) {
        const currentStepEl = document.getElementById('currentStep');
        const progressFill = document.getElementById('progressFill');
        
        if (currentStepEl) {
            currentStepEl.textContent = step > 0 ? `Paso ${step}` : 'Inicio';
        }
        
        if (progressFill) {
            const progress = (step / this.totalSteps) * 100;
            progressFill.style.width = `${progress}%`;
        }
    }
    
    updateExportButton() {
        const exportBtn = document.getElementById('btnExport');
        const exportHint = document.querySelector('.export-hint');
        
        if (!exportBtn) return;
        
        if (this.currentStep >= this.totalSteps) {
            exportBtn.disabled = false;
            if (exportHint) {
                exportHint.textContent = 'Toca para guardar como PNG';
                exportHint.style.color = 'var(--accent-gold)';
            }
        } else {
            exportBtn.disabled = true;
            if (exportHint) {
                exportHint.textContent = 'Disponible al completar la construcción';
                exportHint.style.color = 'var(--text-secondary)';
            }
        }
    }
    
    exportImage() {
        if (this.currentStep < this.totalSteps) {
            return;
        }
        
        try {
            const exportCanvas = document.createElement('canvas');
            const exportCtx = exportCanvas.getContext('2d');
            
            const exportWidth = 1200;
            const exportHeight = 900;
            exportCanvas.width = exportWidth;
            exportCanvas.height = exportHeight;
            
            exportCtx.fillStyle = this.theme === 'dark' ? '#0D0D0D' : '#FAFAF5';
            exportCtx.fillRect(0, 0, exportWidth, exportHeight);
            
            const exportScale = Math.min(exportWidth, exportHeight) / 8;
            
            const toExportX = (x) => {
                const centerX = exportWidth / 2 - (exportScale * 0.5);
                return centerX + (x * exportScale);
            };
            
            const toExportY = (y) => {
                const centerY = exportHeight / 2;
                return centerY - (y * exportScale);
            };
            
            this.drawForExport(exportCtx, toExportX, toExportY, exportScale);
            
            exportCtx.font = 'bold 36px EB Garamond';
            exportCtx.fillStyle = this.theme === 'dark' ? '#C9A84C' : '#8B6914';
            exportCtx.textAlign = 'center';
            exportCtx.fillText('Rectángulo Áureo', exportWidth / 2, 60);
            
            exportCtx.font = '24px EB Garamond';
            exportCtx.fillStyle = this.theme === 'dark' ? '#E8E8E8' : '#1A1A1A';
            exportCtx.fillText('Construcción Geométrica', exportWidth / 2, 95);
            
            exportCtx.font = '16px DM Sans';
            exportCtx.fillStyle = this.theme === 'dark' ? '#666666' : '#999999';
            const date = new Date().toLocaleDateString('es-ES', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            });
            exportCtx.fillText(date, exportWidth / 2, exportHeight - 30);
            
            const dataURL = exportCanvas.toDataURL('image/png', 1.0);
            
            const link = document.createElement('a');
            link.download = `rectangulo-aureo-${Date.now()}.png`;
            link.href = dataURL;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            const modal = document.getElementById('exportModal');
            if (modal) {
                modal.classList.remove('hidden');
            }
            
        } catch (error) {
            console.error('Error al exportar imagen:', error);
            alert('Hubo un error al exportar la imagen. Por favor, intenta de nuevo.');
        }
    }
    
    drawForExport(ctx, toX, toY, scale) {
        const sqrt5 = this.sqrt5;
        const colors = this.colors;
        
        const drawLine = (x1, y1, x2, y2, color, lineWidth = 2, dashed = false) => {
            ctx.beginPath();
            ctx.moveTo(toX(x1), toY(y1));
            ctx.lineTo(toX(x2), toY(y2));
            ctx.strokeStyle = color;
            ctx.lineWidth = lineWidth;
            if (dashed) {
                ctx.setLineDash([5, 5]);
            } else {
                ctx.setLineDash([]);
            }
            ctx.stroke();
            ctx.setLineDash([]);
        };
        
        const drawCircle = (x, y, radius, color, lineWidth = 2) => {
            ctx.beginPath();
            ctx.arc(toX(x), toY(y), radius * scale, 0, Math.PI * 2);
            ctx.strokeStyle = color;
            ctx.lineWidth = lineWidth;
            ctx.stroke();
        };
        
        const drawArc = (x, y, radius, startAngle, endAngle, color, lineWidth = 2) => {
            ctx.beginPath();
            ctx.arc(toX(x), toY(y), radius * scale, startAngle, endAngle, true);
            ctx.strokeStyle = color;
            ctx.lineWidth = lineWidth;
            ctx.stroke();
        };
        
        const drawRectangle = (x, y, width, height, color, lineWidth = 2, fill = false) => {
            ctx.beginPath();
            ctx.rect(toX(x), toY(y) - height * scale, width * scale, height * scale);
            ctx.strokeStyle = color;
            ctx.lineWidth = lineWidth;
            if (fill) {
                ctx.fillStyle = this.theme === 'dark' 
                    ? 'rgba(201, 168, 76, 0.15)' 
                    : 'rgba(139, 105, 20, 0.15)';
                ctx.fill();
            }
            ctx.stroke();
        };
        
        const drawPoint = (x, y, label, color, size = 4) => {
            ctx.beginPath();
            ctx.arc(toX(x), toY(y), size, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            
            if (label) {
                ctx.font = '20px EB Garamond';
                ctx.fillStyle = this.theme === 'dark' ? '#E8E8E8' : '#1A1A1A';
                ctx.textAlign = 'center';
                ctx.fillText(label, toX(x), toY(y) - 15);
            }
        };
        
        const drawText = (text, x, y, fontSize = 20, color, align = 'center') => {
            ctx.font = `${fontSize}px EB Garamond`;
            ctx.fillStyle = color;
            ctx.textAlign = align;
            ctx.fillText(text, toX(x), toY(y));
        };
        
        drawCircle(0, 0, 1, colors.strokeLight, 1);
        drawRectangle(-1, -1, 2, 2, colors.stroke, 2);
        drawLine(1, -1, 3.5, -1, colors.stroke, 2, true);
        drawLine(0, 1, 0, -1, colors.accent, 2);
        drawLine(0, -1, 1, 1, colors.accent, 3);
        
        const arcStartAngle = Math.atan2(-2, 1);
        const arcEndAngle = 0;
        drawArc(0, -1, sqrt5, arcStartAngle, arcEndAngle, colors.accent, 2);
        
        drawPoint(sqrt5, -1, 'E', colors.accent, 6);
        drawRectangle(-1, -1, sqrt5 + 1, 2, colors.accent, 3, true);
        
        drawText('2', 0, -1.3, 20, this.theme === 'dark' ? '#E8E8E8' : '#1A1A1A');
        drawText('√5−1', (1 + sqrt5) / 2, -1.3, 20, this.theme === 'dark' ? '#E8E8E8' : '#1A1A1A');
        drawText('1+√5', (sqrt5 - 1) / 2, -1.7, 26, colors.accent, 'center');
        
        drawPoint(-1, 0, 'A', colors.stroke);
        drawPoint(0, 0, 'B', colors.stroke);
        drawPoint(0, 1, 'C', colors.stroke);
        drawPoint(0, -1, 'D', colors.stroke);
    }
    
    async animateStep(step) {
        return new Promise((resolve) => {
            const duration = this.getSpeedDuration();
            const startTime = performance.now();
            
            const animate = (currentTime) => {
                if (!this.isPlaying) {
                    resolve();
                    return;
                }
                
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                this.drawStep(step, progress);
                
                if (progress < 1) {
                    this.animationFrame = requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            };
            
            this.animationFrame = requestAnimationFrame(animate);
        });
    }
    
    async playAnimation() {
        if (this.isPlaying) return;
        
        this.isPlaying = true;
        this.updatePlayPauseButton();
        
        const startStep = this.currentStep < this.totalSteps ? this.currentStep + 1 : 1;
        
        for (let step = startStep; step <= this.totalSteps; step++) {
            if (!this.isPlaying) break;
            
            this.currentStep = step;
            await this.animateStep(step);
        }
        
        this.isPlaying = false;
        this.updatePlayPauseButton();
        this.updateExportButton();
    }
    
    togglePlayPause() {
        if (this.isPlaying) {
            this.pause();
        } else {
            if (this.currentStep >= this.totalSteps) {
                this.restart();
            }
            this.playAnimation();
        }
    }
    
    pause() {
        this.isPlaying = false;
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }
        this.updatePlayPauseButton();
    }
    
    restart() {
        this.pause();
        this.currentStep = 0;
        
        const verificationCard = document.getElementById('verificationCard');
        if (verificationCard) {
            verificationCard.classList.add('hidden');
        }
        
        this.clearCanvas();
        this.updateStepIndicator(0);
        this.updatePlayPauseButton();
        this.updateExportButton();
    }
    
    nextStep() {
        if (this.currentStep < this.totalSteps) {
            this.currentStep++;
            this.drawStep(this.currentStep, 1);
            if (this.currentStep >= this.totalSteps) {
                this.updateExportButton();
            }
        }
    }
    
    updatePlayPauseButton() {
        const icon = document.getElementById('playPauseIcon');
        if (icon) {
            icon.textContent = this.isPlaying ? '⏸' : '▶';
        }
    }
    
    draw() {
        if (this.currentStep > 0) {
            this.drawStep(this.currentStep, 1);
        } else {
            this.clearCanvas();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    try {
        window.goldenRectangleBuilder = new GoldenRectangleBuilder();
        console.log('✅ Aplicación inicializada correctamente');
    } catch (error) {
        console.error('❌ Error al inicializar:', error);
    }
});