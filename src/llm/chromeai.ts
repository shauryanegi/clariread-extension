// Chrome Built-in AI Provider (Gemini Nano)
// Uses Chrome's native AI capabilities - no API key required
// Only available in Chrome 127+ with AI features enabled

import { BaseLLMProvider, PromptInput, StructuredOutput } from './base';
import { SYSTEM_PROMPT, buildPrompt } from '../utils/prompts';

declare global {
    interface Window {
        ai?: {
            languageModel?: {
                capabilities: () => Promise<{ available: 'readily' | 'after-download' | 'no' }>;
                create: (options?: { systemPrompt?: string }) => Promise<AISession>;
            };
        };
    }
}

interface AISession {
    prompt: (text: string) => Promise<string>;
    destroy: () => void;
}

export class ChromeAIProvider extends BaseLLMProvider {
    name = 'Chrome AI (Built-in)';
    requiresKey = false;
    isFree = true;

    private session: AISession | null = null;

    async isAvailable(): Promise<boolean> {
        try {
            if (typeof window === 'undefined') {
                // We're in service worker, check via different method
                return false; // Will be checked from content script
            }

            const ai = (window as any).ai;
            if (!ai?.languageModel) return false;

            const capabilities = await ai.languageModel.capabilities();
            return capabilities.available === 'readily';
        } catch {
            return false;
        }
    }

    async generate(input: PromptInput, _apiKey?: string): Promise<StructuredOutput> {
        // Check availability
        const ai = (globalThis as any).ai || (self as any).ai;

        if (!ai?.languageModel) {
            throw new Error('Chrome AI not available. Use Chrome 127+ with AI features enabled, or select another provider.');
        }

        const capabilities = await ai.languageModel.capabilities();
        if (capabilities.available !== 'readily') {
            throw new Error('Chrome AI not ready. It may need to download first.');
        }

        // Create session if needed
        if (!this.session) {
            this.session = await ai.languageModel.create({
                systemPrompt: SYSTEM_PROMPT
            });
        }

        const prompt = buildPrompt(input.title, input.url, input.content);

        try {
            const response = await this.session!.prompt(prompt);
            return this.parseResponse(response);
        } catch (error) {
            // Session might be invalid, retry with new session
            this.session = await ai.languageModel.create({
                systemPrompt: SYSTEM_PROMPT
            });
            const response = await this.session!.prompt(prompt);
            return this.parseResponse(response);
        }
    }

    async generateQA(prompt: string, _apiKey?: string): Promise<string> {
        const ai = (globalThis as any).ai || (self as any).ai;

        if (!ai?.languageModel) {
            throw new Error('Chrome AI not available');
        }

        if (!this.session) {
            this.session = await ai.languageModel.create();
        }

        return await this.session!.prompt(prompt);
    }

    async validateKey(_apiKey: string): Promise<boolean> {
        return await this.isAvailable();
    }
}

export const chromeAIProvider = new ChromeAIProvider();
