// WEALTHFLOW APPLICATION CORE ENGINE

// =========================================================================
// 1. DATABASE CONFIGURATION (Supabase)
// Replace these with your actual credentials from your Supabase Dashboard -> Settings -> API
// If left as default, the app will automatically run in local mockup mode.
// =========================================================================
const SUPABASE_CONFIG = {
    URL: "https://hnlltzxngrisfaouoewz.supabase.co",
    ANON_KEY: "sb_publishable_NkvQkCvOF1YoIIP-AYvM2w_qkCZUsEO"
};

// Application State
let appState = {
    isSupabaseActive: false,
    supabaseClient: null,
    user: null,             // Logged in user info
    isPro: false,           // Premium subscriber status
    transactions: [],       // Current financial records
    currentTab: 'dashboard'
};

// Category mapping per transaction type
const CATEGORIES = {
    income: ['Salary', 'Freelance', 'Investments', 'Grants', 'Gifts', 'Others'],
    expense: ['Food & Dining', 'Utilities & Bills', 'Rent & Housing', 'Transport', 'Shopping', 'Entertainment', 'Healthcare', 'Others']
};

// Global Chart References
let netWorthChartInstance = null;
let categoryChartInstance = null;

// Initialize Application on Page Load
document.addEventListener("DOMContentLoaded", () => {
    initSupabase();
    setupEventListeners();
    updateCategoryDropdowns('income'); // default
    
    // Check url queries (for payment redirections)
    checkUrlParameters();
    
    // If not using Supabase, boot in Local storage Mock Mode
    if (!appState.isSupabaseActive) {
        console.warn("WealthFlow: Supabase credentials missing. Operating in offline Local Storage Mock Mode.");
        bootLocalMockMode();
    }
});

// =========================================================================
// 2. DATABASE INTEGRATION (Supabase)
// =========================================================================
function initSupabase() {
    const isConfigured = 
        SUPABASE_CONFIG.URL !== "YOUR_SUPABASE_PROJECT_URL" && 
        SUPABASE_CONFIG.ANON_KEY !== "YOUR_SUPABASE_ANON_KEY" &&
        SUPABASE_CONFIG.URL.trim() !== "" &&
        SUPABASE_CONFIG.ANON_KEY.trim() !== "";

    if (isConfigured && typeof supabase !== 'undefined') {
        try {
            appState.supabaseClient = supabase.createClient(SUPABASE_CONFIG.URL, SUPABASE_CONFIG.ANON_KEY);
            appState.isSupabaseActive = true;
            console.log("WealthFlow: Supabase Client initialized successfully.");
            
            // Check active session
            checkActiveSession();
        } catch (e) {
            console.error("WealthFlow: Failed to initialize Supabase client:", e);
            appState.isSupabaseActive = false;
        }
    }
}

// Check if user is already logged in
async function checkActiveSession() {
    if (!appState.isSupabaseActive) return;
    
    const { data: { session }, error } = await appState.supabaseClient.auth.getSession();
    if (error) {
        console.error("Session check error:", error);
        return;
    }
    
    if (session && session.user) {
        handleUserLogin(session.user);
    } else {
        showAuthPanel(true);
    }
}

// Log In / Sign Up handler
async function handleUserLogin(userObj) {
    appState.user = userObj;
    document.getElementById('user-email-display').textContent = userObj.email;
    
    // 1. Fetch User Profile (Subscription Pro status)
    await fetchUserProfile();
    
    // 2. Fetch User Financial Records
    await fetchTransactions();
    
    // Hide auth panels, show main dashboard
    showAuthPanel(false);
    
    // Render and style icons
    lucide.createIcons();
}

// Fetch Profile from Supabase
async function fetchUserProfile() {
    if (!appState.isSupabaseActive) return;
    
    try {
        const { data, error } = await appState.supabaseClient
            .from('profiles')
            .select('is_pro')
            .eq('id', appState.user.id)
            .single();
            
        if (error) {
            console.error("Error fetching profile:", error);
            return;
        }
        
        if (data) {
            setProStatus(data.is_pro);
        }
    } catch (err) {
        console.error("Profile query error:", err);
    }
}

