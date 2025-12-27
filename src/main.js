import './style.css'

const DB_PROJ = 'aylla_projects_v1';
const DB_STOCK = 'aylla_inventory_v1';

let projects = JSON.parse(localStorage.getItem(DB_PROJ)) || [];
let inventory = JSON.parse(localStorage.getItem(DB_STOCK)) || [];

let currentDraft = resetDraft();
let selectedStockItem = null;

// Expose functions to global scope for HTML onclick handlers
window.showDashboard = showDashboard;
window.startNewProject = startNewProject;
window.showInventory = showInventory;
window.exportData = exportData;
window.importData = importData;
window.filterInventory = filterInventory;
window.openModal = openModal;
window.closeModal = closeModal;
window.saveToInventory = saveToInventory;
window.setStockType = setStockType;
window.deleteStockItem = deleteStockItem;
window.openStockSelector = openStockSelector;
window.filterStockSelector = filterStockSelector;
window.selectStockItemForCalc = selectStockItemForCalc;
window.toggleWeightMode = toggleWeightMode;
window.confirmStockItem = confirmStockItem;
window.goToStep = goToStep;
window.adjustTime = adjustTime;
window.calculateFinal = calculateFinal;
window.saveAndFinish = saveAndFinish;
window.removeMaterial = removeMaterial;
window.renderProjects = renderProjects;
window.deleteProject = deleteProject;
window.openStockSelector = openStockSelector;
window.openModal = openModal;
window.addManualYarn = addManualYarn;
window.addSimpleItem = addSimpleItem;
window.applyRate = applyRate;

function init() {
    showDashboard();
    ['calcSalary', 'calcHours', 'calcDays'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', calculateModalRate);
    });
    const elStart = document.getElementById('calcWeightStart');
    if (elStart) elStart.addEventListener('input', updateDiffCalc);

    const elEnd = document.getElementById('calcWeightEnd');
    if (elEnd) elEnd.addEventListener('input', updateDiffCalc);

    const elUsed = document.getElementById('calcWeightUsed');
    if (elUsed) elUsed.addEventListener('input', updateDirectCalc);

    const elQty = document.getElementById('calcQtyUsed');
    if (elQty) elQty.addEventListener('input', updateUnitCalc);

    const search = document.getElementById('projectSearch');
    if (search) search.addEventListener('input', renderProjects);

    const imp = document.getElementById('importFile');
    if (imp) imp.addEventListener('change', (e) => importData(e.target));

    const stockSearch = document.querySelector('input[placeholder="Filtrar estoque..."]');
    if (stockSearch) stockSearch.addEventListener('input', (e) => filterStockSelector(e.target.value));
}

// --- UX HELPERS ---
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    const icon = type === 'success' ? '<i class="ph-bold ph-check-circle text-green-500 text-lg"></i>' : '<i class="ph-bold ph-warning-circle text-red-500 text-lg"></i>';
    toast.innerHTML = `${icon} <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-20px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function showDashboard() {
    hideAllViews();
    document.getElementById('dashboardView').classList.remove('hidden');
    document.getElementById('homeBtn').classList.add('hidden');
    renderProjects();
}

function showInventory() {
    hideAllViews();
    document.getElementById('inventoryView').classList.remove('hidden');
    document.getElementById('homeBtn').classList.remove('hidden');
    renderInventory('all');
}

function hideAllViews() {
    document.getElementById('dashboardView').classList.add('hidden');
    document.getElementById('inventoryView').classList.add('hidden');
    document.getElementById('wizardView').classList.add('hidden');
}

// --- BACKUP & RESTORE SYSTEM ---
function exportData() {
    const data = { projects, inventory, version: 'v9', date: new Date().toISOString() };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `Backup_Aylla_${new Date().toLocaleDateString().replace(/\//g, '-')}.json`);
    dlAnchorElem.click();
    showToast("Backup baixado com sucesso!");
}

function importData(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const data = JSON.parse(e.target.result);
            if (data.projects && data.inventory) {
                if (confirm(`Restaurar backup de ${new Date(data.date).toLocaleDateString()}? Isso substituirá os dados atuais.`)) {
                    projects = data.projects;
                    inventory = data.inventory;
                    localStorage.setItem(DB_PROJ, JSON.stringify(projects));
                    localStorage.setItem(DB_STOCK, JSON.stringify(inventory));
                    showToast("Dados restaurados com sucesso!");
                    renderProjects();
                }
            } else {
                alert("Arquivo de backup inválido.");
            }
        } catch (err) { alert("Erro ao ler arquivo."); }
    };
    reader.readAsText(file);
}

