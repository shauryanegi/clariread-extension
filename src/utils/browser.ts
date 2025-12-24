// Cross-browser API abstraction
// Handles differences between Chrome and Firefox APIs

declare const chrome: typeof browser;
declare const browser: {
    runtime: any;
    storage: any;
    tabs: any;
    sidePanel?: any;
    contextMenus: any;
    action: any;
    commands?: any;
    scripting: any;
};

// Use browser API if available (Firefox), else chrome (Chrome)
export const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

// Storage abstraction
export const storage = {
    async get<T>(key: string): Promise<T | null> {
        return new Promise((resolve) => {
            browserAPI.storage.local.get(key, (result) => {
                resolve(result[key] ?? null);
            });
        });
    },

    async set<T>(key: string, value: T): Promise<void> {
        return new Promise((resolve) => {
            browserAPI.storage.local.set({ [key]: value }, () => {
                resolve();
            });
        });
    },

    async remove(key: string): Promise<void> {
        return new Promise((resolve) => {
            browserAPI.storage.local.remove(key, () => {
                resolve();
            });
        });
    }
};

// Message passing
export const messaging = {
    sendToBackground<T, R>(message: T): Promise<R> {
        return new Promise((resolve, reject) => {
            browserAPI.runtime.sendMessage(message, (response) => {
                if (browserAPI.runtime.lastError) {
                    reject(new Error(browserAPI.runtime.lastError.message));
                } else {
                    resolve(response);
                }
            });
        });
    },

    onMessage(
        callback: (message: unknown, sender: unknown, sendResponse: (response: unknown) => void) => boolean | void
    ) {
        browserAPI.runtime.onMessage.addListener(callback);
    }
};

// Tab utilities
export const tabs = {
    async getCurrentTab(): Promise<chrome.tabs.Tab | null> {
        return new Promise((resolve) => {
            browserAPI.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                resolve(tabs[0] ?? null);
            });
        });
    },

    async sendMessage<T, R>(tabId: number, message: T): Promise<R> {
        return new Promise((resolve, reject) => {
            browserAPI.tabs.sendMessage(tabId, message, (response) => {
                if (browserAPI.runtime.lastError) {
                    reject(new Error(browserAPI.runtime.lastError.message));
                } else {
                    resolve(response);
                }
            });
        });
    }
};
