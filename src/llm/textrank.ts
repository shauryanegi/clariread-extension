// Enhanced TextRank provider - uses NLP-based extraction without LLM
// Works offline, no API key required, cross-browser compatible

import { BaseLLMProvider, PromptInput, StructuredOutput } from './base';

export class TextRankProvider extends BaseLLMProvider {
    name = 'Smart Extract (No AI)';
    requiresKey = false;
    isFree = true;

    async generate(input: PromptInput, _apiKey?: string): Promise<StructuredOutput> {
        const sentences = this.splitIntoSentences(input.content);

        if (sentences.length === 0) {
            return this.emptyResult();
        }

        // Score sentences using multiple signals
        const scoredSentences = sentences.map((sentence, index) => ({
            text: sentence,
            index,
            score: this.scoreSentence(sentence, sentences, input.title)
        }));

        // Sort by score
        const sortedByScore = [...scoredSentences].sort((a, b) => b.score - a.score);

        // Extract different types of content
        const summary = this.extractSummary(sortedByScore, sentences.length);
        const actionItems = this.extractActionItems(sentences);
        const keyFacts = this.extractKeyFacts(sentences);
        const claims = this.extractClaims(sentences);
        const questions = this.extractQuestions(sentences, input.content);

        return {
            analysis: {
                content_type: this.detectContentType(input.content, input.title),
                author_intent: this.detectIntent(input.content),
                credibility_score: this.estimateCredibility(sentences, input.content),
                credibility_reasoning: 'Estimated based on structure, sources cited, and language patterns.'
            },
            summary,
            action_items: actionItems,
            key_facts: keyFacts,
            claims_needing_verification: claims,
            open_questions: questions
        };
    }

    async generateQA(prompt: string, _apiKey?: string): Promise<string> {
        // Extract question from prompt
        const questionMatch = prompt.match(/Question:\s*(.+?)(?:\n|$)/i);
        const question = questionMatch?.[1]?.trim() || '';

        // Extract content from prompt
        const contentMatch = prompt.match(/Content excerpt:\s*([\s\S]+?)(?:Summary:|Question:|$)/i);
        const content = contentMatch?.[1]?.trim() || '';

        if (!question || !content) {
            return "I couldn't find relevant information to answer that question.";
        }

        // Find sentences most relevant to the question
        const sentences = this.splitIntoSentences(content);
        const questionWords = this.getKeywords(question.toLowerCase());

        const relevantSentences = sentences
            .map(sentence => ({
                text: sentence,
                relevance: this.calculateRelevance(sentence.toLowerCase(), questionWords)
            }))
            .filter(s => s.relevance > 0)
            .sort((a, b) => b.relevance - a.relevance)
            .slice(0, 3);

        if (relevantSentences.length === 0) {
            return "I couldn't find specific information about that in the content.";
        }

        return `Based on the content: ${relevantSentences.map(s => s.text).join(' ')}`;
    }

    async validateKey(_apiKey: string): Promise<boolean> {
        return true; // No key needed
    }

    private splitIntoSentences(text: string): string[] {
        // Split on sentence boundaries
        return text
            .split(/(?<=[.!?])\s+/)
            .map(s => s.trim())
            .filter(s => s.length > 20 && s.length < 500)
            .filter(s => !this.isBoilerplate(s));
    }

    private isBoilerplate(sentence: string): boolean {
        const boilerplatePatterns = [
            /^(cookie|privacy|terms|subscribe|sign up|log in|share|follow us)/i,
            /^(advertisement|sponsored|promoted)/i,
            /^(read more|continue reading|click here)/i,
            /^(copyright|all rights reserved)/i,
            /(newsletter|notification)/i
        ];
        return boilerplatePatterns.some(p => p.test(sentence));
    }

    private scoreSentence(sentence: string, allSentences: string[], title: string): number {
        let score = 0;
        const lowerSentence = sentence.toLowerCase();
        const lowerTitle = title.toLowerCase();

        // Position bonus (first sentences are often important)
        const index = allSentences.indexOf(sentence);
        if (index < 3) score += 3 - index;

        // Title word overlap
        const titleWords = this.getKeywords(lowerTitle);
        titleWords.forEach(word => {
            if (lowerSentence.includes(word)) score += 2;
        });

        // Length bonus (medium-length sentences often contain key info)
        if (sentence.length > 50 && sentence.length < 200) score += 1;

        // Contains numbers (often factual)
        if (/\d+/.test(sentence)) score += 1;

        // Contains quotes (often important)
        if (/[""]/.test(sentence)) score += 1;

        // Word frequency across document
        const sentenceWords = this.getKeywords(lowerSentence);
        const wordFrequency = this.getWordFrequency(allSentences.join(' ').toLowerCase());
        sentenceWords.forEach(word => {
            if (wordFrequency[word] && wordFrequency[word] > 2) {
                score += Math.min(wordFrequency[word] / 3, 2);
            }
        });

        return score;
    }

    private getKeywords(text: string): string[] {
        const stopWords = new Set([
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
            'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
            'should', 'may', 'might', 'must', 'shall', 'this', 'that', 'these',
            'those', 'it', 'its', 'as', 'from', 'about', 'into', 'through', 'than'
        ]);

        return text
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .split(/\s+/)
            .filter(word => word.length > 3 && !stopWords.has(word));
    }

    private getWordFrequency(text: string): Record<string, number> {
        const words = this.getKeywords(text);
        const freq: Record<string, number> = {};
        words.forEach(word => {
            freq[word] = (freq[word] || 0) + 1;
        });
        return freq;
    }