// --- INVENTORY LOGIC ---
function setStockType(type) {
    document.getElementById('stockType').value = type;
    const btnW = document.getElementById('typeWeight');
    const btnU = document.getElementById('typeUnit');
    const label = document.getElementById('stockAmountLabel');
    if (type === 'weight') {
        btnW.className = "flex-1 py-2 bg-[#E6A57E] text-white rounded-lg text-xs font-bold transition";
        btnU.className = "flex-1 py-2 bg-gray-100 text-gray-500 rounded-lg text-xs font-bold transition";
        label.innerText = "Peso Total (g)";
    } else {
        btnU.className = "flex-1 py-2 bg-[#E6A57E] text-white rounded-lg text-xs font-bold transition";
        btnW.className = "flex-1 py-2 bg-gray-100 text-gray-500 rounded-lg text-xs font-bold transition";
        label.innerText = "Qtd. Unidades";
    }
}

function saveToInventory() {
    const name = document.getElementById('stockName').value;
    const type = document.getElementById('stockType').value;
    const price = parseFloat(document.getElementById('stockPrice').value);
    const amount = parseFloat(document.getElementById('stockAmount').value);
    const color = document.getElementById('stockColor').value;

    if (!name || !price || !amount) { alert('Preencha tudo!'); return; }

    const item = { id: Date.now(), name, type, price, amount, unitPrice: price / amount, color };
    inventory.push(item);
    localStorage.setItem(DB_STOCK, JSON.stringify(inventory));
    closeModal('addStockModal');
    document.getElementById('stockName').value = '';
    document.getElementById('stockPrice').value = '';
    document.getElementById('stockAmount').value = '';
    showToast("Item adicionado ao estoque!");
    renderInventory('all');
}

function renderInventory(filter) {
    const list = document.getElementById('inventoryList');
    list.innerHTML = '';

    // Visual feedback for tabs
    document.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.remove('bg-[#E6A57E]', 'text-white');
        b.classList.add('bg-gray-100', 'text-gray-500');
    });
    const filterBtn = document.getElementById(`filter-${filter}`);
    if (filterBtn) {
        filterBtn.classList.remove('bg-gray-100', 'text-gray-500');
        filterBtn.classList.add('bg-[#E6A57E]', 'text-white');
    }

    const filtered = inventory.filter(i => filter === 'all' || i.type === filter);
    if (filtered.length === 0) { list.innerHTML = '<div class="text-center text-gray-400 text-sm mt-8">Vazio nesta categoria.</div>'; return; }

    filtered.forEach(item => {
        const isWeight = item.type === 'weight';
        const unitLabel = isWeight ? 'g' : 'un';
        const colorDot = item.color ? `<div class="w-4 h-4 rounded-full border border-gray-200" style="background-color: ${item.color}"></div>` : '';

        const div = document.createElement('div');
        div.className = 'bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex justify-between items-center';
        div.innerHTML = `
            <div class="flex items-center gap-3">
                ${colorDot}
                <div>
                    <h4 class="font-bold text-gray-700 text-sm">${item.name}</h4>
                    <p class="text-xs text-gray-400">${item.amount.toFixed(isWeight ? 0 : 0)}${unitLabel} restam</p>
                </div>
            </div>
            <button onclick="deleteStockItem(${item.id})" class="text-gray-300 hover:text-red-400"><i class="ph-bold ph-trash"></i></button>
        `;
        list.appendChild(div);
    });
}
function filterInventory(type) { renderInventory(type); }
function deleteStockItem(id) {
    if (confirm('Remover do estoque?')) {
        inventory = inventory.filter(i => i.id !== id);
        localStorage.setItem(DB_STOCK, JSON.stringify(inventory));
        showToast("Item removido.");
        renderInventory('all');
    }
}

