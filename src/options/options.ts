// Options page script - API key management

import { getConfig, saveConfig, saveAPIKey, getAPIKey, LLMConfig } from '../utils/storage';
import { getProvider, ProviderType, getProviderList } from '../llm';
import { ollamaProvider } from '../llm/ollama';

// Provider links
const providerLinks: Record<string, string> = {
    groq: 'https://console.groq.com/keys',
    gemini: 'https://aistudio.google.com/app/apikey',
    openai: 'https://platform.openai.com/api-keys',
    anthropic: 'https://console.anthropic.com/settings/keys'
};

const providerDescriptions: Record<string, string> = {
    groq: 'Get a free Groq API key at console.groq.com',
    gemini: 'Get a free Gemini API key at Google AI Studio',
    openai: 'Enter your OpenAI API key',
    anthropic: 'Enter your Anthropic API key'
};

// Available models per provider (user can type custom ones too)
const providerModels: Record<string, string[]> = {
    groq: ['llama-3.1-8b-instant', 'llama-3.1-70b-versatile', 'llama-3.2-90b-text-preview', 'mixtral-8x7b-32768', 'gemma2-9b-it'],
    gemini: ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash-exp'],
    openai: ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo', 'o1-mini', 'o1-preview'],
    anthropic: ['claude-3-haiku-20240307', 'claude-3-sonnet-20240229', 'claude-3-5-sonnet-20241022', 'claude-3-opus-20240229']
};

// DOM elements
const elements = {
    providerCards: document.querySelectorAll('.provider-card input') as NodeListOf<HTMLInputElement>,
    apiKeySection: document.getElementById('apiKeySection') as HTMLElement,
    apiKeyInput: document.getElementById('apiKeyInput') as HTMLInputElement,
    apiKeyDesc: document.getElementById('apiKeyDesc') as HTMLElement,
    toggleVisibility: document.getElementById('toggleVisibility') as HTMLButtonElement,
    getKeyLink: document.getElementById('getKeyLink') as HTMLAnchorElement,
    saveKeyBtn: document.getElementById('saveKeyBtn') as HTMLButtonElement,
    testKeyBtn: document.getElementById('testKeyBtn') as HTMLButtonElement,
    keyStatus: document.getElementById('keyStatus') as HTMLElement,
    modelInput: document.getElementById('modelInput') as HTMLInputElement,
    modelSuggestions: document.getElementById('modelSuggestions') as HTMLDataListElement,
    ollamaSection: document.getElementById('ollamaSection') as HTMLElement,
    ollamaEndpoint: document.getElementById('ollamaEndpoint') as HTMLInputElement,
    ollamaModel: document.getElementById('ollamaModel') as HTMLInputElement,
    saveOllamaBtn: document.getElementById('saveOllamaBtn') as HTMLButtonElement,
    testOllamaBtn: document.getElementById('testOllamaBtn') as HTMLButtonElement,
    ollamaStatus: document.getElementById('ollamaStatus') as HTMLElement
};

let currentProvider: ProviderType = 'groq';

// Initialize
async function init() {
    const config = await getConfig();
    currentProvider = config.provider;

    // Set current provider
    elements.providerCards.forEach(input => {
        if (input.value === config.provider) {
            input.checked = true;
        }
        input.addEventListener('change', handleProviderChange);
    });

    // Set Ollama config
    if (config.ollamaEndpoint) {
        elements.ollamaEndpoint.value = config.ollamaEndpoint;
    }
    if (config.ollamaModel) {
        elements.ollamaModel.value = config.ollamaModel;
    }

    // Load API key for current provider
    await updateUIForProvider(config.provider);

    // Event listeners
    elements.toggleVisibility.addEventListener('click', toggleKeyVisibility);
    elements.saveKeyBtn.addEventListener('click', handleSaveKey);
    elements.testKeyBtn.addEventListener('click', handleTestKey);
    elements.modelInput.addEventListener('change', handleModelChange);
    elements.saveOllamaBtn.addEventListener('click', handleSaveOllama);
    elements.testOllamaBtn.addEventListener('click', handleTestOllama);
}

async function handleProviderChange(e: Event) {
    const input = e.target as HTMLInputElement;
    currentProvider = input.value as ProviderType;

    // Save provider selection
    const config = await getConfig();
    config.provider = currentProvider;
    await saveConfig(config);

    await updateUIForProvider(currentProvider);
    hideStatus();
}

