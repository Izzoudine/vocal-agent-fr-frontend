'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Settings,
  Sparkles,
  MapPin,
  ChevronRight,
  Mic,
  Music,
  UserCheck,
  Zap
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const VOICES = {
  female: [
    { id: 'fr_FR-melo-voice1', name: 'Melo Sophie', label: 'Douce & Claire' },
    { id: 'fr_FR-melo-voice2', name: 'Melo Julie', label: 'Professionnelle' },
  ],
  male: [
    { id: 'fr_FR-melo-voice3', name: 'Melo Thomas', label: 'Calme & Posé' },
    { id: 'fr_FR-melo-voice4', name: 'Melo Julien', label: 'Dynamique' },
  ]
};

const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("glass rounded-2xl p-6 transition-all duration-300", className)}>
    {children}
  </div>
);

const Label = ({ children, icon: Icon }: { children: React.ReactNode; icon?: any }) => (
  <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-widest text-white/40">
    {Icon && <Icon size={14} />}
    {children}
  </div>
);

export default function ConfigPage() {
  const router = useRouter();
  const { config, setConfig } = useAppStore();
  const [loading, setLoading] = useState(false);

  const handleStart = () => {
    setLoading(true);
    // Add small delay for dramatic effect
    setTimeout(() => {
      router.push('/chat');
    }, 800);
  };

  return (
    <div className="min-h-screen bg-[#050505] selection:bg-blue-500/30">
      {/* Background Glows */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full pointer-events-none" />

      <main className="relative z-10 max-w-2xl mx-auto pt-24 pb-32 px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-[10px] font-bold tracking-widest uppercase mb-6 text-blue-400">
            <Zap size={10} className="fill-current" />
            AI Voice Agent v1.0
          </div>
          <h1 className="text-5xl md:text-6xl font-black tracking-tight mb-4 bg-gradient-to-b from-white to-white/40 bg-clip-text text-transparent italic">
            Configurateur Vocal
          </h1>
          <p className="text-white/40 text-sm max-w-md mx-auto leading-relaxed">
            Définissez l'identité et le contexte de votre agent pour une expérience conversationnelle sur mesure.
          </p>
        </motion.div>

        {/* Configuration Sections */}
        <div className="space-y-6">
          {/* Gender & Voice selection */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-l-4 border-blue-500/50">
              <Label icon={User}>Identité Vocale</Label>
              <div className="flex gap-4 p-1 bg-white/5 rounded-xl mb-6">
                {(['female', 'male'] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setConfig({ gender: g, voice_id: VOICES[g][0].id })}
                    className={cn(
                      "flex-1 py-3 rounded-lg text-sm font-bold transition-all duration-300",
                      config.gender === g
                        ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                        : "text-white/40 hover:text-white/60 hover:bg-white/5"
                    )}
                  >
                    {g === 'female' ? 'Féminin' : 'Masculin'}
                  </button>
                ))}
              </div>

              <Label icon={Music}>Modèle de voix</Label>
              <div className="grid grid-cols-2 gap-3">
                {VOICES[config.gender].map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setConfig({ voice_id: v.id })}
                    className={cn(
                      "p-4 rounded-xl border text-left transition-all duration-300",
                      config.voice_id === v.id
                        ? "border-blue-500/50 bg-blue-500/10"
                        : "border-white/10 bg-white/5 hover:border-white/20"
                    )}
                  >
                    <div className={cn("text-xs font-bold mb-1", config.voice_id === v.id ? "text-blue-400" : "text-white/40")}>
                      {v.label}
                    </div>
                    <div className="text-sm font-medium">{v.name}</div>
                  </button>
                ))}
              </div>
            </Card>
          </motion.div>

          {/* Personality Input */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <Label icon={Sparkles}>Personnalité</Label>
              <textarea
                value={config.personality}
                onChange={(e) => setConfig({ personality: e.target.value })}
                className="w-full h-24 bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white/80 focus:outline-none focus:border-blue-500/50 transition-colors resize-none placeholder:text-white/20"
                placeholder="Ex: Un expert en technologie passionné et serviable..."
              />
            </Card>
          </motion.div>

          {/* Situation Input */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <Label icon={MapPin}>Contexte / Scénario</Label>
              <input
                type="text"
                value={config.situation}
                onChange={(e) => setConfig({ situation: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white/80 focus:outline-none focus:border-blue-500/50 transition-colors placeholder:text-white/20"
                placeholder="Ex: Une réunion de planification stratégique..."
              />
            </Card>
          </motion.div>

          {/* Advanced Settings */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="flex items-center gap-4 text-white/40 hover:text-white/60 cursor-pointer text-[10px] font-bold uppercase tracking-widest pl-2 transition-colors">
              <Settings size={12} />
              Paramètres Avancés
            </div>
          </motion.div>

          {/* Start Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="pt-8"
          >
            <button
              onClick={handleStart}
              disabled={loading}
              className="group w-full relative h-16 bg-blue-600 rounded-2xl font-bold flex items-center justify-center gap-2 overflow-hidden hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <AnimatePresence mode="wait">
                {loading ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"
                  />
                ) : (
                  <motion.div
                    key="start"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2"
                  >
                    <span>Lancer la Conversation</span>
                    <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            </button>
          </motion.div>
        </div>
      </main>

      {/* Footer / Info */}
      <footer className="fixed bottom-8 left-1/2 -translate-x-1/2 text-white/20 text-[10px] uppercase font-bold tracking-[0.2em]">
        Low Latency Speech Pipeline • French Edition
      </footer>
    </div>
  );
}