// --- CALCULATOR STOCK INTEGRATION ---
function openStockSelector() {
    filterStockSelector(''); // load all
    openModal('stockSelectorModal');
}

function filterStockSelector(query) {
    const list = document.getElementById('stockSelectorList');
    if (!list) return;
    list.innerHTML = '';
    const filtered = inventory.filter(i => i.name.toLowerCase().includes(query.toLowerCase()));

    if (filtered.length === 0) { list.innerHTML = '<div class="text-center p-4 text-gray-500">Nenhum item encontrado.</div>'; return; }

    filtered.forEach(item => {
        const isWeight = item.type === 'weight';
        const colorDot = item.color ? `<div class="w-3 h-3 rounded-full border border-gray-200" style="background-color: ${item.color}"></div>` : '';
        const div = document.createElement('button');
        div.className = 'w-full text-left bg-gray-50 p-3 rounded-xl border border-gray-100 hover:bg-[#FFF8F3] hover:border-[#E6A57E] transition mb-2 flex justify-between items-center';
        div.onclick = () => selectStockItemForCalc(item);
        div.innerHTML = `
            <div class="flex items-center gap-2">${colorDot} <span class="font-bold text-gray-700 text-sm">${item.name}</span></div>
            <span class="text-xs text-gray-400 bg-white px-2 py-1 rounded border">${item.amount}${isWeight ? 'g' : 'un'}</span>
        `;
        list.appendChild(div);
    });
}

function selectStockItemForCalc(item) {
    selectedStockItem = item;
    closeModal('stockSelectorModal');
    document.getElementById('calcItemName').innerText = item.name;
    if (item.color) {
        document.getElementById('calcItemColor').style.backgroundColor = item.color;
        document.getElementById('calcItemColor').classList.remove('hidden');
    } else {
        document.getElementById('calcItemColor').classList.add('hidden');
    }

    const unit = item.type === 'weight' ? 'g' : 'un';
    document.getElementById('calcItemDetails').innerText = `Estoque: ${item.amount}${unit}`;
    document.getElementById('calcFinalCost').innerText = 'R$ 0,00';
    document.getElementById('calcWeightUsed').value = '';
    document.getElementById('calcWeightStart').value = item.amount;
    document.getElementById('calcWeightEnd').value = '';
    document.getElementById('calcQtyUsed').value = '';

    if (item.type === 'weight') {
        document.getElementById('weightLogic').classList.remove('hidden');
        document.getElementById('unitLogic').classList.add('hidden');
        toggleWeightMode('used');
    } else {
        document.getElementById('weightLogic').classList.add('hidden');
        document.getElementById('unitLogic').classList.remove('hidden');
    }
    openModal('stockCalcModal');
}

function toggleWeightMode(mode) {
    if (mode === 'used') {
        document.getElementById('btnModeUsed').className = "flex-1 py-1 text-xs font-bold rounded bg-white shadow text-[#E6A57E]";
        document.getElementById('btnModeDiff').className = "flex-1 py-1 text-xs font-bold rounded text-gray-500";
        document.getElementById('inputUsedContainer').classList.remove('hidden');
        document.getElementById('inputDiffContainer').classList.add('hidden');
    } else {
        document.getElementById('btnModeDiff').className = "flex-1 py-1 text-xs font-bold rounded bg-white shadow text-[#E6A57E]";
        document.getElementById('btnModeUsed').className = "flex-1 py-1 text-xs font-bold rounded text-gray-500";
        document.getElementById('inputUsedContainer').classList.add('hidden');
        document.getElementById('inputDiffContainer').classList.remove('hidden');
    }
}

