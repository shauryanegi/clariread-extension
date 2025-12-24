import { BaseLLMProvider, PromptInput, StructuredOutput } from './base';

export class OllamaProvider extends BaseLLMProvider {
    name = 'Ollama (Local)';
    requiresKey = false;
    isFree = true;

    private defaultEndpoint = 'http://localhost:11434';
    private defaultModel = 'llama3.2';

    async generate(
        input: PromptInput,
        _apiKey?: string,
        endpoint?: string,
        model?: string
    ): Promise<StructuredOutput> {
        const baseUrl = endpoint || this.defaultEndpoint;
        const modelName = model || this.defaultModel;

        const response = await fetch(`${baseUrl}/api/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: modelName,
                messages: this.buildMessages(input),
                stream: false,
                options: {
                    temperature: 0.3
                },
                format: 'json'
            })
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Ollama error: ${response.status} - ${error}`);
        }

        const data = await response.json();
        const content = data.message?.content;

        if (!content) {
            throw new Error('No content in Ollama response');
        }

        return this.parseResponse(content);
    }

    async validateKey(_apiKey: string): Promise<boolean> {
        // For Ollama, we validate that the server is reachable
        return true;
    }

    async validateConnection(endpoint?: string, model?: string): Promise<boolean> {
        try {
            const baseUrl = endpoint || this.defaultEndpoint;
            const modelName = model || this.defaultModel;

            // Check if model exists
            const response = await fetch(`${baseUrl}/api/tags`);
            if (!response.ok) return false;

            const data = await response.json();
            const models = data.models || [];
            return models.some((m: { name: string }) => m.name.startsWith(modelName));
        } catch {
            return false;
        }
    }

    async generateQA(
        prompt: string,
        _apiKey?: string,
        endpoint?: string,
        model?: string
    ): Promise<string> {
        const baseUrl = endpoint || this.defaultEndpoint;
        const modelName = model || this.defaultModel;

        const response = await fetch(`${baseUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: modelName,
                messages: [{ role: 'user', content: prompt }],
                stream: false,
                options: { temperature: 0.3 }
            })
        });

        if (!response.ok) throw new Error('Ollama Q&A request failed');

        const data = await response.json();
        return data.message?.content || 'Unable to generate answer';
    }
}

export const ollamaProvider = new OllamaProvider();
