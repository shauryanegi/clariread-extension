import { BaseLLMProvider, PromptInput, StructuredOutput } from './base';

export class GroqProvider extends BaseLLMProvider {
    name = 'Groq (Free)';
    requiresKey = true;
    isFree = true;

    private endpoint = 'https://api.groq.com/openai/v1/chat/completions';
    private defaultModel = 'llama-3.1-8b-instant';

    async generate(input: PromptInput, apiKey?: string, model?: string): Promise<StructuredOutput> {
        if (!apiKey) {
            throw new Error('Groq API key required. Get a free key at console.groq.com');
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
            throw new Error(`Groq API error: ${response.status} - ${error}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;

        if (!content) {
            throw new Error('No content in Groq response');
        }

        return this.parseResponse(content);
    }

    async validateKey(apiKey: string): Promise<boolean> {
        try {
            const response = await fetch(this.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: this.defaultModel,
                    messages: [{ role: 'user', content: 'Hi' }],
                    max_tokens: 5
                })
            });
            return response.ok;
        } catch {
            return false;
        }
    }

    async generateQA(prompt: string, apiKey?: string, model?: string): Promise<string> {
        if (!apiKey) throw new Error('Groq API key required');

        // Truncate prompt if too long (Groq has token limits)
        const truncatedPrompt = prompt.length > 6000 ? prompt.substring(0, 6000) + '...[truncated]' : prompt;

        const response = await fetch(this.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model || this.defaultModel,
                messages: [{ role: 'user', content: truncatedPrompt }],
                temperature: 0.3,
                max_tokens: 1000
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[ClariRead] Groq Q&A error:', response.status, errorText);
            throw new Error(`Groq Q&A failed: ${response.status}`);
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || 'Unable to generate answer';
    }
}

export const groqProvider = new GroqProvider();
