const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const yearEl = document.getElementById('year');
const agingRateEl = document.getElementById('aging-rate');
const dependencyEl = document.getElementById('dependency');
const childRateEl = document.getElementById('child-rate');
const totalPopEl = document.getElementById('total-pop');
const warningEl = document.getElementById('warning');
const warningTextEl = document.getElementById('warning-text');
const overlay = document.getElementById('overlay');

let width, height;
let particles = [];
let currentYear = 1950;
let targetYear = 2100;
let isRunning = false;
let lastTime = 0;
let yearProgress = 0;
const DURATION = 30000; // 30 seconds for 150 years

// Constants for visualization
const PARTICLE_RATIO = 15000; // 1 particle = 15,000 people
const PYRAMID_WIDTH_SCALE = 0.45;
const AGE_GROUPS_COUNT = 21;
const PYRAMID_HEIGHT_SCALE = 0.6;
const BLOOM_COLOR = '#00f2ff';
const DECAY_COLOR = '#ff0055';

class Particle {
    constructor(gender, ageGroupIndex) {
        this.gender = gender; // 0: male, 1: female
        this.ageGroupIndex = ageGroupIndex;
        this.reset();
        this.active = true;
        this.life = 1.0;
        this.decaying = false;
    }

    reset() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.tx = this.x;
        this.ty = this.y;
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = (Math.random() - 0.5) * 2;
        this.size = Math.random() * 2 + 0.5;
    }

    update(targetX, targetY, isDecayingYear) {
        if (this.decaying) {
            this.vy += 0.15; // gravity
            this.x += this.vx;
            this.y += this.vy;
            this.life -= 0.015;
            if (this.life <= 0) {
                this.active = false;
            }
            return;
        }

        // Smooth movement to target
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        this.x += dx * 0.08;
        this.y += dy * 0.08;

        // Add some noise/vibration
        this.x += (Math.random() - 0.5) * 0.8;
        this.y += (Math.random() - 0.5) * 0.8;
    }

    draw(ctx, camera) {
        if (!this.active) return;

        const alpha = this.life;
        const color = this.decaying ? DECAY_COLOR : BLOOM_COLOR;
        
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        
        const sx = (this.x - width / 2) * camera.zoom + width / 2 + camera.x;
        const sy = (this.y - height / 2) * camera.zoom + height / 2 + camera.y;

        ctx.fillRect(sx, sy, this.size, this.size);
    }

    startDecay() {
        this.decaying = true;
        this.vx = (Math.random() - 0.5) * 6;
        this.vy = (Math.random() - 3) * 3;
    }
}

let particlePool = {
    male: Array.from({ length: AGE_GROUPS_COUNT }, () => []),
    female: Array.from({ length: AGE_GROUPS_COUNT }, () => [])
};

function resize() {
    width = canvas.width = canvas.clientWidth;
    height = canvas.height = canvas.clientHeight;
}

window.addEventListener('resize', resize);
resize();

const camera = {
    x: 0,
    y: 0,
    zoom: 1,
    targetZoom: 1,
    time: 0
};

function updateHUD(metrics) {
    if (!metrics) return;
    agingRateEl.textContent = metrics.agingRate.toFixed(1) + '%';
    dependencyEl.textContent = metrics.dependencyRatio.toFixed(1) + '%';
    childRateEl.textContent = metrics.childRate.toFixed(1) + '%';
    totalPopEl.textContent = (metrics.total / 1000).toFixed(1) + 'M';
    yearEl.textContent = Math.floor(currentYear);

    // Pulse year
    if (Math.floor(currentYear) !== Math.floor(currentYear - 0.1)) {
        yearEl.style.transform = 'translate(-50%, -50%) scale(1.1)';
        setTimeout(() => {
            yearEl.style.transform = 'translate(-50%, -50%) scale(1)';
        }, 100);
    }

    // Warning
    if (metrics.agingRate > 35) {
        warningEl.style.display = 'block';
        warningTextEl.style.display = 'block';
    } else {
        warningEl.style.display = 'none';
        warningTextEl.style.display = 'none';
    }
}

