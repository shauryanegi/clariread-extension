import { BaseLLMProvider, PromptInput, StructuredOutput } from './base';
import { SYSTEM_PROMPT, buildPrompt } from '../utils/prompts';

export class AnthropicProvider extends BaseLLMProvider {
    name = 'Anthropic';
    requiresKey = true;
    isFree = false;

    private endpoint = 'https://api.anthropic.com/v1/messages';
    private defaultModel = 'claude-3-haiku-20240307';

    async generate(input: PromptInput, apiKey?: string, model?: string): Promise<StructuredOutput> {
        if (!apiKey) {
            throw new Error('Anthropic API key required');
        }

        const response = await fetch(this.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: model || this.defaultModel,
                max_tokens: 2000,
                system: SYSTEM_PROMPT,
                messages: [{
                    role: 'user',
                    content: buildPrompt(input.title, input.url, input.content)
                }]
            })
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Anthropic API error: ${response.status} - ${error}`);
        }

        const data = await response.json();
        const content = data.content?.[0]?.text;

        if (!content) {
            throw new Error('No content in Anthropic response');
        }

        return this.parseResponse(content);
    }

    async validateKey(apiKey: string): Promise<boolean> {
        try {
            const response = await fetch(this.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': apiKey,
                    'anthropic-version': '2023-06-01'
                },
                body: JSON.stringify({
                    model: this.defaultModel,
                    max_tokens: 5,
                    messages: [{ role: 'user', content: 'Hi' }]
                })
            });
            return response.ok;
        } catch {
            return false;
        }
    }

    async generateQA(prompt: string, apiKey?: string, model?: string): Promise<string> {
        if (!apiKey) throw new Error('Anthropic API key required');

        const response = await fetch(this.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: model || this.defaultModel,
                max_tokens: 1000,
                messages: [{ role: 'user', content: prompt }]
            })
        });

        if (!response.ok) throw new Error('Anthropic Q&A request failed');

        const data = await response.json();
        return data.content?.[0]?.text || 'Unable to generate answer';
    }
}

export const anthropicProvider = new AnthropicProvider();