// Fetch Transactions from Supabase
async function fetchTransactions() {
    if (!appState.isSupabaseActive) return;
    
    try {
        const { data, error } = await appState.supabaseClient
            .from('transactions')
            .select('*')
            .order('date', { ascending: false });
            
        if (error) {
            console.error("Error loading transactions:", error);
            return;
        }
        
        appState.transactions = data || [];
        updateFinancialMetrics();
    } catch (err) {
        console.error("Transactions loading error:", err);
    }
}

// =========================================================================
// 3. OFFLINE FALLBACK ENGINE (Local Storage Mock Mode)
// =========================================================================
function bootLocalMockMode() {
    // Check if mock user session exists
    const mockUser = localStorage.getItem('wf_mock_user');
    const mockPro = localStorage.getItem('wf_mock_pro') === 'true';
    
    if (mockUser) {
        appState.user = { email: mockUser, id: 'mock-user-uuid-12345' };
        document.getElementById('user-email-display').textContent = mockUser;
        setProStatus(mockPro);
        
        // Load offline records
        const localTxs = localStorage.getItem('wf_mock_transactions');
        appState.transactions = localTxs ? JSON.parse(localTxs) : getSampleTransactions();
        
        showAuthPanel(false);
        updateFinancialMetrics();
    } else {
        showAuthPanel(true);
    }
    lucide.createIcons();
}

function getSampleTransactions() {
    return [
        { id: '1', description: 'Web Project Freelance', amount: 3500.00, type: 'income', category: 'Freelance', date: '2026-06-15' },
        { id: '2', description: 'Apartment Monthly Rent', amount: 1200.00, type: 'expense', category: 'Rent & Housing', date: '2026-06-01' },
        { id: '3', description: 'Grocery Market Shopping', amount: 340.50, type: 'expense', category: 'Food & Dining', date: '2026-06-18' },
        { id: '4', description: 'Tenaga Nasional Electricity bill', amount: 185.20, type: 'expense', category: 'Utilities & Bills', date: '2026-06-20' },
        { id: '5', description: 'Grab Car commute', amount: 32.00, type: 'expense', category: 'Transport', date: '2026-06-22' }
    ];
}

// =========================================================================
// 4. BUSINESS LOGIC & MATH ENGINE
// =========================================================================
function updateFinancialMetrics() {
    let incomeSum = 0;
    let expenseSum = 0;
    
    appState.transactions.forEach(t => {
        const amt = parseFloat(t.amount);
        if (t.type === 'income') {
            incomeSum += amt;
        } else {
            expenseSum += amt;
        }
    });
    
    const netWorthVal = incomeSum - expenseSum;
    
    // Update Text DOM
    document.getElementById('net-worth-val').textContent = formatMYR(netWorthVal);
    document.getElementById('income-val').textContent = formatMYR(incomeSum);
    document.getElementById('expenses-val').textContent = formatMYR(expenseSum);
    
    // Update Stats indicators
    const incCount = appState.transactions.filter(t => t.type === 'income').length;
    const expCount = appState.transactions.filter(t => t.type === 'expense').length;
    document.getElementById('income-count').textContent = `${incCount} items added`;
    document.getElementById('expenses-count').textContent = `${expCount} items added`;

    // Render Recent Transaction List rows
    renderTransactionList();
    
    // Update Savings Goals Progress
    updateSavingsGoals(netWorthVal);
    
    // Update dynamic graphs
    renderLineChart();
    renderDonutChart();
    
    // Update AI Insights if Pro
    if (appState.isPro) {
        generateAIInsights(netWorthVal, incomeSum, expenseSum);
    }
}

function formatMYR(amount) {
    return new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' }).format(amount);
}

function updateCategoryDropdowns(type) {
    const dropdown = document.getElementById('tx-category');
    dropdown.innerHTML = '';
    
    CATEGORIES[type].forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        dropdown.appendChild(opt);
    });
}

