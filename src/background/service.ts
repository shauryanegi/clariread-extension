// Enhanced Background Service Worker with Q&A support

import { browserAPI } from '../utils/browser';
import { generateWithConfig, generateQAWithConfig } from '../llm';
import { getConfig } from '../utils/storage';
import { StructuredOutput } from '../utils/prompts';

// Store page content for Q&A
let lastPageContent: { title: string; content: string; url: string } | null = null;
let lastAnalysis: StructuredOutput | null = null;

// Handle messages from panel and content script
browserAPI.runtime.onMessage.addListener((message: any, sender: any, _sendResponse: any) => {
    if (message.type === 'SUMMARIZE') {
        handleSummarize(message.tabId);
    } else if (message.type === 'CONTENT_EXTRACTED') {
        handleContentExtracted(message.data, sender.tab);
    } else if (message.type === 'QA_QUESTION') {
        handleQAQuestion(message.question, message.pageContent, message.previousAnalysis);
    }
    // Don't return true - we use sendMessage to respond, not sendResponse
});

// Handle context menu click
browserAPI.runtime.onInstalled.addListener(() => {
    browserAPI.contextMenus?.create({
        id: 'clariread-summarize',
        title: 'Analyze with ClariRead',
        contexts: ['page', 'selection']
    });
});

browserAPI.contextMenus?.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'clariread-summarize' && tab?.id) {
        handleSummarize(tab.id);
    }
});

// Handle action button click
browserAPI.action.onClicked.addListener(async (tab) => {
    if (tab.id) {
        // Open side panel on Chrome
        if (browserAPI.sidePanel?.open) {
            await browserAPI.sidePanel.open({ tabId: tab.id });
        }
    }
});

// Keyboard command listener
browserAPI.commands?.onCommand.addListener((command) => {
    if (command === 'summarize-page') {
        browserAPI.tabs.query({ active: true, currentWindow: true }).then(tabs => {
            if (tabs[0]?.id) {
                handleSummarize(tabs[0].id);
            }
        });
    }
});

async function handleSummarize(tabId: number) {
    try {
        // Inject content script and request extraction
        await browserAPI.scripting.executeScript({
            target: { tabId },
            files: ['dist/content/content.js']
        });

        // Send extraction request
        browserAPI.tabs.sendMessage(tabId, { type: 'EXTRACT_CONTENT' });
    } catch (error) {
        sendToPanel({
            type: 'EXTRACTION_ERROR',
            error: error instanceof Error ? error.message : 'Failed to extract content'
        });
    }
}

async function handleContentExtracted(
    data: { title: string; url: string; content: string; selectedText?: string },
    tab?: chrome.tabs.Tab
) {
    try {
        const config = await getConfig();
        console.log('[ClariRead] Using provider:', config.provider);
        console.log('[ClariRead] Content length:', data.content.length);

        // Store for Q&A
        lastPageContent = {
            title: data.title,
            content: data.selectedText || data.content,
            url: data.url
        };

        console.log('[ClariRead] Starting LLM request...');
        const startTime = Date.now();

        // Add timeout wrapper
        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout after 60s. Check your API key and network.')), 60000)
        );

        // Generate structured output with timeout
        const result = await Promise.race([
            generateWithConfig({
                title: data.title,
                url: data.url,
                content: data.selectedText || data.content
            }),
            timeoutPromise
        ]) as any;

        console.log('[ClariRead] LLM response received in', Date.now() - startTime, 'ms');

        // Store analysis for Q&A
        lastAnalysis = result;

        // Send result to panel with page content for Q&A
        sendToPanel({
            type: 'EXTRACTION_RESULT',
            data: {
                ...result,
                pageContent: lastPageContent
            }
        });
    } catch (error) {
        console.error('[ClariRead] Extraction error:', error);
        sendToPanel({
            type: 'EXTRACTION_ERROR',
            error: error instanceof Error ? error.message : 'Failed to analyze content'
        });
    }
}

async function handleQAQuestion(
    question: string,
    pageContent: { title: string; content: string; url: string },
    previousAnalysis: StructuredOutput
) {
    try {
        const answer = await generateQAWithConfig({
            question,
            pageContent,
            previousAnalysis
        });

        sendToPanel({
            type: 'QA_RESULT',
            answer
        });
    } catch (error) {
        console.error('Q&A error:', error);
        sendToPanel({
            type: 'QA_ERROR',
            error: error instanceof Error ? error.message : 'Failed to answer question'
        });
    }
}

async function sendToPanel(message: any) {
    try {
        // Try to send to side panel / popup
        await browserAPI.runtime.sendMessage(message);
    } catch {
        // Panel might not be open, that's okay
    }
}

console.log('ClariRead background service loaded');
