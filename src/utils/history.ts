// History storage system for ClariRead
// Stores past analyses in IndexedDB for persistence and searchability

import { StructuredOutput, AnalysisMetadata } from './prompts';

export interface HistoryEntry {
    id: string;
    url: string;
    title: string;
    favicon?: string;
    timestamp: number;
    analysis: StructuredOutput;
    pageContent?: string; // Truncated for storage
}

const DB_NAME = 'clariread';
const STORE_NAME = 'history';
const DB_VERSION = 1;

class HistoryDB {
    private db: IDBDatabase | null = null;

    async init(): Promise<void> {
        if (this.db) return;

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => reject(request.error);

            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;

                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                    store.createIndex('timestamp', 'timestamp', { unique: false });
                    store.createIndex('url', 'url', { unique: false });
                    store.createIndex('title', 'title', { unique: false });
                }
            };
        });
    }

    async addEntry(entry: Omit<HistoryEntry, 'id' | 'timestamp'>): Promise<HistoryEntry> {
        await this.init();

        const fullEntry: HistoryEntry = {
            ...entry,
            id: crypto.randomUUID(),
            timestamp: Date.now(),
            // Truncate content to save space
            pageContent: entry.pageContent?.substring(0, 5000)
        };

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.add(fullEntry);

            request.onsuccess = () => resolve(fullEntry);
            request.onerror = () => reject(request.error);
        });
    }

    async getRecent(limit: number = 20): Promise<HistoryEntry[]> {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const index = store.index('timestamp');
            const request = index.openCursor(null, 'prev');

            const entries: HistoryEntry[] = [];

            request.onsuccess = (event) => {
                const cursor = (event.target as IDBRequest).result;
                if (cursor && entries.length < limit) {
                    entries.push(cursor.value);
                    cursor.continue();
                } else {
                    resolve(entries);
                }
            };

            request.onerror = () => reject(request.error);
        });
    }

    async search(query: string): Promise<HistoryEntry[]> {
        await this.init();
        const lowerQuery = query.toLowerCase();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.getAll();

            request.onsuccess = () => {
                const all = request.result as HistoryEntry[];
                const matches = all.filter(entry =>
                    entry.title.toLowerCase().includes(lowerQuery) ||
                    entry.url.toLowerCase().includes(lowerQuery) ||
                    entry.analysis.summary.some(s => s.toLowerCase().includes(lowerQuery))
                ).sort((a, b) => b.timestamp - a.timestamp);

                resolve(matches.slice(0, 20));
            };

            request.onerror = () => reject(request.error);
        });
    }

    async getEntry(id: string): Promise<HistoryEntry | null> {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => reject(request.error);
        });
    }

    async deleteEntry(id: string): Promise<void> {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async clearAll(): Promise<void> {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.clear();

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async getCount(): Promise<number> {
        await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.count();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
}

export const historyDB = new HistoryDB();