function updateDirectCalc() {
    const used = parseFloat(document.getElementById('calcWeightUsed').value) || 0;
    const cost = used * selectedStockItem.unitPrice;
    document.getElementById('calcFinalCost').innerText = `R$ ${cost.toFixed(2)}`;
}
function updateDiffCalc() {
    const start = parseFloat(document.getElementById('calcWeightStart').value) || 0;
    const end = parseFloat(document.getElementById('calcWeightEnd').value) || 0;
    let used = start - end;
    if (used < 0) used = 0;
    document.getElementById('diffResult').innerText = `Usado: ${used}g`;
    const cost = used * selectedStockItem.unitPrice;
    document.getElementById('calcFinalCost').innerText = `R$ ${cost.toFixed(2)}`;
}
function updateUnitCalc() {
    const qty = parseFloat(document.getElementById('calcQtyUsed').value) || 0;
    const cost = qty * selectedStockItem.unitPrice;
    document.getElementById('calcFinalCost').innerText = `R$ ${cost.toFixed(2)}`;
}

function confirmStockItem() {
    if (!selectedStockItem) return;
    let usedAmount = 0;
    let label = "";

    if (selectedStockItem.type === 'weight') {
        if (!document.getElementById('inputUsedContainer').classList.contains('hidden')) {
            usedAmount = parseFloat(document.getElementById('calcWeightUsed').value) || 0;
        } else {
            const start = parseFloat(document.getElementById('calcWeightStart').value) || 0;
            const end = parseFloat(document.getElementById('calcWeightEnd').value) || 0;
            usedAmount = start - end;
        }
        label = `${selectedStockItem.name} (${usedAmount}g)`;
    } else {
        usedAmount = parseFloat(document.getElementById('calcQtyUsed').value) || 0;
        label = `${selectedStockItem.name} (${usedAmount}un)`;
    }

    if (usedAmount <= 0) { alert('Valor inválido'); return; }
    const finalCost = usedAmount * selectedStockItem.unitPrice;

    // Push with stock metadata
    currentDraft.materials.push({
        name: label,
        cost: finalCost,
        stockId: selectedStockItem.id,
        usedAmount: usedAmount,
        stockDeducted: false,
        color: selectedStockItem.color
    });

    renderMaterialList();
    closeModal('stockCalcModal');
}

// --- CORE & SAVE LOGIC ---
function startNewProject() {
    currentDraft = resetDraft();
    hideAllViews();
    document.getElementById('wizardView').classList.remove('hidden');
    document.getElementById('homeBtn').classList.remove('hidden');
    goToStep(1);
}

function goToStep(step) {
    if (step === 2 && !currentDraft.name) currentDraft.name = document.getElementById('projectName').value || "Sem Nome";
    [1, 2, 3, 4].forEach(s => {
        const el = document.getElementById(`step${s}`);
        const ind = document.getElementById(`step${s}-ind`);
        if (s === step) {
            el.classList.remove('hidden'); ind.classList.add('step-active'); ind.classList.remove('step-inactive');
        } else {
            el.classList.add('hidden');
            if (s < step) {
                ind.className = "w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-sm bg-green-100 text-green-600 border-green-200 cursor-pointer transition";
                ind.innerHTML = '<i class="ph-bold ph-check"></i>';
            } else {
                ind.className = "w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-sm bg-white step-inactive transition"; ind.innerText = s;
            }
        }
    });
    if (step === 4) calculateFinal();
}