    private extractSummary(
        scoredSentences: Array<{ text: string; index: number; score: number }>,
        totalSentences: number
    ): string[] {
        // Take top sentences but maintain original order
        const topCount = Math.min(5, Math.ceil(totalSentences * 0.15));
        const topSentences = scoredSentences.slice(0, topCount);

        return topSentences
            .sort((a, b) => a.index - b.index)
            .map(s => s.text);
    }

    private extractActionItems(sentences: string[]): string[] {
        const actionPatterns = [
            /\b(should|must|need to|have to|ought to|required to)\b/i,
            /\b(recommend|advise|suggest|urge|encourage)\b/i,
            /\b(action|step|task|todo|do this)\b/i,
            /\b(deadline|by|before|until)\s+\d/i,
            /\b(call|contact|email|visit|check|review|submit)\b/i
        ];

        return sentences
            .filter(s => actionPatterns.some(p => p.test(s)))
            .slice(0, 5)
            .map(s => `ACTION: ${s}`);
    }

    private extractKeyFacts(sentences: string[]): string[] {
        const factPatterns = [
            /\b\d+%/,                           // Percentages
            /\$[\d,]+|\d+\s*(million|billion)/i, // Money
            /\b\d{4}\b/,                        // Years
            /\b\d+\s*(people|users|customers)/i, // Quantities
            /\baccording to\b/i,                // Citations
            /\b(study|research|data|survey|report)\s+(shows?|found|indicates?)/i
        ];

        return sentences
            .filter(s => factPatterns.some(p => p.test(s)))
            .slice(0, 5);
    }

    private extractClaims(sentences: string[]): string[] {
        const claimPatterns = [
            /\b(always|never|everyone|no one|all|none)\b/i,  // Absolutes
            /\b(best|worst|only|first|most)\b/i,              // Superlatives
            /\b(proven|guaranteed|definitely|certainly)\b/i,  // Certainty claims
            /\b(experts say|studies show|research proves)\b/i  // Appeal to authority without citation
        ];

        const claimSentences = sentences.filter(s =>
            claimPatterns.some(p => p.test(s)) &&
            !s.includes('according to') &&
            !s.includes('source:')
        );

        return claimSentences.slice(0, 3);
    }

    private extractQuestions(sentences: string[], fullContent: string): string[] {
        const questions: string[] = [];

        // Find actual questions in text
        const questionSentences = sentences.filter(s => s.endsWith('?'));
        questions.push(...questionSentences.slice(0, 2));

        // Generate implicit questions based on content gaps
        if (!fullContent.includes('source') && !fullContent.includes('according to')) {
            questions.push('What are the sources for these claims?');
        }

        if (questions.length === 0) {
            questions.push('What additional context would help understand this content?');
        }

        return questions.slice(0, 3);
    }

    private detectContentType(content: string, title: string): string {
        const lowerContent = content.toLowerCase();
        const lowerTitle = title.toLowerCase();

        if (/\b(how to|guide|tutorial|step)\b/i.test(lowerTitle)) return 'Tutorial';
        if (/\b(review|rating|stars)\b/i.test(lowerTitle)) return 'Review';
        if (/\b(opinion|editorial|column)\b/i.test(lowerTitle)) return 'Opinion';
        if (/\b(breaking|update|report)\b/i.test(lowerTitle)) return 'News';
        if (/\b(study|research|paper|journal)\b/i.test(lowerContent)) return 'Research';
        if (/\b(product|buy|price|sale)\b/i.test(lowerContent)) return 'Product';

        return 'Article';
    }

    private detectIntent(content: string): string {
        const lowerContent = content.toLowerCase();

        if (/\b(buy|purchase|order|subscribe)\b/i.test(lowerContent)) return 'Sell/Promote';
        if (/\b(learn|understand|explain|how)\b/i.test(lowerContent)) return 'Educate';
        if (/\b(breaking|happening|update)\b/i.test(lowerContent)) return 'Inform';
        if (/\b(should|must|wrong|right)\b/i.test(lowerContent)) return 'Persuade';

        return 'Inform';
    }

    private estimateCredibility(sentences: string[], fullContent: string): number {
        let score = 50; // Start neutral

        // Positive signals
        if (/\baccording to\b/i.test(fullContent)) score += 10;
        if (/\b(study|research|data)\b/i.test(fullContent)) score += 10;
        if (/\b(professor|expert|scientist|researcher)\b/i.test(fullContent)) score += 5;
        if (fullContent.includes('http') || fullContent.includes('source')) score += 5;

        // Negative signals
        if (/\b(amazing|incredible|unbelievable)\b/i.test(fullContent)) score -= 10;
        if (/\b(always|never|everyone)\b/i.test(fullContent)) score -= 5;
        if (/\b(click here|subscribe|buy now)\b/i.test(fullContent)) score -= 15;
        if (sentences.length < 5) score -= 10;

        return Math.max(10, Math.min(90, score));
    }

    private calculateRelevance(sentence: string, queryWords: string[]): number {
        let matches = 0;
        queryWords.forEach(word => {
            if (sentence.includes(word)) matches++;
        });
        return matches / queryWords.length;
    }

    private emptyResult(): StructuredOutput {
        return {
            analysis: {
                content_type: 'Unknown',
                author_intent: 'Unknown',
                credibility_score: 50,
                credibility_reasoning: 'Unable to analyze - insufficient content'
            },
            summary: ['Unable to extract meaningful content from this page.'],
            action_items: [],
            key_facts: [],
            claims_needing_verification: [],
            open_questions: ['Try selecting specific text to analyze.']
        };
    }
}

export const textRankProvider = new TextRankProvider();
