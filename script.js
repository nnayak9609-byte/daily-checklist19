/**
 * ELITE STUDY OS - CORE LOGIC
 * Features: 8-Day Auto-Rotation, Persistent Targets, History Archiving
 */

// 1. DATA CONFIGURATION
const shiftData = [
    { name: "Morning D1", color: "#3b82f6", tasks: [{n:"Office", h:3}, {n:"Study 1", h:3}, {n:"Study 2", h:1.5}] },
    { name: "Morning D2", color: "#3b82f6", tasks: [{n:"Office", h:3}, {n:"Study 1", h:3}, {n:"Study 2", h:1.5}] },
    { name: "Evening D3", color: "#f1c40f", tasks: [{n:"Study 1", h:2.5}, {n:"Study 2", h:3.5}, {n:"Office", h:3}] },
    { name: "Evening D4", color: "#f1c40f", tasks: [{n:"Study 1", h:2.5}, {n:"Study 2", h:3.5}, {n:"Office", h:3}] },
    { name: "Night 1st", color: "#a855f7", tasks: [{n:"Study 1", h:2.5}, {n:"Study 2", h:4.5}, {n:"Office", h:3}] },
    { name: "Night 2nd", color: "#a855f7", tasks: [{n:"Study 1", h:3}, {n:"Study 2", h:2.5}, {n:"Office", h:3}] },
    { name: "Off Day", color: "#94a3b8", tasks: [{n:"Study 1", h:3}, {n:"Study 2", h:2.5}] },
    { name: "General", color: "#22c55e", tasks: [{n:"Study 1", h:3}, {n:"Study 2", h:3.5}] }
];

// 2. INITIALIZATION
window.onload = () => {
    // Check if 8 days have passed since start
    checkAutomaticRotation();
    
    // Display current Rota and Date
    const curRota = localStorage.getItem('rota_num') || 1;
    document.getElementById('rota-display-title').innerText = `Rota ${curRota}: Active`;
    document.getElementById('date-display').innerText = new Date().toDateString();

    // Render all components
    renderUI();
    renderTargets();
    renderHistory();
    loadProgress();
};

// 3. AUTOMATIC 8-DAY ROTATION SYSTEM
function checkAutomaticRotation() {
    const startDateStr = localStorage.getItem('rota_start_date');
    const today = new Date();

    if (!startDateStr) {
        // If first time, set anchor to now
        localStorage.setItem('rota_start_date', today.toISOString());
        localStorage.setItem('rota_num', 1);
        return;
    }

    const startDate = new Date(startDateStr);
    const diffTime = Math.abs(today - startDate);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    // TRIGGER: If 8 full days (or more) have passed
    if (diffDays >= 8) {
        autoArchiveAndReset();
    }
}

function autoArchiveAndReset() {
    const total = document.getElementById('weekly-total').innerText;
    const currentNum = parseInt(localStorage.getItem('rota_num') || 1);
    const history = JSON.parse(localStorage.getItem('rota_history') || '[]');

    // 1. Snapshot current data to History
    history.push({ 
        rota: currentNum, 
        hours: total, 
        date: new Date().toLocaleDateString() + " (Auto)" 
    });
    
    // 2. Update Storage for New Cycle
    localStorage.setItem('rota_history', JSON.stringify(history));
    localStorage.setItem('rota_num', currentNum + 1);
    localStorage.setItem('rota_start_date', new Date().toISOString()); // Reset clock
    localStorage.removeItem('rota_progress'); // Clear checks
    
    // 3. Refresh UI
    location.reload();
}

// 4. NEXT DAY TARGETS (PERSISTENT)
window.addTarget = function() {
    const input = document.getElementById('target-input');
    const val = input.value.trim();
    if (!val) return;

    const targets = JSON.parse(localStorage.getItem('study_targets') || '[]');
    targets.push({ id: Date.now(), text: val, done: false });
    
    localStorage.setItem('study_targets', JSON.stringify(targets));
    input.value = '';
    renderTargets();
};

window.renderTargets = function() {
    const list = document.getElementById('target-list');
    const targets = JSON.parse(localStorage.getItem('study_targets') || '[]');
    
    list.innerHTML = targets.map(t => `
        <li class="target-item" style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
            <input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTarget(${t.id})">
            <span style="flex:1; ${t.done ? 'text-decoration:line-through; opacity:0.5' : ''}">${t.text}</span>
            <button onclick="deleteTarget(${t.id})" style="color:#ef4444; background:none; border:none; cursor:pointer;">✕</button>
        </li>
    `).join('');
};

window.toggleTarget = function(id) {
    let targets = JSON.parse(localStorage.getItem('study_targets'));
    targets = targets.map(t => t.id === id ? {...t, done: !t.done} : t);
    localStorage.setItem('study_targets', JSON.stringify(targets));
    renderTargets();
};

window.deleteTarget = function(id) {
    let targets = JSON.parse(localStorage.getItem('study_targets'));
    targets = targets.filter(t => t.id !== id);
    localStorage.setItem('study_targets', JSON.stringify(targets));
    renderTargets();
};

// 5. CHECKBOX PROGRESS & PERSISTENCE
window.saveProgress = function() {
    const checks = Array.from(document.querySelectorAll('.t-check')).map(c => c.checked);
    localStorage.setItem('rota_progress', JSON.stringify(checks));
    updateTotal();
};

function loadProgress() {
    const saved = JSON.parse(localStorage.getItem('rota_progress'));
    if (saved) {
        const checks = document.querySelectorAll('.t-check');
        saved.forEach((val, i) => { if(checks[i]) checks[i].checked = val; });
    }
    updateTotal();
}

window.updateTotal = function() {
    let total = 0;
    document.querySelectorAll('.t-check:checked').forEach(c => total += parseFloat(c.dataset.hrs));
    document.getElementById('weekly-total').innerText = total.toFixed(1);
    // Silent save on every check
    const checks = Array.from(document.querySelectorAll('.t-check')).map(c => c.checked);
    localStorage.setItem('rota_progress', JSON.stringify(checks));
};

// 6. UI RENDERING
function renderUI() {
    const container = document.getElementById('schedule-container');
    container.innerHTML = shiftData.map((s, idx) => `
        <div class="card" style="border-left-color: ${s.color}">
            <strong style="color:${s.color}">${s.name}</strong>
            ${s.tasks.map(t => `
                <div class="shift-row">
                    <span>${t.n} (${t.h}h)</span>
                    <input type="checkbox" class="t-check" data-hrs="${t.h}" onchange="updateTotal()">
                </div>
            `).join('')}
        </div>
    `).join('');
}

function renderHistory() {
    const history = JSON.parse(localStorage.getItem('rota_history') || '[]');
    const historyDiv = document.getElementById('history-list');
    if(history.length === 0) {
        historyDiv.innerHTML = '<p style="opacity:0.5">No archives yet.</p>';
        return;
    }
    historyDiv.innerHTML = history.reverse().map(h => `
        <div class="history-item">
            <span>Rota ${h.rota}</span>
            <span style="color:#22c55e; font-weight:bold;">${h.hours} hrs</span>
            <span style="font-size:0.8em;">${h.date}</span>
        </div>
    `).join('');
}