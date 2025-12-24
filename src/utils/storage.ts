import { storage } from './browser';

export interface LLMConfig {
    provider: 'groq' | 'gemini' | 'openai' | 'anthropic' | 'ollama' | 'textrank';
    apiKey?: string;
    // Model selection per provider
    groqModel?: string;
    geminiModel?: string;
    openaiModel?: string;
    anthropicModel?: string;
    ollamaEndpoint?: string;
    ollamaModel?: string;
}

const STORAGE_KEY = 'clariread_config';
const API_KEYS_KEY = 'clariread_api_keys';

export interface APIKeys {
    groq?: string;
    gemini?: string;
    openai?: string;
    anthropic?: string;
}

export async function getConfig(): Promise<LLMConfig> {
    const config = await storage.get<LLMConfig>(STORAGE_KEY);
    return config ?? {
        provider: 'groq', // Default to free tier
        groqModel: 'llama-3.1-8b-instant',
        geminiModel: 'gemini-1.5-flash',
        openaiModel: 'gpt-4o-mini',
        anthropicModel: 'claude-3-haiku-20240307',
        ollamaEndpoint: 'http://localhost:11434',
        ollamaModel: 'llama3.2'
    };
}

export async function saveConfig(config: LLMConfig): Promise<void> {
    await storage.set(STORAGE_KEY, config);
}

export async function getAPIKeys(): Promise<APIKeys> {
    const keys = await storage.get<APIKeys>(API_KEYS_KEY);
    return keys ?? {};
}

export async function saveAPIKey(provider: keyof APIKeys, key: string): Promise<void> {
    const keys = await getAPIKeys();
    keys[provider] = key;
    await storage.set(API_KEYS_KEY, keys);
}

export async function removeAPIKey(provider: keyof APIKeys): Promise<void> {
    const keys = await getAPIKeys();
    delete keys[provider];
    await storage.set(API_KEYS_KEY, keys);
}

export async function getAPIKey(provider: keyof APIKeys): Promise<string | undefined> {
    const keys = await getAPIKeys();
    return keys[provider];
}
