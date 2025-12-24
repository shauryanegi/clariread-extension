// Simplified Panel script - more stable version

import { StructuredOutput, AnalysisMetadata } from '../utils/prompts';
import { browserAPI } from '../utils/browser';

// DOM elements - with null checks
const $ = (id: string) => document.getElementById(id);

const elements = {
    newChatBtn: $('newChatBtn') as HTMLButtonElement,
    settingsBtn: $('settingsBtn') as HTMLButtonElement,
    credibilityBar: $('credibilityBar') as HTMLElement,
    credScore: $('credScore') as HTMLElement,
    credType: $('credType') as HTMLElement,
    credReason: $('credReason') as HTMLElement,
    audioBtn: $('audioBtn') as HTMLButtonElement,
    chatMessages: $('chatMessages') as HTMLElement,
    welcomeState: $('welcomeState') as HTMLElement,
    startAnalyzeBtn: $('startAnalyzeBtn') as HTMLButtonElement,
    quickActions: $('quickActions') as HTMLElement,
    chatInput: $('chatInput') as HTMLTextAreaElement,
    sendBtn: $('sendBtn') as HTMLButtonElement
};

// State
let pageContent: { title: string; content: string; url: string } | null = null;
let analysisData: StructuredOutput | null = null;
let isProcessing = false;

// Audio - use Web Speech API directly
const synth = window.speechSynthesis;
let isPlaying = false;

// Initialize
function init() {
    console.log('[ClariRead] Panel initializing...');

    // Button handlers
    elements.startAnalyzeBtn?.addEventListener('click', handleAnalyze);
    elements.newChatBtn?.addEventListener('click', handleNewChat);
    elements.settingsBtn?.addEventListener('click', openSettings);
    elements.sendBtn?.addEventListener('click', handleSendMessage);
    elements.audioBtn?.addEventListener('click', toggleAudio);

    // Quick action buttons
    document.querySelectorAll('.quick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const action = (btn as HTMLElement).dataset.action;
            if (action) handleQuickAction(action);
        });
    });

    // Enter to send
    elements.chatInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });

    // Listen for messages
    browserAPI.runtime.onMessage.addListener((message: any) => {
        console.log('[ClariRead] Received:', message.type);

        switch (message.type) {
            case 'EXTRACTION_RESULT':
                handleAnalysisResult(message.data);
                break;
            case 'EXTRACTION_ERROR':
                showError(message.error);
                break;
            case 'QA_RESULT':
                addAIMessage(message.answer);
                isProcessing = false;
                hideTyping();
                break;
            case 'QA_ERROR':
                addAIMessage(`Error: ${message.error}`);
                isProcessing = false;
                hideTyping();
                break;
        }
    });

    console.log('[ClariRead] Panel ready');
}

async function handleAnalyze() {
    if (isProcessing) return;

    console.log('[ClariRead] Starting analysis...');
    isProcessing = true;

    elements.welcomeState?.classList.add('hidden');
    addTypingIndicator();

    try {
        const tabs = await browserAPI.tabs.query({ active: true, currentWindow: true });
        const activeTab = tabs[0];

        if (!activeTab?.id) {
            throw new Error('No active tab');
        }

        console.log('[ClariRead] Sending SUMMARIZE for tab:', activeTab.id);

        browserAPI.runtime.sendMessage({
            type: 'SUMMARIZE',
            tabId: activeTab.id
        });

        // Timeout after 90s
        setTimeout(() => {
            if (isProcessing) {
                showError('Timeout - please try again');
                isProcessing = false;
            }
        }, 90000);

    } catch (error: any) {
        console.error('[ClariRead] Error:', error);
        showError(error.message || 'Failed');
        isProcessing = false;
    }
}