function calculateFinal() {
    const mat = currentDraft.materials.reduce((a, b) => a + b.cost, 0);
    const rate = parseFloat(document.getElementById('hourlyRate').value) || 0;
    const hours = parseFloat(document.getElementById('hoursSpent').value) || 0;
    const margin = parseFloat(document.getElementById('profitMargin').value) || 0;
    const lab = rate * hours;
    const cost = mat + lab;
    const profit = cost * (margin / 100);
    const final = cost + profit;
    currentDraft.hourlyRate = rate; currentDraft.hoursSpent = hours; currentDraft.profitMargin = margin; currentDraft.finalPrice = final;

    document.getElementById('marginDisplay').innerText = margin + '%';
    document.getElementById('finalPriceDisplay').innerText = 'R$ ' + final.toFixed(2);
    document.getElementById('summMat').innerText = 'R$ ' + mat.toFixed(2);
    document.getElementById('summaryLaborTime').innerText = `${hours}h x R$ ${rate.toFixed(2)}/h`;
    document.getElementById('summLab').innerText = 'R$ ' + lab.toFixed(2);
    document.getElementById('summProf').innerText = 'R$ ' + profit.toFixed(2);

    const summaryList = document.getElementById('summaryMaterialList');
    summaryList.innerHTML = '';
    if (currentDraft.materials.length === 0) summaryList.innerHTML = '<li class="text-[10px] italic text-gray-400">Nenhum</li>';
    else {
        currentDraft.materials.forEach(m => {
            const li = document.createElement('li');
            li.className = "flex justify-between items-center";
            let badge = "";
            let dot = m.color ? `<div class="w-2 h-2 rounded-full inline-block mr-1" style="background-color: ${m.color}"></div>` : '';
            if (m.stockDeducted) badge = '<span class="text-[9px] bg-green-50 text-green-600 border border-green-200 px-1 rounded ml-1">BAIXADO</span>';
            li.innerHTML = `<span>${dot}${m.name}${badge}</span> <span>R$ ${m.cost.toFixed(2)}</span>`;
            summaryList.appendChild(li);
        });
    }
}

function saveAndFinish() {
    if (!currentDraft.id) currentDraft.id = Date.now();

    let stockUpdated = false;
    currentDraft.materials.forEach(mat => {
        if (mat.stockId && !mat.stockDeducted) {
            const stockItem = inventory.find(i => i.id === mat.stockId);
            if (stockItem) {
                stockItem.amount -= mat.usedAmount;
                if (stockItem.amount < 0) stockItem.amount = 0;
                mat.stockDeducted = true;
                stockUpdated = true;
            }
        }
    });

    if (stockUpdated) {
        localStorage.setItem(DB_STOCK, JSON.stringify(inventory));
    }

    const idx = projects.findIndex(p => p.id === currentDraft.id);
    if (idx >= 0) projects[idx] = currentDraft;
    else projects.push(currentDraft);

    localStorage.setItem(DB_PROJ, JSON.stringify(projects));
    showToast('Projeto Salvo e Estoque Atualizado!');
    showDashboard();
}

// --- RENDER HELPERS ---
function renderMaterialList() {
    const list = document.getElementById('materialList'); list.innerHTML = '';
    let total = 0;
    currentDraft.materials.forEach((m, idx) => {
        total += m.cost;
        const dot = m.color ? `<div class="w-3 h-3 rounded-full mr-2" style="background-color: ${m.color}"></div>` : '';
        const row = document.createElement('div');
        row.className = "flex justify-between items-center text-sm border-b border-gray-100 pb-2";
        row.innerHTML = `<div class="flex items-center text-gray-600">${dot} ${m.name}</div><div class="flex items-center gap-2"><span class="font-bold">R$ ${m.cost.toFixed(2)}</span><button onclick="removeMaterial(${idx})" class="text-red-400"><i class="ph-bold ph-minus-circle"></i></button></div>`;
        list.appendChild(row);
    });
    document.getElementById('totalMatDisplay').innerText = `R$ ${total.toFixed(2)}`;
}
function removeMaterial(idx) { currentDraft.materials.splice(idx, 1); renderMaterialList(); }
function adjustTime(val) { let h = parseFloat(document.getElementById('hoursSpent').value) || 0; h += val; if (h < 0.5) h = 0.5; document.getElementById('hoursSpent').value = h; }

