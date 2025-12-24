import { BaseLLMProvider, PromptInput, StructuredOutput } from './base';
import { SYSTEM_PROMPT, buildPrompt } from '../utils/prompts';

export class GeminiProvider extends BaseLLMProvider {
    name = 'Gemini (Free tier available)';
    requiresKey = true;
    isFree = true;

    private baseEndpoint = 'https://generativelanguage.googleapis.com/v1beta/models';
    private defaultModel = 'gemini-1.5-flash';

    async generate(input: PromptInput, apiKey?: string, model?: string): Promise<StructuredOutput> {
        if (!apiKey) {
            throw new Error('Gemini API key required. Get a free key at aistudio.google.com');
        }

        const modelToUse = model || this.defaultModel;
        const fullEndpoint = `${this.baseEndpoint}/${modelToUse}:generateContent`;

        const response = await fetch(`${fullEndpoint}?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `${SYSTEM_PROMPT}\n\n${buildPrompt(input.title, input.url, input.content)}`
                    }]
                }],
                generationConfig: {
                    temperature: 0.3,
                    maxOutputTokens: 2000,
                    responseMimeType: 'application/json'
                }
            })
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Gemini API error: ${response.status} - ${error}`);
        }

        const data = await response.json();
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!content) {
            throw new Error('No content in Gemini response');
        }

        return this.parseResponse(content);
    }

    async validateKey(apiKey: string): Promise<boolean> {
        try {
            const response = await fetch(`${this.baseEndpoint}/${this.defaultModel}:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: 'Hi' }] }],
                    generationConfig: { maxOutputTokens: 5 }
                })
            });
            return response.ok;
        } catch {
            return false;
        }
    }

    async generateQA(prompt: string, apiKey?: string, model?: string): Promise<string> {
        if (!apiKey) throw new Error('Gemini API key required');

        const modelToUse = model || this.defaultModel;
        const endpoint = `${this.baseEndpoint}/${modelToUse}:generateContent`;

        const response = await fetch(`${endpoint}?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.3, maxOutputTokens: 1000 }
            })
        });

        if (!response.ok) throw new Error('Gemini Q&A request failed');

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Unable to generate answer';
    }
}

export const geminiProvider = new GeminiProvider();
