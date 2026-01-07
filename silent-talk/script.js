// SilentTalk - Emoji, Color & Pattern-based Communication
// Strict, finite visual language: emojis form sentences, colors set emotion, grid encodes one alert word.

// ========================================
// FIXED DICTIONARIES
// ========================================
const WHO_EMOJIS = ['👤', '👥', '👉', '👶', '🧓'];
const WHAT_EMOJIS = ['🆘', '🚶', '⏸️', '🍽️', '🚑'];
const EXTRA_EMOJIS = ['📍', '🕒', '🏠', '🌧️', '🔁'];

// English mappings ONLY for demo mode
const WHO_MEANINGS = {
    '👤': 'me',
    '👥': 'us',
    '👉': 'you',
    '👶': 'child',
    '🧓': 'elder'
};

const WHAT_MEANINGS = {
    '🆘': 'need help',
    '🚶': 'walking',
    '⏸️': 'stop / pause',
    '🍽️': 'food',
    '🚑': 'ambulance'
};

const EXTRA_MEANINGS = {
    '📍': 'here',
    '🕒': 'now / soon',
    '🏠': 'home',
    '🌧️': 'outside / rain',
    '🔁': 'again'
};

const EMOTIONS = {
    panic: { color: '#ef4444', label: 'Panic' },
    urgent: { color: '#fb923c', label: 'Urgent' },
    concern: { color: '#facc15', label: 'Concern' },
    calm: { color: '#60a5fa', label: 'Calm' },
    normal: { color: '#22c55e', label: 'Normal' }
};

// Secret alert words via 3x3 pattern
// Diagonal ↘, Diagonal ↗, X, Square, Z
const PATTERN_ALERTS = {
    danger: { word: 'Danger', icon: '⚠', tone: 'panic' },
    safe: { word: 'Safe', icon: '🛡', tone: 'normal' },
    emergency: { word: 'Emergency', icon: '❌', tone: 'panic' },
    meet: { word: 'Meet', icon: '⭕', tone: 'urgent' },
    escape: { word: 'Escape', icon: '🏃', tone: 'panic' }
};

// Cell index patterns (strict)
const PATTERN_DEFS = {
    danger: [0, 4, 8],          // ↘
    safe: [2, 4, 6],            // ↗
    emergency: [0, 2, 4, 6, 8], // X
    meet: [0, 1, 2, 5, 8, 7, 6, 3], // Square loop
    escape: [0, 1, 4, 7, 8]     // Z-like path
};

// ========================================
// STATE
// ========================================
const state = {
    sentence: {
        who: null,
        what: null,
        extra: null
    },
    emotion: null,        // key from EMOTIONS
    patternTrail: [],     // clicked grid cells
    patternAlert: null,   // key from PATTERN_ALERTS

    // Flow
    messageSent: false,
    confirmation: null,   // 'understood' | 'repeat' | 'confused'

    // Modes
    demoMode: false
};

// ========================================
// DOM ELEMENTS
// ========================================
const el = {
    demoToggle: document.getElementById('demoToggle'),
    senderPanel: document.getElementById('senderPanel'),
    receiverPanel: document.getElementById('receiverPanel'),
    senderSequence: document.getElementById('senderSequence'),
    senderClear: document.getElementById('senderClear'),
    senderSend: document.getElementById('senderSend'),
    senderStatus: document.getElementById('senderStatus'),
    receiverSequence: document.getElementById('receiverSequence'),
    receiverEmotionView: document.getElementById('receiverEmotionView'),
    receiverAlertView: document.getElementById('receiverAlertView'),
    confirmationPanel: document.getElementById('confirmationPanel'),
    receiverStatus: document.getElementById('receiverStatus'),
    feedbackOverlay: document.getElementById('feedbackOverlay'),
    feedbackMessage: document.getElementById('feedbackMessage'),
    patternGrid: document.getElementById('patternGrid'),
    patternStatus: document.getElementById('patternStatus'),
    emotionRow: document.getElementById('emotionRow')
};

// ========================================
// HELPERS
// ========================================
function currentSentenceOrder() {
    const order = [];
    if (state.sentence.who) order.push('who');
    if (state.sentence.what) order.push('what');
    if (state.sentence.extra) order.push('extra');
    return order;
}

function requiredNextRole() {
    if (!state.sentence.who) return 'who';
    if (!state.sentence.what) return 'what';
    if (!state.sentence.extra) return 'extra';
    return null;
}

function shakePanel(panel) {
    panel.classList.add('shake-error');
    setTimeout(() => panel.classList.remove('shake-error'), 500);
}

function showStatus(target, message, tone) {
    target.textContent = message || '';
    target.className = 'status-display';
    if (tone) target.classList.add(tone);
}