function updateSavingsGoals(currentSavings) {
    // Goal 1: Emergency Fund (RM 10,000)
    const goal1Target = 10000;
    const goal1Current = Math.min(Math.max(0, currentSavings), goal1Target);
    const goal1Percent = Math.round((goal1Current / goal1Target) * 100);
    document.getElementById('goal-1-progress').textContent = `${formatMYR(goal1Current)} / ${formatMYR(goal1Target)}`;
    document.getElementById('goal-1-bar').style.width = `${goal1Percent}%`;

    // Goal 2: Tech Upgrade (RM 5,000)
    // Starts counting after Emergency Fund is 50% funded
    const goal2Target = 5000;
    const goal2Current = Math.min(Math.max(0, currentSavings - 5000), goal2Target);
    const goal2Percent = Math.round((goal2Current / goal2Target) * 100);
    document.getElementById('goal-2-progress').textContent = `${formatMYR(goal2Current)} / ${formatMYR(goal2Target)}`;
    document.getElementById('goal-2-bar').style.width = `${goal2Percent}%`;

    // Goal 3: Travel (RM 3,000)
    // Starts counting after Tech Fund is 50% funded
    const goal3Target = 3000;
    const goal3Current = Math.min(Math.max(0, currentSavings - 7500), goal3Target);
    const goal3Percent = Math.round((goal3Current / goal3Target) * 100);
    document.getElementById('goal-3-progress').textContent = `${formatMYR(goal3Current)} / ${formatMYR(goal3Target)}`;
    document.getElementById('goal-3-bar').style.width = `${goal3Percent}%`;
}

// =========================================================================
// 5. CHART RENDER ENGINE (Chart.js)
// =========================================================================
function renderLineChart() {
    const ctx = document.getElementById('netWorthChart').getContext('2d');
    
    // Sort transactions oldest to newest for chronological balance accumulation
    const sortedTxs = [...appState.transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    let labels = [];
    let dataPoints = [];
    let runningBalance = 0;
    
    // Add baseline
    labels.push('Start');
    dataPoints.push(0);
    
    sortedTxs.forEach(t => {
        const amt = parseFloat(t.amount);
        if (t.type === 'income') {
            runningBalance += amt;
        } else {
            runningBalance -= amt;
        }
        
        // format date string
        const dateObj = new Date(t.date);
        const dateStr = dateObj.toLocaleDateString('en-MY', { month: 'short', day: 'numeric' });
        
        labels.push(dateStr);
        dataPoints.push(runningBalance);
    });

    if (netWorthChartInstance) {
        netWorthChartInstance.destroy();
    }

    // Modern Neon Line Styling
    netWorthChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Cumulative Net Worth (RM)',
                data: dataPoints,
                borderColor: '#8b5cf6',
                borderWidth: 3,
                backgroundColor: 'rgba(139, 92, 246, 0.05)',
                fill: true,
                tension: 0.35,
                pointBackgroundColor: '#8b5cf6',
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#9ca3af' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#9ca3af' }
                }
            }
        }
    });
}

function renderDonutChart() {
    const ctx = document.getElementById('expenseCategoryChart').getContext('2d');
    
    // Group expense category sums
    let categoryData = {};
    appState.transactions.filter(t => t.type === 'expense').forEach(t => {
        if (!categoryData[t.category]) {
            categoryData[t.category] = 0;
        }
        categoryData[t.category] += parseFloat(t.amount);
    });
    
    const labels = Object.keys(categoryData);
    const dataPoints = Object.values(categoryData);
    
    if (categoryChartInstance) {
        categoryChartInstance.destroy();
    }

    if (labels.length === 0) {
        // Draw empty indicator
        categoryChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['No Expenses'],
                datasets: [{
                    data: [100],
                    backgroundColor: ['rgba(255, 255, 255, 0.05)'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
            }
        });
        return;
    }

    categoryChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: dataPoints,
                backgroundColor: [
                    '#f43f5e', // Rose
                    '#3b82f6', // Blue
                    '#fbbf24', // Amber
                    '#10b981', // Emerald
                    '#ec4899', // Pink
                    '#8b5cf6', // Violet
                    '#f97316', // Orange
                    '#9ca3af'  // Gray
                ],
                borderWidth: 1,
                borderColor: '#0d162a'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: '#f3f4f6', font: { size: 10 } }
                }
            },
            cutout: '65%'
        }
    });
}