function renderProjects() {
    const list = document.getElementById('projectsList');
    list.innerHTML = '';
    const query = document.getElementById('projectSearch')?.value.toLowerCase() || '';
    const filtered = projects.filter(p => p.name.toLowerCase().includes(query));

    if (filtered.length === 0) { list.innerHTML = '<div class="text-center text-gray-400 mt-10 italic">Nenhum projeto encontrado.</div>'; return; }

    filtered.slice().reverse().forEach(p => {
        const el = document.createElement('div');
        el.className = 'bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center hover:border-[#E6A57E] cursor-pointer group transition transform hover:-translate-y-1';
        el.onclick = (e) => { if (!e.target.closest('.del-btn')) editProject(p.id); };
        el.innerHTML = `<div><h3 class="font-bold text-gray-700 group-hover:text-[#E6A57E]">${p.name}</h3><p class="text-xs text-gray-400">R$ ${p.finalPrice.toFixed(2)}</p></div><div class="flex items-center gap-3"><button onclick="deleteProject(${p.id})" class="del-btn text-gray-300 hover:text-red-400 p-2"><i class="ph-bold ph-trash"></i></button></div>`;
        list.appendChild(el);
    });
}
function editProject(id) {
    const p = projects.find(i => i.id === id); currentDraft = JSON.parse(JSON.stringify(p));
    document.getElementById('projectName').value = currentDraft.name;
    document.getElementById('hourlyRate').value = currentDraft.hourlyRate;
    document.getElementById('hoursSpent').value = currentDraft.hoursSpent;
    document.getElementById('profitMargin').value = currentDraft.profitMargin;
    hideAllViews(); document.getElementById('wizardView').classList.remove('hidden'); renderMaterialList(); goToStep(4);
}
function deleteProject(id) { if (confirm('Apagar projeto?')) { projects = projects.filter(p => p.id !== id); localStorage.setItem(DB_PROJ, JSON.stringify(projects)); showToast("Projeto removido."); renderProjects(); } }

function addManualYarn() {
    const name = document.getElementById('manualYarnName').value || 'Fio'; const price = parseFloat(document.getElementById('manualYarnPrice').value); const total = parseFloat(document.getElementById('manualYarnTotal').value); const used = parseFloat(document.getElementById('manualYarnUsed').value);
    if (price && total && used) { const cost = (price / total) * used; currentDraft.materials.push({ name: `${name} (${used}g)`, cost }); renderMaterialList(); closeModal('yarnModal'); }
}
function addSimpleItem() {
    const name = document.getElementById('simpleName').value || 'Item'; const cost = parseFloat(document.getElementById('simpleCost').value);
    if (cost) { currentDraft.materials.push({ name, cost }); renderMaterialList(); closeModal('simpleItemModal'); }
}

// Helpers
function resetDraft() { return { id: null, name: '', materials: [], hourlyRate: 15, hoursSpent: 1, profitMargin: 50, finalPrice: 0 }; }
function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function calculateModalRate() { const s = parseFloat(document.getElementById('calcSalary').value) || 0; const h = parseFloat(document.getElementById('calcHours').value) || 0; const d = parseFloat(document.getElementById('calcDays').value) || 0; if (s && h && d) document.getElementById('rateResult').innerText = 'R$ ' + (s / (h * d)).toFixed(2); }
function applyRate() { const txt = document.getElementById('rateResult').innerText.replace('R$ ', ''); if (parseFloat(txt) > 0) { document.getElementById('hourlyRate').value = txt; closeModal('rateModal'); } }

// Start init on load
document.addEventListener('DOMContentLoaded', init);