async function updateUIForProvider(provider: ProviderType) {
    // Show/hide appropriate sections
    const requiresKey = ['groq', 'gemini', 'openai', 'anthropic'].includes(provider);
    const isOllama = provider === 'ollama';
    const isTextRank = provider === 'textrank';

    elements.apiKeySection.classList.toggle('hidden', !requiresKey);
    elements.ollamaSection.classList.toggle('hidden', !isOllama);

    if (requiresKey) {
        // Update description and link
        elements.apiKeyDesc.textContent = providerDescriptions[provider] || 'Enter your API key';

        if (providerLinks[provider]) {
            elements.getKeyLink.href = providerLinks[provider];
            elements.getKeyLink.classList.remove('hidden');
        } else {
            elements.getKeyLink.classList.add('hidden');
        }

        // Load existing key
        const existingKey = await getAPIKey(provider as keyof { groq?: string; gemini?: string; openai?: string; anthropic?: string });
        elements.apiKeyInput.value = existingKey || '';

        // Populate model dropdown
        const config = await getConfig();
        populateModelDropdown(provider, config);
    }
}

function populateModelDropdown(provider: string, config: any) {
    const models = providerModels[provider] || [];
    const modelKey = `${provider}Model` as keyof typeof config;
    const currentModel = config[modelKey] || models[0] || '';

    // Populate datalist with suggestions
    elements.modelSuggestions.innerHTML = '';
    models.forEach(model => {
        const option = document.createElement('option');
        option.value = model;
        elements.modelSuggestions.appendChild(option);
    });

    // Set current value in input
    elements.modelInput.value = currentModel;
}

async function handleModelChange() {
    const selectedModel = elements.modelInput.value.trim();
    if (!selectedModel) return;

    const config = await getConfig();
    const modelKey = `${currentProvider}Model` as keyof typeof config;
    (config as any)[modelKey] = selectedModel;
    await saveConfig(config);
}

function toggleKeyVisibility() {
    const isPassword = elements.apiKeyInput.type === 'password';
    elements.apiKeyInput.type = isPassword ? 'text' : 'password';
    elements.toggleVisibility.textContent = isPassword ? '🔒' : '👁️';
}

async function handleSaveKey() {
    const key = elements.apiKeyInput.value.trim();

    if (!key) {
        showStatus('keyStatus', 'Please enter an API key', 'error');
        return;
    }

    try {
        await saveAPIKey(
            currentProvider as keyof { groq?: string; gemini?: string; openai?: string; anthropic?: string },
            key
        );
        showStatus('keyStatus', '✓ API key saved successfully', 'success');
    } catch (error) {
        showStatus('keyStatus', 'Failed to save API key', 'error');
    }
}

async function handleTestKey() {
    const key = elements.apiKeyInput.value.trim();

    if (!key) {
        showStatus('keyStatus', 'Please enter an API key first', 'error');
        return;
    }

    elements.testKeyBtn.disabled = true;
    elements.testKeyBtn.textContent = 'Testing...';

    try {
        const provider = getProvider(currentProvider);
        const isValid = await provider.validateKey(key);

        if (isValid) {
            showStatus('keyStatus', '✓ Connection successful!', 'success');
        } else {
            showStatus('keyStatus', '✗ Invalid API key or connection failed', 'error');
        }
    } catch (error) {
        showStatus('keyStatus', `✗ Error: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
    } finally {
        elements.testKeyBtn.disabled = false;
        elements.testKeyBtn.textContent = 'Test Connection';
    }
}

async function handleSaveOllama() {
    const endpoint = elements.ollamaEndpoint.value.trim();
    const model = elements.ollamaModel.value.trim();

    const config = await getConfig();
    config.ollamaEndpoint = endpoint;
    config.ollamaModel = model;
    await saveConfig(config);

    showStatus('ollamaStatus', '✓ Ollama configuration saved', 'success');
}

async function handleTestOllama() {
    const endpoint = elements.ollamaEndpoint.value.trim();
    const model = elements.ollamaModel.value.trim();

    elements.testOllamaBtn.disabled = true;
    elements.testOllamaBtn.textContent = 'Testing...';

    try {
        const isConnected = await ollamaProvider.validateConnection(endpoint, model);

        if (isConnected) {
            showStatus('ollamaStatus', '✓ Connected to Ollama successfully!', 'success');
        } else {
            showStatus('ollamaStatus', `✗ Could not find model "${model}". Make sure Ollama is running and the model is pulled.`, 'error');
        }
    } catch (error) {
        showStatus('ollamaStatus', `✗ Could not connect to Ollama. Is it running at ${endpoint}?`, 'error');
    } finally {
        elements.testOllamaBtn.disabled = false;
        elements.testOllamaBtn.textContent = 'Test Connection';
    }
}

function showStatus(elementId: string, message: string, type: 'success' | 'error') {
    const element = document.getElementById(elementId);
    if (!element) return;

    element.textContent = message;
    element.className = `status ${type}`;
    element.classList.remove('hidden');
}

function hideStatus() {
    elements.keyStatus.classList.add('hidden');
    elements.ollamaStatus.classList.add('hidden');
}

// Start
init();