// Render the scrolling transaction records table
function renderTransactionList() {
    const container = document.getElementById('transactions-list');
    container.innerHTML = '';
    
    if (appState.transactions.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="activity"></i>
                <p>No transactions registered yet.</p>
            </div>`;
        lucide.createIcons();
        return;
    }
    
    appState.transactions.forEach(t => {
        const row = document.createElement('div');
        row.className = 'tx-row';
        
        const isInc = t.type === 'income';
        const symbol = isInc ? '+' : '-';
        const colorClass = isInc ? 'text-emerald' : 'text-rose';
        const iconClass = isInc ? 'icon-tx-inc' : 'icon-tx-exp';
        const iconName = isInc ? 'arrow-down-left' : 'arrow-up-right';
        
        row.innerHTML = `
            <div class="tx-icon-col ${iconClass}">
                <i data-lucide="${iconName}" style="width: 18px; height: 18px;"></i>
            </div>
            <div class="tx-details-col">
                <span class="tx-desc">${escapeHtml(t.description)}</span>
                <span class="tx-cat-date">${t.category} &bull; ${t.date}</span>
            </div>
            <div class="tx-val-col ${colorClass}">
                ${symbol} RM ${parseFloat(t.amount).toFixed(2)}
            </div>
            <button class="tx-delete-btn" data-id="${t.id}" title="Delete Record">
                <i data-lucide="trash-2" style="width: 15px; height: 15px;"></i>
            </button>
        `;
        
        container.appendChild(row);
    });
    
    // Add deletion action events
    document.querySelectorAll('.tx-delete-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const btnEl = e.currentTarget;
            const recordId = btnEl.getAttribute('data-id');
            await deleteTransaction(recordId);
        });
    });
    
    lucide.createIcons();
}

function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// =========================================================================
// 6. ACTION & DATA MANAGEMENT
// =========================================================================

// Adding Transaction Record
async function addTransaction(desc, amt, type, category) {
    const dateStr = new Date().toISOString().split('T')[0];
    
    if (appState.isSupabaseActive) {
        try {
            const { data, error } = await appState.supabaseClient
                .from('transactions')
                .insert([{
                    user_id: appState.user.id,
                    description: desc,
                    amount: parseFloat(amt),
                    type: type,
                    category: category,
                    date: dateStr
                }])
                .select();
                
            if (error) {
                alert("Database Error: " + error.message);
                return;
            }
            
            if (data && data.length > 0) {
                appState.transactions.unshift(data[0]);
                updateFinancialMetrics();
            }
        } catch (err) {
            console.error("Insertion error:", err);
        }
    } else {
        // Mock DB Insertion
        const newRecord = {
            id: Date.now().toString(),
            description: desc,
            amount: parseFloat(amt),
            type: type,
            category: category,
            date: dateStr
        };
        appState.transactions.unshift(newRecord);
        localStorage.setItem('wf_mock_transactions', JSON.stringify(appState.transactions));
        updateFinancialMetrics();
    }
}

// Deleting Transaction Record
async function deleteTransaction(id) {
    if (appState.isSupabaseActive) {
        try {
            const { error } = await appState.supabaseClient
                .from('transactions')
                .delete()
                .eq('id', id);
                
            if (error) {
                alert("Database Error: " + error.message);
                return;
            }
            
            appState.transactions = appState.transactions.filter(t => t.id !== id);
            updateFinancialMetrics();
        } catch (err) {
            console.error("Deletion error:", err);
        }
    } else {
        // Mock DB deletion
        appState.transactions = appState.transactions.filter(t => t.id !== id);
        localStorage.setItem('wf_mock_transactions', JSON.stringify(appState.transactions));
        updateFinancialMetrics();
    }
}

// =========================================================================
// 7. MONETIZATION, TNG eWALLET & KEY ACTIVATION
// =========================================================================

function setProStatus(isPro) {
    appState.isPro = isPro;
    const badge = document.getElementById('pro-badge');
    const statusText = document.getElementById('user-status-display');
    const upgradeCta = document.getElementById('upgrade-cta-btn');
    const paywallOverlay = document.getElementById('ai-paywall');
    const adBanner = document.getElementById('native-ad-banner');
    
    if (isPro) {
        badge.style.display = 'block';
        statusText.textContent = "PRO Member";
        statusText.className = "user-status text-emerald";
        
        // Hide upgrade buttons
        upgradeCta.style.display = 'none';
        
        // Unlock paywalled sections
        if (paywallOverlay) paywallOverlay.style.display = 'none';
        
        // Remove Native Sponsor Ads
        if (adBanner) adBanner.style.display = 'none';
        
        // Generate AI analysis
        updateFinancialMetrics();
    } else {
        badge.style.display = 'none';
        statusText.textContent = "Free Account";
        statusText.className = "user-status";
        upgradeCta.style.display = 'inline-flex';
        if (paywallOverlay) paywallOverlay.style.display = 'flex';
        if (adBanner) adBanner.style.display = 'flex';
    }
}

// Pre-fill WhatsApp message and launch
function triggerWhatsAppVerification() {
    const myWhatsapp = "60187807388";
    const userEmail = appState.user ? appState.user.email : "unregistered_test";
    const userId = appState.user ? appState.user.id : "local-user-id";
    
    const message = `Hi Vyncus Lim! I have transferred RM9.90 for WealthFlow PRO via Touch 'n Go eWallet. \n\nRegistered Email: ${userEmail}\nUser ID: ${userId}\n\nPlease send my License Key to activate Pro!`;
    
    const waUrl = `https://wa.me/${myWhatsapp}?text=${encodeURIComponent(message)}`;
    document.getElementById('wa-verification-btn').setAttribute('href', waUrl);
}

// Submit License Key check
async function redeemLicenseKey() {
    const inputKey = document.getElementById('activation-code-input').value.trim().toUpperCase();
    const feedback = document.getElementById('redeem-feedback');
    
    if (!inputKey) return;
    
    feedback.className = "redeem-feedback-msg";
    feedback.textContent = "Validating Key...";

    if (appState.isSupabaseActive) {
        try {
            // Check key status in database
            const { data, error } = await appState.supabaseClient
                .from('activation_keys')
                .select('*')
                .eq('key', inputKey)
                .eq('is_used', false)
                .single();
                
            if (error || !data) {
                feedback.className = "redeem-feedback-msg feedback-error";
                feedback.textContent = "Invalid, used or expired License Key.";
                return;
            }
            
            // Redeem it
            const nowIso = new Date().toISOString();
            const { error: updateKeyError } = await appState.supabaseClient
                .from('activation_keys')
                .update({ is_used: true, used_by: appState.user.id, used_at: nowIso })
                .eq('key', inputKey);
                
            if (updateKeyError) {
                feedback.className = "redeem-feedback-msg feedback-error";
                feedback.textContent = "Activation failed. Try again.";
                return;
            }
            
            // Update User Profile Status
            const { error: profileError } = await appState.supabaseClient
                .from('profiles')
                .update({ is_pro: true, updated_at: nowIso })
                .eq('id', appState.user.id);
                
            if (profileError) {
                feedback.className = "redeem-feedback-msg feedback-error";
                feedback.textContent = "Status update failed. Contact support.";
                return;
            }
            
            // Success
            feedback.className = "redeem-feedback-msg feedback-success";
            feedback.textContent = "Successfully Upgraded to PRO! Enjoy cloud intelligence!";
            setProStatus(true);
            setTimeout(() => {
                closeModal('tng-modal');
            }, 2000);
            
        } catch (err) {
            console.error("Redemption error:", err);
            feedback.className = "redeem-feedback-msg feedback-error";
            feedback.textContent = "Server check failed. Please check connection.";
        }
    } else {
        // Offline key validation (Checksum logic: Keys ending in '-PRO' or matching offline formula)
        // e.g. key should start with "WF-" and end with "-PRO"
        const isValidOffline = inputKey.startsWith("WF-") && inputKey.endsWith("-PRO") && inputKey.length >= 10;
        
        setTimeout(() => {
            if (isValidOffline) {
                feedback.className = "redeem-feedback-msg feedback-success";
                feedback.textContent = "Offline activation success! (PRO Status cached locally)";
                setProStatus(true);
                localStorage.setItem('wf_mock_pro', 'true');
                setTimeout(() => {
                    closeModal('tng-modal');
                }, 2000);
            } else {
                feedback.className = "redeem-feedback-msg feedback-error";
                feedback.textContent = "Invalid offline key. In Mock Mode, use key format: WF-XXXXX-PRO";
            }
        }, 1000);
    }
}

// Direct URL parameter check (e.g. ?payment=success URL hook)
function checkUrlParameters() {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('payment') === 'success') {
        // Clean URL to look premium
        window.history.replaceState({}, document.title, window.location.pathname);
        
        // Auto-upgrade client locally
        setProStatus(true);
        if (!appState.isSupabaseActive) {
            localStorage.setItem('wf_mock_pro', 'true');
        }
        
        // Notification Alert
        alert("Transaction complete! Welcome to WealthFlow PRO. Your premium features are fully unlocked.");
    }
}

