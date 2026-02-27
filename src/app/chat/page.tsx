'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft,
    Mic,
    MicOff,
    Volume2,
    MessageSquare,
    LogOut,
    Activity,
    User,
    Zap,
    Radio
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// Configurable constants
const AUDIO_SAMPLE_RATE = 16000;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8765';
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8765/ws';

export default function ChatPage() {
    const router = useRouter();
    const { config } = useAppStore();

    // State
    const [isConnected, setIsConnected] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [transcription, setTranscription] = useState('');
    const [agentText, setAgentText] = useState('');
    const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
    const [status, setStatus] = useState('Prêt pour la connexion');
    const [volume, setVolume] = useState(0);

    // Refs for audio processing
    const wsRef = useRef<WebSocket | null>(null);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const audioQueueRef = useRef<ArrayBuffer[]>([]);
    const isPlayingRef = useRef(false);

    // --- Audio Playback ---
    const playAudioQueue = useCallback(async () => {
        if (isPlayingRef.current || audioQueueRef.current.length === 0) return;

        if (!audioCtxRef.current) {
            audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
                sampleRate: 24000, // Matching backend TTS sample rate
            });
        }

        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') await ctx.resume();

        isPlayingRef.current = true;
        setIsAgentSpeaking(true);

        while (audioQueueRef.current.length > 0) {
            const data = audioQueueRef.current.shift()!;
            const int16 = new Int16Array(data);
            const float32 = new Float32Array(int16.length);
            for (let i = 0; i < int16.length; i++) {
                float32[i] = int16[i] / 32768; // Int16 to Float32
            }

            const buffer = ctx.createBuffer(1, float32.length, 24000);
            buffer.getChannelData(0).set(float32);

            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);

            await new Promise((resolve) => {
                source.onended = resolve;
                source.start();
            });
        }

        isPlayingRef.current = false;
        setIsAgentSpeaking(false);
    }, []);

    // --- WebSocket Setup ---
    useEffect(() => {
        const connect = async () => {
            try {
                setStatus('Initialisation de la session...');

                // Start session via REST
                const res = await fetch(`${BACKEND_URL}/start-session`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(config),
                });

                if (!res.ok) throw new Error('Erreur session backend');
                const { session_id, websocket_url } = await res.json();

                // Connect WebSocket
                const ws = new WebSocket(websocket_url);
                ws.binaryType = 'arraybuffer';

                ws.onopen = () => {
                    setIsConnected(true);
                    setStatus('Agent connecté');
                };

                ws.onmessage = (event) => {
                    if (event.data instanceof ArrayBuffer) {
                        audioQueueRef.current.push(event.data);
                        playAudioQueue();
                    } else {
                        const msg = JSON.parse(event.data);
                        switch (msg.type) {
                            case 'transcription':
                                setTranscription(msg.text);
                                break;
                            case 'response.text':
                                setAgentText(msg.text);
                                break;
                            case 'audio.start':
                                setIsAgentSpeaking(true);
                                break;
                            case 'audio.end':
                                // Handled in audio player loop mostly
                                break;
                            case 'error':
                                setStatus(`Erreur: ${msg.message}`);
                                break;
                        }
                    }
                };

                ws.onclose = () => {
                    setIsConnected(false);
                    setStatus('Déconnecté');
                };

                wsRef.current = ws;
            } catch (err) {
                console.error(err);
                setStatus('Échec de la connexion');
            }
        };

        connect();

        return () => {
            wsRef.current?.close();
            stopRecording();
        };
    }, [config, playAudioQueue]);

    // --- Microphone Handling ---
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    sampleRate: AUDIO_SAMPLE_RATE,
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true
                }
            });

            const ctx = new AudioContext({ sampleRate: AUDIO_SAMPLE_RATE });
            const source = ctx.createMediaStreamSource(stream);
            const processor = ctx.createScriptProcessor(4096, 1, 1);

            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            source.connect(analyser);

            processor.onaudioprocess = (e) => {
                if (wsRef.current?.readyState === WebSocket.OPEN) {
                    const float32 = e.inputBuffer.getChannelData(0);
                    const int16 = new Int16Array(float32.length);
                    for (let i = 0; i < float32.length; i++) {
                        int16[i] = Math.max(-1, Math.min(1, float32[i])) * 32767;
                    }
                    wsRef.current.send(int16.buffer);

                    // Update volume visualization
                    analyser.getByteFrequencyData(dataArray);
                    const sum = dataArray.reduce((acc, val) => acc + val, 0);
                    const avg = sum / dataArray.length;
                    setVolume(avg);
                }
            };

            source.connect(processor);
            processor.connect(ctx.destination);

            mediaStreamRef.current = stream;
            audioCtxRef.current = ctx;
            processorRef.current = processor;
            setIsRecording(true);
        } catch (err) {
            console.error('Micro inaccessible:', err);
            setStatus('Micro inaccessible');
        }
    };

    const stopRecording = () => {
        processorRef.current?.disconnect();
        mediaStreamRef.current?.getTracks().forEach(t => t.stop());
        setIsRecording(false);
        setVolume(0);
    };

    const toggleRecording = () => {
        if (isRecording) stopRecording();
        else startRecording();
    };

    return (
        <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 lg:p-12 overflow-hidden selection:bg-blue-500/30">
            {/* Background Dynamics */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <motion.div
                    animate={{
                        scale: isRecording ? [1, 1.2, 1] : 1,
                        opacity: isRecording ? [0.1, 0.2, 0.1] : 0.05
                    }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vw] bg-blue-600/10 blur-[150px] rounded-full"
                />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-full w-px bg-gradient-to-b from-transparent via-white/5 to-transparent" />
            </div>

            {/* Top Navigation */}
            <nav className="fixed top-0 inset-x-0 z-50 p-6 flex items-center justify-between">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-white/40 hover:text-white transition-colors group"
                >
                    <div className="p-2 rounded-xl glass group-hover:bg-white/10 transition-colors">
                        <ArrowLeft size={16} />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Retour</span>
                </button>

                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass border-white/5">
                        <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse", isConnected ? "bg-green-500" : "bg-red-500")} />
                        <span className="text-[10px] font-bold tracking-widest uppercase text-white/60">
                            {isConnected ? 'En Ligne' : 'Hors Ligne'}
                        </span>
                    </div>
                    <button className="p-2 rounded-xl glass text-white/40 hover:text-white transition-colors">
                        <Radio size={16} />
                    </button>
                </div>
            </nav>

            {/* Main Content Area */}
            <div className="relative z-10 w-full max-w-lg flex flex-col items-center gap-12 pt-12">

                {/* Status indicator */}
                <div className="text-[10px] font-bold uppercase tracking-[0.3em] text-blue-400/60 flex items-center gap-2">
                    <Zap size={10} className="animate-pulse" />
                    {status}
                </div>

                {/* Visualizer Orb */}
                <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
                    {/* Pulsing rings */}
                    <AnimatePresence>
                        {isRecording && (
                            <>
                                <motion.div
                                    initial={{ scale: 1, opacity: 0 }}
                                    animate={{ scale: 1.5, opacity: 0.1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ repeat: Infinity, duration: 2 }}
                                    className="absolute inset-0 border border-blue-500/50 rounded-full"
                                />
                                <motion.div
                                    initial={{ scale: 1, opacity: 0 }}
                                    animate={{ scale: 2, opacity: 0.05 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ repeat: Infinity, duration: 3, delay: 0.5 }}
                                    className="absolute inset-0 border border-indigo-500/50 rounded-full"
                                />
                            </>
                        )}
                    </AnimatePresence>

                    {/* Central Circle */}
                    <motion.div
                        animate={{
                            scale: 1 + (volume / 255) * 0.5,
                            borderColor: isAgentSpeaking ? 'rgba(59, 130, 246, 0.8)' : 'rgba(255, 255, 255, 0.1)'
                        }}
                        className={cn(
                            "w-48 h-48 md:w-56 md:h-56 rounded-full glass border-2 flex flex-col items-center justify-center gap-4 relative z-10 shadow-[0_0_50px_rgba(0,0,0,0.5)]",
                            isAgentSpeaking && "bg-blue-600/10 shadow-[0_0_80px_rgba(59,130,246,0.2)]"
                        )}
                    >
                        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

                        {isAgentSpeaking ? (
                            <Activity size={48} className="text-blue-500 animate-pulse" />
                        ) : (
                            <User size={48} className={cn("transition-colors", isRecording ? "text-white" : "text-white/20")} />
                        )}

                        <div className="flex items-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((i) => (
                                <motion.div
                                    key={i}
                                    animate={{
                                        height: isRecording ? [4, 12, 4] : 4
                                    }}
                                    transition={{
                                        repeat: Infinity,
                                        duration: 0.5,
                                        delay: i * 0.1
                                    }}
                                    className={cn("w-1 rounded-full", isRecording ? "bg-blue-500" : "bg-white/10")}
                                />
                            ))}
                        </div>
                    </motion.div>
                </div>

                {/* Text Area */}
                <div className="w-full space-y-8 flex flex-col">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={transcription || 'waiting-user'}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex flex-col items-center text-center"
                        >
                            <div className="text-[9px] font-bold uppercase tracking-widest text-white/20 mb-3">Vous</div>
                            <p className={cn(
                                "text-lg font-medium tracking-tight h-14 overflow-hidden leading-snug transition-colors",
                                transcription ? "text-white/80" : "text-white/10"
                            )}>
                                {transcription || "Parlez maintenant..."}
                            </p>
                        </motion.div>
                    </AnimatePresence>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={agentText || 'waiting-agent'}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex flex-col items-center text-center"
                        >
                            <div className="text-[9px] font-bold uppercase tracking-widest text-blue-500/40 mb-3 italic">Agent</div>
                            <p className={cn(
                                "text-xl md:text-2xl font-black italic tracking-tight min-h-24 leading-tight transition-colors",
                                agentText ? "text-blue-400" : "text-white/5"
                            )}>
                                {agentText || "En attente de réponse..."}
                            </p>
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Controls */}
                <div className="pt-8 flex items-center gap-6">
                    <button
                        onClick={toggleRecording}
                        className={cn(
                            "group relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 active:scale-90",
                            isRecording
                                ? "bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.4)]"
                                : "bg-white text-black hover:scale-110 shadow-[0_20px_40px_rgba(0,0,0,0.3)]"
                        )}
                    >
                        {isRecording ? <MicOff size={28} /> : <Mic size={28} />}

                        {/* Visual ripple */}
                        {!isRecording && (
                            <div className="absolute -inset-1 border border-white/20 rounded-full animate-ping pointer-events-none" />
                        )}
                    </button>

                    <div className="flex items-center gap-2 p-1.5 rounded-2xl glass border-white/5">
                        <button className="p-3 rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition-all">
                            <Volume2 size={20} />
                        </button>
                        <button className="p-3 rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition-all">
                            <MessageSquare size={20} />
                        </button>
                    </div>
                </div>

            </div>

            {/* Footer / Info */}
            <footer className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-12 text-[9px] uppercase font-bold tracking-[0.3em] text-white/10">
                <span className="flex items-center gap-2 italic">
                    <Mic size={10} />
                    16kHz PCM
                </span>
                <span className="flex items-center gap-2 italic text-blue-500/30">
                    <Zap size={10} />
                    Low Latency
                </span>
            </footer>
        </div>
    );
}
