import { BaseLLMProvider, PromptInput, StructuredOutput } from './base';

export class OpenAIProvider extends BaseLLMProvider {
    name = 'OpenAI';
    requiresKey = true;
    isFree = false;

    private endpoint = 'https://api.openai.com/v1/chat/completions';
    private defaultModel = 'gpt-4o-mini';

    async generate(input: PromptInput, apiKey?: string, model?: string): Promise<StructuredOutput> {
        if (!apiKey) {
            throw new Error('OpenAI API key required');
        }

        const response = await fetch(this.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model || this.defaultModel,
                messages: this.buildMessages(input),
                temperature: 0.3,
                max_tokens: 2000,
                response_format: { type: 'json_object' }
            })
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`OpenAI API error: ${response.status} - ${error}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;

        if (!content) {
            throw new Error('No content in OpenAI response');
        }

        return this.parseResponse(content);
    }

    async validateKey(apiKey: string): Promise<boolean> {
        try {
            const response = await fetch('https://api.openai.com/v1/models', {
                headers: { 'Authorization': `Bearer ${apiKey}` }
            });
            return response.ok;
        } catch {
            return false;
        }
    }

    async generateQA(prompt: string, apiKey?: string, model?: string): Promise<string> {
        if (!apiKey) throw new Error('OpenAI API key required');

        const response = await fetch(this.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model || this.defaultModel,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.3,
                max_tokens: 1000
            })
        });

        if (!response.ok) throw new Error('OpenAI Q&A request failed');

        const data = await response.json();
        return data.choices?.[0]?.message?.content || 'Unable to generate answer';
    }
}

export const openaiProvider = new OpenAIProvider();