function renderSenderSentence() {
    const container = el.senderSequence;
    container.innerHTML = '';
    const parts = [];
    if (state.sentence.who) parts.push(state.sentence.who);
    if (state.sentence.what) parts.push(state.sentence.what);
    if (state.sentence.extra) parts.push(state.sentence.extra);
    if (!parts.length) {
        container.innerHTML = '<span class="empty-message">Tap symbols to build</span>';
        return;
    }
    parts.forEach(e => {
        const span = document.createElement('span');
        span.className = 'sequence-symbol';
        span.textContent = e;
        container.appendChild(span);
    });
}

function renderReceiverSentence() {
    const container = el.receiverSequence;
    container.innerHTML = '';
    const parts = [];
    if (state.sentence.who) parts.push(state.sentence.who);
    if (state.sentence.what) parts.push(state.sentence.what);
    if (state.sentence.extra) parts.push(state.sentence.extra);
    if (!parts.length) {
        container.innerHTML = '<span class="empty-message">Waiting...</span>';
        return;
    }
    parts.forEach(e => {
        const span = document.createElement('span');
        span.className = 'sequence-symbol';
        span.textContent = e;
        container.appendChild(span);
    });
}

function renderEmotionViews() {
    // Sender background hint
    Object.values(EMOTIONS).forEach(() => {}); // just to keep mapping referenced

    el.receiverEmotionView.innerHTML = '';
    if (!state.emotion) {
        el.receiverEmotionView.innerHTML = '<span class="empty-message">No emotion</span>';
        return;
    }
    const def = EMOTIONS[state.emotion];
    const chip = document.createElement('div');
    chip.style.background = def.color;
    chip.style.width = '100%';
    chip.style.height = '24px';
    chip.style.borderRadius = '999px';
    chip.style.boxShadow = '0 0 16px rgba(0,0,0,0.6)';
    if (state.demoMode) {
        chip.title = def.label;
    }
    el.receiverEmotionView.appendChild(chip);
}

function renderAlertViews() {
    el.receiverAlertView.innerHTML = '';
    if (!state.patternAlert) {
        el.receiverAlertView.innerHTML = '<span class="empty-message">No alert</span>';
        return;
    }
    const def = PATTERN_ALERTS[state.patternAlert];
    const span = document.createElement('span');
    span.textContent = def.icon;
    span.style.fontSize = '1.8rem';
    if (state.demoMode) {
        span.title = def.word;
    }
    el.receiverAlertView.appendChild(span);
}

function translateSentence() {
    const w = state.sentence.who ? WHO_MEANINGS[state.sentence.who] : null;
    const a = state.sentence.what ? WHAT_MEANINGS[state.sentence.what] : null;
    const x = state.sentence.extra ? EXTRA_MEANINGS[state.sentence.extra] : null;
    const parts = [];
    if (w) parts.push(w);
    if (a) parts.push(a);
    if (x) parts.push(x);
    return parts.join(' · ') || '-';
}

function checkPatternMatch(trail) {
    for (const [key, pattern] of Object.entries(PATTERN_DEFS)) {
        if (trail.length === pattern.length && trail.every((v, i) => v === pattern[i])) {
            return key;
        }
    }
    return null;
}

function showFeedback(type) {
    el.feedbackOverlay.classList.add('active');
    el.feedbackMessage.className = `feedback-message ${type}`;
    el.feedbackMessage.textContent = type === 'understood' ? '✓' : '✗';
    setTimeout(() => el.feedbackOverlay.classList.remove('active'), 1200);
}

// ========================================
// EVENT HANDLERS
// ========================================
function handleEmojiClick(role, emoji) {
    if (state.messageSent) return; // lock once sent

    const expected = requiredNextRole();
    if (role !== expected) {
        // invalid order → red shake
        showStatus(el.senderStatus, 'Order: WHO → WHAT → EXTRA', 'error');
        shakePanel(el.senderPanel);
        return;
    }

    state.sentence[role] = emoji;
    renderSenderSentence();
    showStatus(el.senderStatus, '', '');
}

function handleEmotionClick(key, buttonEl) {
    if (state.messageSent) return;
    state.emotion = key;
    // visual select
    document.querySelectorAll('.emotion-dot').forEach(b => b.classList.remove('selected'));
    buttonEl.classList.add('selected');
}

function clearMessage() {
    state.sentence = { who: null, what: null, extra: null };
    state.emotion = null;
    state.patternTrail = [];
    state.patternAlert = null;
    state.messageSent = false;
    state.confirmation = null;

    // reset UI
    renderSenderSentence();
    renderReceiverSentence();
    renderEmotionViews();
    renderAlertViews();
    el.patternStatus.innerHTML = '<span class="empty-message">Draw a pattern</span>';
    el.patternGrid.querySelectorAll('.grid-cell').forEach(c => c.classList.remove('active'));
    document.querySelectorAll('.emotion-dot').forEach(b => b.classList.remove('selected'));
    showStatus(el.senderStatus, '', '');
    showStatus(el.receiverStatus, '', '');
}