// Generate premium AI financial guidance insights
function generateAIInsights(netWorth, income, expenses) {
    const list = document.getElementById('ai-insights-list');
    list.innerHTML = '';
    
    let insights = [];
    
    // Insight 1: Savings rate
    const savings = income - expenses;
    const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;
    
    if (savingsRate > 35) {
        insights.push({
            title: "Outstanding Savings Rate!",
            desc: `Your monthly savings rate is at ${savingsRate}%. This puts you in the top 5% of healthy spenders. Keep transferring these excess funds to high yield vehicles like Wise or Money Market Funds.`,
            type: "success",
            icon: "badge-check"
        });
    } else if (savingsRate > 10) {
        insights.push({
            title: "Healthy Savings Flow",
            desc: `Your savings rate is ${savingsRate}%. Standard financial health guides recommend hitting 20%. You can easily reach this by shaving RM 100 off your food or shopping expenses next week.`,
            type: "purple",
            icon: "info"
        });
    } else {
        insights.push({
            title: "Warning: Critical Savings Flow",
            desc: `Your savings rate is at ${savingsRate}%. You are living paycheck to paycheck, which places you at financial risk. Check your recurring subscription lists and reduce luxury dining.`,
            type: "rose",
            icon: "alert-triangle"
        });
    }
    
    // Insight 2: Food & Dining Audit
    let foodExpense = 0;
    appState.transactions.filter(t => t.type === 'expense' && t.category === 'Food & Dining').forEach(t => {
        foodExpense += parseFloat(t.amount);
    });
    
    if (foodExpense > 0 && income > 0) {
        const foodPercent = Math.round((foodExpense / income) * 100);
        if (foodPercent > 20) {
            insights.push({
                title: "High Dining Expense Alert",
                desc: `Food & Dining accounts for ${foodPercent}% of your total income (RM ${foodExpense.toFixed(2)}). Consider meal prepping or opting for home cooking 3 times a week to save up to RM 200 monthly.`,
                type: "rose",
                icon: "trending-up"
            });
        }
    }
    
    // Insight 3: Emergency Fund Check
    const emergencyTarget = 10000;
    if (netWorth < emergencyTarget) {
        const gap = emergencyTarget - netWorth;
        insights.push({
            title: "Emergency Cushion Gap",
            desc: `You need an additional RM ${gap.toFixed(2)} to fully secure a 3-month survival fund. Make this your primary target before buying high-ticket electronics or investments.`,
            type: "purple",
            icon: "shield-alert"
        });
    } else {
        insights.push({
            title: "Security Shield Unlocked",
            desc: "Your net worth exceeds RM 10,000. Your primary emergency fund is fully capitalized. You can safely direct new savings toward wealth multiplication assets.",
            type: "success",
            icon: "shield-check"
        });
    }

    // Render insights list
    insights.forEach(item => {
        const card = document.createElement('div');
        card.className = 'insight-card';
        card.innerHTML = `
            <div class="insight-icon-box bg-${item.type}">
                <i data-lucide="${item.icon}"></i>
            </div>
            <div class="insight-body">
                <h4>${item.title}</h4>
                <p>${item.desc}</p>
            </div>
        `;
        list.appendChild(card);
    });
    
    lucide.createIcons();
}

