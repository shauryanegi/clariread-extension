// Audio summary using Web Speech API
// Provides text-to-speech for summaries - works offline, no API needed

export class AudioPlayer {
    private synth: SpeechSynthesis;
    private utterance: SpeechSynthesisUtterance | null = null;
    private isPlaying: boolean = false;
    private onStateChange?: (playing: boolean) => void;

    constructor() {
        this.synth = window.speechSynthesis;
    }

    setStateChangeCallback(callback: (playing: boolean) => void) {
        this.onStateChange = callback;
    }

    async speak(text: string, rate: number = 1.0): Promise<void> {
        // Cancel any existing speech
        this.stop();

        return new Promise((resolve, reject) => {
            this.utterance = new SpeechSynthesisUtterance(text);

            // Configure voice settings
            this.utterance.rate = rate;
            this.utterance.pitch = 1.0;
            this.utterance.volume = 1.0;

            // Try to find a good voice
            const voices = this.synth.getVoices();
            const preferredVoice = voices.find(v =>
                v.name.includes('Google') ||
                v.name.includes('Natural') ||
                v.name.includes('Enhanced')
            ) || voices.find(v => v.lang.startsWith('en')) || voices[0];

            if (preferredVoice) {
                this.utterance.voice = preferredVoice;
            }

            this.utterance.onstart = () => {
                this.isPlaying = true;
                this.onStateChange?.(true);
            };

            this.utterance.onend = () => {
                this.isPlaying = false;
                this.onStateChange?.(false);
                resolve();
            };

            this.utterance.onerror = (e) => {
                this.isPlaying = false;
                this.onStateChange?.(false);
                reject(e);
            };

            this.synth.speak(this.utterance);
        });
    }

    speakSummary(summary: string[], title?: string): Promise<void> {
        let text = '';

        if (title) {
            text += `Summary of: ${title}. `;
        }

        text += summary.join('. ');

        return this.speak(text);
    }

    pause(): void {
        if (this.isPlaying) {
            this.synth.pause();
            this.isPlaying = false;
            this.onStateChange?.(false);
        }
    }

    resume(): void {
        if (this.synth.paused) {
            this.synth.resume();
            this.isPlaying = true;
            this.onStateChange?.(true);
        }
    }

    stop(): void {
        this.synth.cancel();
        this.isPlaying = false;
        this.onStateChange?.(false);
    }

    togglePlayPause(): void {
        if (this.isPlaying) {
            this.pause();
        } else if (this.synth.paused) {
            this.resume();
        }
    }

    getIsPlaying(): boolean {
        return this.isPlaying;
    }

    isPaused(): boolean {
        return this.synth.paused;
    }

    static isSupported(): boolean {
        return 'speechSynthesis' in window;
    }
}

export const audioPlayer = new AudioPlayer();
