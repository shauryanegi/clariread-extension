// LLM Provider exports
export { LLMProvider, PromptInput, StructuredOutput, BaseLLMProvider } from './base';
export { groqProvider } from './groq';
export { geminiProvider } from './gemini';
export { openaiProvider } from './openai';
export { anthropicProvider } from './anthropic';
export { ollamaProvider } from './ollama';
export { textRankProvider } from './textrank';
export { chromeAIProvider } from './chromeai';

import { LLMProvider, PromptInput, StructuredOutput } from './base';
import { groqProvider } from './groq';
import { geminiProvider } from './gemini';
import { openaiProvider } from './openai';
import { anthropicProvider } from './anthropic';
import { ollamaProvider } from './ollama';
import { textRankProvider } from './textrank';
import { chromeAIProvider } from './chromeai';
import { getConfig, getAPIKey, LLMConfig } from '../utils/storage';

export type ProviderType = 'groq' | 'gemini' | 'openai' | 'anthropic' | 'ollama' | 'textrank' | 'chromeai';

const providers: Record<ProviderType, LLMProvider> = {
    groq: groqProvider,
    gemini: geminiProvider,
    openai: openaiProvider,
    anthropic: anthropicProvider,
    ollama: ollamaProvider,
    textrank: textRankProvider,
    chromeai: chromeAIProvider
};

export function getProvider(type: ProviderType): LLMProvider {
    return providers[type];
}

export async function generateWithConfig(input: PromptInput): Promise<StructuredOutput> {
    const config = await getConfig();
    const providerType = config.provider;

    let apiKey: string | undefined;
    if (providerType !== 'ollama' && providerType !== 'textrank') {
        apiKey = await getAPIKey(providerType as keyof { groq?: string; gemini?: string; openai?: string; anthropic?: string });
    }

    // Get model for provider
    const modelKey = `${providerType}Model` as keyof LLMConfig;
    const model = config[modelKey] as string | undefined;

    // Call appropriate provider with model
    switch (providerType) {
        case 'groq':
            return groqProvider.generate(input, apiKey, model);
        case 'gemini':
            return geminiProvider.generate(input, apiKey, model);
        case 'openai':
            return openaiProvider.generate(input, apiKey, model);
        case 'anthropic':
            return anthropicProvider.generate(input, apiKey, model);
        case 'ollama':
            return ollamaProvider.generate(input, undefined, config.ollamaEndpoint, config.ollamaModel);
        case 'chromeai':
            return chromeAIProvider.generate(input);
        case 'textrank':
        default:
            return textRankProvider.generate(input);
    }
}

export function getProviderList(): { id: ProviderType; name: string; isFree: boolean; requiresKey: boolean }[] {
    return [
        { id: 'chromeai', name: 'Chrome AI (Built-in)', isFree: true, requiresKey: false },
        { id: 'groq', name: 'Groq (Free)', isFree: true, requiresKey: true },
        { id: 'gemini', name: 'Gemini (Free tier)', isFree: true, requiresKey: true },
        { id: 'openai', name: 'OpenAI', isFree: false, requiresKey: true },
        { id: 'anthropic', name: 'Anthropic', isFree: false, requiresKey: true },
        { id: 'ollama', name: 'Ollama (Local)', isFree: true, requiresKey: false },
        { id: 'textrank', name: 'Smart Extract (No AI)', isFree: true, requiresKey: false }
    ];
}

export interface QAInput {
    question: string;
    pageContent: { title: string; content: string; url: string };
    previousAnalysis: any;
}

export async function generateQAWithConfig(input: QAInput): Promise<string> {
    const config = await getConfig();
    const providerType = config.provider;

    let apiKey: string | undefined;
    if (providerType !== 'ollama' && providerType !== 'textrank' && providerType !== 'chromeai') {
        apiKey = await getAPIKey(providerType as keyof { groq?: string; gemini?: string; openai?: string; anthropic?: string });
    }

    const modelKey = `${providerType}Model` as keyof LLMConfig;
    const model = config[modelKey] as string | undefined;

    // Build Q&A prompt
    const qaPrompt = buildQASystemPrompt(input);

    // Use appropriate provider
    switch (providerType) {
        case 'groq':
            return groqProvider.generateQA(qaPrompt, apiKey, model);
        case 'gemini':
            return geminiProvider.generateQA(qaPrompt, apiKey, model);
        case 'openai':
            return openaiProvider.generateQA(qaPrompt, apiKey, model);
        case 'anthropic':
            return anthropicProvider.generateQA(qaPrompt, apiKey, model);
        case 'ollama':
            return ollamaProvider.generateQA(qaPrompt, undefined, config.ollamaEndpoint, config.ollamaModel);
        case 'chromeai':
            return chromeAIProvider.generateQA(qaPrompt);
        case 'textrank':
            return textRankProvider.generateQA(qaPrompt);
        default:
            throw new Error('Invalid provider for Q&A');
    }
}

function buildQASystemPrompt(input: QAInput): string {
    // Keep analysis brief
    const briefAnalysis = input.previousAnalysis?.summary
        ? input.previousAnalysis.summary.join('; ')
        : 'No analysis available';

    // Truncate content more aggressively for Q&A
    const contentPreview = input.pageContent.content.substring(0, 4000);

    return `Answer this question about a webpage.

Title: ${input.pageContent.title}

Content excerpt:
${contentPreview}

Summary: ${briefAnalysis}

Question: ${input.question}

Give a concise, direct answer based on the content. If not found, say so.`;
}