function handleAnalysisResult(data: StructuredOutput & { pageContent?: any }) {
    console.log('[ClariRead] Got result');

    analysisData = data;
    if (data.pageContent) {
        pageContent = data.pageContent;
    }

    hideTyping();
    isProcessing = false;

    // Show credibility
    if (data.analysis) {
        const score = data.analysis.credibility_score;
        elements.credScore.textContent = score.toString();
        elements.credScore.className = 'cred-score ' + (score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low');
        elements.credType.textContent = data.analysis.content_type;
        elements.credReason.textContent = data.analysis.credibility_reasoning;
        elements.credibilityBar?.classList.remove('hidden');
    }

    // Enable input
    if (elements.chatInput) elements.chatInput.disabled = false;
    if (elements.sendBtn) elements.sendBtn.disabled = false;
    elements.quickActions?.classList.remove('hidden');

    // Add cards
    addAnalysisCards(data);
}

function addAnalysisCards(data: StructuredOutput) {
    const div = document.createElement('div');
    div.className = 'message ai';

    let html = '<div class="message-content"><p>Analysis complete:</p>';

    if (data.summary?.length > 0) {
        html += `<div class="smart-card">
            <div class="smart-card-header"><span class="smart-card-icon">📋</span> Summary</div>
            <ul>${data.summary.slice(0, 4).map(s => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
        </div>`;
    }

    if (data.action_items?.length > 0) {
        html += `<div class="smart-card">
            <div class="smart-card-header"><span class="smart-card-icon">☑️</span> Actions</div>
            <ul>${data.action_items.slice(0, 3).map(s => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
        </div>`;
    }

    html += '<p style="margin-top:10px;color:#888;font-size:13px;">Ask follow-up questions below.</p></div>';

    div.innerHTML = html;
    elements.chatMessages?.appendChild(div);
    scrollToBottom();
}

function handleQuickAction(action: string) {
    if (action === 'listen') {
        toggleAudio();
        return;
    }

    if (!analysisData) return;

    const questions: Record<string, string> = {
        summarize: 'Give me a detailed summary',
        actions: 'What are the action items?',
        facts: 'What are the key facts?'
    };

    if (questions[action]) {
        elements.chatInput.value = questions[action];
        handleSendMessage();
    }
}

function handleSendMessage() {
    const msg = elements.chatInput?.value?.trim();
    if (!msg || !pageContent || isProcessing) return;

    addUserMessage(msg);
    elements.chatInput.value = '';

    isProcessing = true;
    addTypingIndicator();

    browserAPI.runtime.sendMessage({
        type: 'QA_QUESTION',
        question: msg,
        pageContent: pageContent,
        previousAnalysis: analysisData
    });
}

function addUserMessage(text: string) {
    const div = document.createElement('div');
    div.className = 'message user';
    div.innerHTML = `<div class="message-content">${escapeHtml(text)}</div>`;
    elements.chatMessages?.appendChild(div);
    scrollToBottom();
}

function addAIMessage(text: string) {
    const div = document.createElement('div');
    div.className = 'message ai';
    div.innerHTML = `<div class="message-content">${escapeHtml(text).replace(/\n/g, '<br>')}</div>`;
    elements.chatMessages?.appendChild(div);
    scrollToBottom();
}

function addTypingIndicator() {
    if (document.querySelector('.typing-indicator-wrapper')) return;

    const div = document.createElement('div');
    div.className = 'message ai typing-indicator-wrapper';
    div.innerHTML = `<div class="message-content"><div class="typing-indicator"><span></span><span></span><span></span></div></div>`;
    elements.chatMessages?.appendChild(div);
    scrollToBottom();
}

function hideTyping() {
    document.querySelector('.typing-indicator-wrapper')?.remove();
}

function showError(msg: string) {
    hideTyping();
    addAIMessage(`Error: ${msg}`);
    if (elements.chatInput) elements.chatInput.disabled = false;
    if (elements.sendBtn) elements.sendBtn.disabled = false;
    isProcessing = false;
}

function handleNewChat() {
    synth.cancel();
    isPlaying = false;
    updateAudioButton();

    pageContent = null;
    analysisData = null;
    isProcessing = false;

    elements.chatMessages.innerHTML = '';
    elements.chatMessages.appendChild(elements.welcomeState);
    elements.welcomeState?.classList.remove('hidden');
    elements.credibilityBar?.classList.add('hidden');
    elements.quickActions?.classList.add('hidden');
    if (elements.chatInput) {
        elements.chatInput.disabled = true;
        elements.chatInput.value = '';
    }
    if (elements.sendBtn) elements.sendBtn.disabled = true;
}

// Audio
function toggleAudio() {
    if (isPlaying) {
        synth.cancel();
        isPlaying = false;
    } else if (analysisData?.summary) {
        const text = analysisData.summary.join('. ');
        const utterance = new SpeechSynthesisUtterance(text);

        // Prefer female voice
        const voices = synth.getVoices();
        const femaleVoice = voices.find(v =>
            v.name.toLowerCase().includes('female') ||
            v.name.toLowerCase().includes('samantha') ||
            v.name.toLowerCase().includes('karen') ||
            v.name.toLowerCase().includes('victoria') ||
            v.name.toLowerCase().includes('zira') ||
            v.name.toLowerCase().includes('google uk english female') ||
            v.name.toLowerCase().includes('google us english')
        ) || voices.find(v => v.lang.startsWith('en')) || voices[0];

        if (femaleVoice) {
            utterance.voice = femaleVoice;
        }

        utterance.rate = 1.0;
        utterance.pitch = 1.1; // Slightly higher pitch

        utterance.onend = () => {
            isPlaying = false;
            updateAudioButton();
        };
        synth.speak(utterance);
        isPlaying = true;
    }
    updateAudioButton();
}

function updateAudioButton() {
    if (elements.audioBtn) {
        elements.audioBtn.textContent = isPlaying ? '🔇' : '🔊';
        elements.audioBtn.classList.toggle('playing', isPlaying);
    }
    const listenBtn = document.querySelector('.quick-btn[data-action="listen"]');
    if (listenBtn) {
        listenBtn.textContent = isPlaying ? '🔇 Stop' : '🔊 Listen';
    }
}

function scrollToBottom() {
    if (elements.chatMessages) {
        elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
    }
}

function escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function openSettings() {
    browserAPI.runtime.openOptionsPage();
}

// Start
init();