// =========================================================================
// 8. EVENT HANDLERS & NAVIGATION UI
// =========================================================================
function setupEventListeners() {
    // Navigation Tabs
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = item.getAttribute('data-tab');
            switchTab(tabId);
        });
    });

    // Custom Triggers inside pages (like paywalls)
    document.querySelectorAll('.upgrade-trigger-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            openModal('tng-modal');
            triggerWhatsAppVerification();
        });
    });
    
    document.getElementById('upgrade-cta-btn').addEventListener('click', () => {
        openModal('tng-modal');
        triggerWhatsAppVerification();
    });

    // Modal closes
    document.getElementById('close-tng-modal-btn').addEventListener('click', () => {
        closeModal('tng-modal');
    });

    // Transaction form Type selector listener (Updates category choices)
    document.getElementById('tx-type').addEventListener('change', (e) => {
        updateCategoryDropdowns(e.target.value);
    });

    // Handle Auth toggle (Login vs Sign Up toggle link)
    const toggleLink = document.getElementById('auth-toggle-link');
    toggleLink.addEventListener('click', (e) => {
        e.preventDefault();
        const title = document.getElementById('auth-title');
        const subtitle = document.getElementById('auth-subtitle');
        const submitBtnText = document.querySelector('#auth-btn span');
        const toggleText = document.getElementById('auth-toggle-text');
        
        if (toggleLink.textContent === "Sign Up") {
            title.textContent = "Create Account";
            subtitle.textContent = "Start your automated cloud wealth tracking";
            submitBtnText.textContent = "Sign Up";
            toggleText.textContent = "Already have an account?";
            toggleLink.textContent = "Sign In";
        } else {
            title.textContent = "Welcome Back";
            subtitle.textContent = "Sign in to sync your finances to the cloud";
            submitBtnText.textContent = "Sign In";
            toggleText.textContent = "Don't have an account?";
            toggleLink.textContent = "Sign Up";
        }
    });

    // Auth Form Submission (Supabase / Mock)
    const authForm = document.getElementById('auth-form');
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('auth-email').value.trim();
        const password = document.getElementById('auth-password').value;
        const isSignUpMode = toggleLink.textContent === "Sign In"; // If link is toggleable to Sign In, we are currently in Sign Up mode.
        
        const submitBtn = document.getElementById('auth-btn');
        submitBtn.disabled = true;
        submitBtn.querySelector('span').textContent = isSignUpMode ? "Registering..." : "Authorizing...";

        if (appState.isSupabaseActive) {
            try {
                if (isSignUpMode) {
                    const { data, error } = await appState.supabaseClient.auth.signUp({ email, password });
                    if (error) throw error;
                    alert("Registration Successful! Please check your email for a validation link, or log in if email confirmation is disabled.");
                    // Fallback log in immediately
                    const { data: logData, error: logError } = await appState.supabaseClient.auth.signInWithPassword({ email, password });
                    if (!logError && logData.user) {
                        handleUserLogin(logData.user);
                    }
                } else {
                    const { data, error } = await appState.supabaseClient.auth.signInWithPassword({ email, password });
                    if (error) throw error;
                    if (data.user) {
                        handleUserLogin(data.user);
                    }
                }
            } catch (err) {
                alert("Auth Error: " + err.message);
                submitBtn.disabled = false;
                submitBtn.querySelector('span').textContent = isSignUpMode ? "Sign Up" : "Sign In";
            }
        } else {
            // Local Storage Mock Auth
            setTimeout(() => {
                localStorage.setItem('wf_mock_user', email);
                bootLocalMockMode();
            }, 1000);
        }
    });

    // Log out button
    document.getElementById('logout-btn').addEventListener('click', async () => {
        if (appState.isSupabaseActive) {
            await appState.supabaseClient.auth.signOut();
        } else {
            localStorage.removeItem('wf_mock_user');
            localStorage.removeItem('wf_mock_pro');
        }
        // Reload page to purge state variables
        window.location.reload();
    });

    // Add Transaction Submission
    const txForm = document.getElementById('transaction-form');
    txForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const desc = document.getElementById('tx-description').value.trim();
        const amt = document.getElementById('tx-amount').value;
        const type = document.getElementById('tx-type').value;
        const category = document.getElementById('tx-category').value;
        
        await addTransaction(desc, amt, type, category);
        txForm.reset();
        updateCategoryDropdowns(type); // reset categories dropdown values
    });

    // License Activation Code Redeem Button
    document.getElementById('submit-activation-code-btn').addEventListener('click', redeemLicenseKey);

    // CSV Data Export Button
    document.getElementById('export-csv-btn').addEventListener('click', () => {
        if (!appState.isPro) {
            alert("PRO Account Required: Please upgrade to PRO to export CSV files.");
            openModal('tng-modal');
            triggerWhatsAppVerification();
            return;
        }
        exportTransactionsToCSV();
    });
    
    // Affiliate Link Click tracker (simulates tracking clicks for stats)
    document.querySelectorAll('.deal-link-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const dealName = e.currentTarget.getAttribute('data-deal');
            console.log(`Affiliate Click Registered: Deal ID = ${dealName}`);
            // In a real environment, this tracks conversion in analytics tools
        });
    });
}