function sendMessage() {
    // Require WHO and WHAT for a valid sentence
    if (!state.sentence.who || !state.sentence.what) {
        showStatus(el.senderStatus, 'Need WHO & WHAT', 'error');
        shakePanel(el.senderPanel);
        return;
    }

    state.messageSent = true;
    renderReceiverSentence();
    renderEmotionViews();
    renderAlertViews();
    el.confirmationPanel.classList.add('active');
    showStatus(el.senderStatus, 'Sent · waiting confirm', 'pending');
    showStatus(el.receiverStatus, 'Respond with 👍 / 🔁 / ❓', 'pending');
}

function handlePatternCellClick(index, cellEl) {
    if (state.messageSent) return; // pattern locked with message

    state.patternTrail.push(index);
    cellEl.classList.add('active');

    // Only evaluate when trail length matches some pattern length
    const matchKey = checkPatternMatch(state.patternTrail);
    if (matchKey) {
        state.patternAlert = matchKey;
        const alertDef = PATTERN_ALERTS[matchKey];
        el.patternStatus.textContent = alertDef.icon;
        if (state.demoMode) {
            el.patternStatus.textContent += ` ${alertDef.word}`;
        }
        // Lock after one alert word
        state.patternTrail = [];
        el.patternGrid.querySelectorAll('.grid-cell').forEach(c => c.classList.remove('active'));
        return;
    }

    // Reset if too long without match
    const maxLen = Math.max(...Object.values(PATTERN_DEFS).map(p => p.length));
    if (state.patternTrail.length > maxLen) {
        state.patternTrail = [];
        el.patternGrid.querySelectorAll('.grid-cell').forEach(c => c.classList.remove('active'));
        el.patternStatus.innerHTML = '<span class="empty-message">Draw a pattern</span>';
    }
}

function handleConfirmation(type) {
    if (!state.messageSent) {
        showStatus(el.receiverStatus, 'No message to confirm', 'error');
        return;
    }
    state.confirmation = type;

    if (type === 'understood') {
        showFeedback('understood');
        showStatus(el.senderStatus, 'Understood', 'success');
        showStatus(el.receiverStatus, 'Understood', 'success');
        el.senderPanel.classList.add('pulse-success');
        el.receiverPanel.classList.add('pulse-success');
        setTimeout(() => {
            el.senderPanel.classList.remove('pulse-success');
            el.receiverPanel.classList.remove('pulse-success');
        }, 1000);
    } else if (type === 'repeat') {
        showFeedback('misunderstood');
        showStatus(el.senderStatus, 'Repeat requested', 'error');
        showStatus(el.receiverStatus, 'Repeat', 'error');
        shakePanel(el.senderPanel);
    } else if (type === 'confused') {
        showFeedback('misunderstood');
        showStatus(el.senderStatus, 'Confused', 'error');
        showStatus(el.receiverStatus, 'Confused', 'error');
        shakePanel(el.receiverPanel);
    }
}

function handleDemoToggle() {
    state.demoMode = !state.demoMode;
    el.demoToggle.classList.toggle('active', state.demoMode);
    el.demoToggle.querySelector('.demo-label').textContent = `Demo: ${state.demoMode ? 'ON' : 'OFF'}`;

    // Update titles for current state
    renderEmotionViews();
    renderAlertViews();
}

// ========================================
// INIT
// ========================================
function init() {
    // Emoji buttons
    document.querySelectorAll('.symbol-btn').forEach(btn => {
        const role = btn.getAttribute('data-role');
        const emoji = btn.getAttribute('data-emoji');
        btn.addEventListener('click', () => handleEmojiClick(role, emoji));
    });

    // Emotion buttons
    el.emotionRow.querySelectorAll('.emotion-dot').forEach(dot => {
        const key = dot.getAttribute('data-emotion');
        dot.addEventListener('click', () => handleEmotionClick(key, dot));
    });

    // Actions
    el.senderClear.addEventListener('click', clearMessage);
    el.senderSend.addEventListener('click', sendMessage);

    // Pattern grid
    el.patternGrid.querySelectorAll('.grid-cell').forEach(cell => {
        const idx = Number(cell.getAttribute('data-cell'));
        cell.addEventListener('click', () => handlePatternCellClick(idx, cell));
    });

    // Confirmation
    document.querySelectorAll('.confirmation-btn').forEach(btn => {
        const type = btn.getAttribute('data-confirm');
        btn.addEventListener('click', () => handleConfirmation(type));
    });

    // Demo toggle
    el.demoToggle.addEventListener('click', handleDemoToggle);

    // Initial UI
    clearMessage();
}

document.addEventListener('DOMContentLoaded', init);
