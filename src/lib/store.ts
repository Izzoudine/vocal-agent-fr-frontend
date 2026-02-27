import { create } from 'zustand';

export interface SessionConfig {
    voice_id: string;
    personality: string;
    situation: string;
    language: string;
    tts_engine: string;
    gender: 'male' | 'female';
}

interface AppStore {
    config: SessionConfig;
    setConfig: (config: Partial<SessionConfig>) => void;
}

export const useAppStore = create<AppStore>((set) => ({
    config: {
        voice_id: 'fr_FR-melo-voice1',
        personality: 'Tu es un assistant vocal intelligent, chaleureux et naturel.',
        situation: 'Conversation vocale en temps réel.',
        language: 'fr-FR',
        tts_engine: 'melo',
        gender: 'female',
    },
    setConfig: (newConfig) =>
        set((state) => ({
            config: { ...state.config, ...newConfig },
        })),
}));