function switchTab(tabId) {
    // Nav items update
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-tab') === tabId) {
            item.classList.add('active');
        }
    });
    
    // Content panels toggle
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    document.getElementById(`tab-${tabId}`).classList.add('active');
    
    // Header title change
    const title = document.getElementById('page-title');
    const subtitle = document.getElementById('page-subtitle');
    
    if (tabId === 'dashboard') {
        title.textContent = "Financial Dashboard";
        subtitle.textContent = "Real-time assets, targets and spending overview";
    } else if (tabId === 'ai-coach') {
        title.textContent = "AI Wealth Coach";
        subtitle.textContent = "Algorithmic audit of your database transactions";
    } else if (tabId === 'deals') {
        title.textContent = "Deals & Offers";
        subtitle.textContent = "Earn cashback and rewards from recommended platforms";
    } else if (tabId === 'referrals') {
        title.textContent = "Viral Referrals";
        subtitle.textContent = "Share WealthFlow and earn direct cash payments";
    }
    
    appState.currentTab = tabId;
}

function showAuthPanel(show) {
    const authPanel = document.getElementById('auth-panel');
    const appShell = document.getElementById('app-shell');
    
    if (show) {
        authPanel.style.display = 'flex';
        appShell.style.display = 'none';
    } else {
        authPanel.style.display = 'none';
        appShell.style.display = 'grid';
        // Auto draw graph
        setTimeout(() => {
            updateFinancialMetrics();
        }, 100);
    }
}

function openModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    // Reset redeem message feedback
    document.getElementById('redeem-feedback').textContent = '';
    document.getElementById('activation-code-input').value = '';
}

// CSV Export Logic (Pro only)
function exportTransactionsToCSV() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID,Description,Amount (RM),Type,Category,Date\n";
    
    appState.transactions.forEach(t => {
        const row = `"${t.id}","${t.description.replace(/"/g, '""')}","${t.amount}","${t.type}","${t.category}","${t.date}"`;
        csvContent += row + "\n";
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `wealthflow_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