function animate(time) {
    if (!isRunning) return;
    
    const deltaTime = time - lastTime;
    lastTime = time;

    // Update progress
    yearProgress += deltaTime / DURATION;
    if (yearProgress > 1) yearProgress = 1;
    currentYear = 1950 + yearProgress * (2100 - 1950);

    const data = POPULATION_DATA.getInterpolatedData(currentYear);
    const metrics = POPULATION_DATA.getMetrics(currentYear);
    updateHUD(metrics);

    // Camera work
    camera.time += 0.01;
    camera.x = Math.sin(camera.time * 0.5) * 5;
    camera.y = Math.cos(camera.time * 0.3) * 5;
    camera.zoom = 1 + Math.sin(camera.time * 0.2) * 0.03;

    // Clear with slight trail
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.globalAlpha = 1;
    ctx.fillRect(0, 0, width, height);

    const centerY = height * 0.85;
    const centerX = width / 2;
    const barHeight = (height * PYRAMID_HEIGHT_SCALE) / AGE_GROUPS_COUNT;
    const maxBarWidth = width * PYRAMID_WIDTH_SCALE;

    // Bloom effect (can be expensive, so we use it sparingly)
    ctx.shadowBlur = 4;
    ctx.shadowColor = BLOOM_COLOR;

    // Manage particles
    const isDecayingYear = currentYear > 2025;

    ['male', 'female'].forEach((gender, gIdx) => {
        data[gender].forEach((count, ageIdx) => {
            const targetCount = Math.floor(count * 1000 / PARTICLE_RATIO);
            const pool = particlePool[gender][ageIdx];

            // Add particles if needed
            while (pool.length < targetCount) {
                const p = new Particle(gIdx, ageIdx);
                if (pool.length > 0) {
                    p.x = pool[0].x;
                    p.y = pool[0].y;
                }
                pool.push(p);
            }

            // Remove particles if needed
            if (pool.length > targetCount) {
                const diff = pool.length - targetCount;
                for (let i = 0; i < diff; i++) {
                    const p = pool[pool.length - 1 - i];
                    if (isDecayingYear && !p.decaying) {
                        p.startDecay();
                    } else if (!isDecayingYear) {
                        pool.pop();
                    }
                }
            }

            // Update and draw
            const y = centerY - ageIdx * barHeight;
            const rowWidth = (count / 12000) * maxBarWidth; 
            
            for (let i = pool.length - 1; i >= 0; i--) {
                const p = pool[i];
                if (!p.active) {
                    pool.splice(i, 1);
                    continue;
                }

                if (!p.decaying) {
                    const tx = centerX + (gIdx === 0 ? -1 : 1) * Math.random() * rowWidth;
                    const ty = y - Math.random() * (barHeight * 0.8);
                    p.update(tx, ty, isDecayingYear);
                } else {
                    p.update();
                }
                p.draw(ctx, camera);
            }
        });
    });

    if (yearProgress < 1) {
        requestAnimationFrame(animate);
    } else {
        isRunning = false;
        showReplayButton();
    }
}

function showReplayButton() {
    const btn = document.createElement('button');
    btn.textContent = 'REPLAY ANALYSIS';
    btn.style.position = 'absolute';
    btn.style.top = '60%';
    btn.style.left = '50%';
    btn.style.transform = 'translate(-50%, -50%)';
    btn.style.zIndex = '1000';
    btn.onclick = () => {
        btn.remove();
        yearProgress = 0;
        currentYear = 1950;
        // Reset particles or just let them move back
        isRunning = true;
        lastTime = performance.now();
        requestAnimationFrame(animate);
    };
    document.getElementById('container').appendChild(btn);
}

overlay.addEventListener('click', () => {
    overlay.style.display = 'none';
    isRunning = true;
    lastTime = performance.now();
    requestAnimationFrame(animate);
});
