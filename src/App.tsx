/**
 * SpeechStudio AI - Text to Speech & Developer API Platform
 */

import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Studio } from './components/Studio';
import { VoiceExplorer } from './components/VoiceExplorer';
import { MultiSpeakerStudio } from './components/MultiSpeakerStudio';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ApiDocsPlayground } from './components/ApiDocsPlayground';
import { VOICES } from './data/voices';
import { Voice, SpeechHistoryItem } from './types';
import { Volume2, Sparkles, Terminal, ShieldCheck, Heart } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'studio' | 'voices' | 'multispeaker' | 'history' | 'api'>('studio');
  const [selectedVoice, setSelectedVoice] = useState<Voice>(VOICES[0]);
  const [historyItems, setHistoryItems] = useState<SpeechHistoryItem[]>([]);
  const [isSavedCurrent, setIsSavedCurrent] = useState(false);
  const [lastGeneratedItem, setLastGeneratedItem] = useState<SpeechHistoryItem | null>(null);

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('speechstudio_saved_audios');
      if (saved) {
        setHistoryItems(JSON.parse(saved));
      }
    } catch {
      // Ignored
    }
  }, []);

  // Listen to hash changes (e.g., #api)
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (hash === 'api' || hash === 'docs') {
        setActiveTab('api');
      } else if (hash === 'voices' || hash === 'library') {
        setActiveTab('voices');
      } else if (hash === 'dialogue' || hash === 'multispeaker') {
        setActiveTab('multispeaker');
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const saveHistoryToStorage = (items: SpeechHistoryItem[]) => {
    setHistoryItems(items);
    try {
      localStorage.setItem('speechstudio_saved_audios', JSON.stringify(items));
    } catch {
      // Storage quota
    }
  };

  const handleAudioGenerated = (item: any) => {
    const newItem: SpeechHistoryItem = {
      id: Date.now().toString(),
      text: item.text,
      voiceId: item.voiceId,
      voiceName: item.voiceName,
      language: item.language,
      flag: item.flag,
      gender: item.gender,
      audioUrl: item.audioUrl,
      duration: item.duration,
      timestamp: Date.now(),
      settings: item.settings,
      isMultiSpeaker: item.isMultiSpeaker,
    };
    setLastGeneratedItem(newItem);
    setIsSavedCurrent(false);
    const updated = [newItem, ...historyItems.slice(0, 49)];
    saveHistoryToStorage(updated);
  };

  const handleSaveCurrent = () => {
    setIsSavedCurrent(true);
  };

  const handleDeleteHistoryItem = (id: string) => {
    const updated = historyItems.filter((i) => i.id !== id);
    saveHistoryToStorage(updated);
  };

  const handleClearHistory = () => {
    saveHistoryToStorage([]);
  };

  const handleSelectVoiceFromExplorer = (voice: Voice) => {
    setSelectedVoice(voice);
    setActiveTab('studio');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          window.location.hash = tab === 'api' ? 'api' : '';
        }}
        savedCount={historyItems.length}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        {activeTab === 'studio' && (
          <Studio
            selectedVoice={selectedVoice}
            setSelectedVoice={setSelectedVoice}
            onAudioGenerated={handleAudioGenerated}
            isSavedCurrent={isSavedCurrent}
            onSaveCurrent={handleSaveCurrent}
          />
        )}

        {activeTab === 'voices' && (
          <VoiceExplorer
            onSelectVoice={handleSelectVoiceFromExplorer}
            currentVoiceId={selectedVoice.id}
          />
        )}

        {activeTab === 'multispeaker' && (
          <MultiSpeakerStudio onAudioGenerated={handleAudioGenerated} />
        )}

        {activeTab === 'history' && (
          <HistoryDrawer
            items={historyItems}
            onDeleteItem={handleDeleteHistoryItem}
            onClearAll={handleClearHistory}
            onSelectTrack={(track) => {
              const matched = VOICES.find((v) => v.id === track.voiceId);
              if (matched) setSelectedVoice(matched);
              setActiveTab('studio');
            }}
          />
        )}

        {activeTab === 'api' && <ApiDocsPlayground />}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 bg-zinc-950 py-8 text-center text-xs text-zinc-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-amber-400" />
            <span className="font-mono font-bold text-zinc-300">SpeechStudio AI Engine</span>
            <span>• Neural Text-to-Speech & Real-time Audio API</span>
          </div>

          <div className="flex items-center gap-4 font-mono text-[11px]">
            <button
              onClick={() => {
                setActiveTab('api');
                window.location.hash = 'api';
              }}
              className="text-cyan-400 hover:underline flex items-center gap-1"
            >
              <Terminal className="h-3 w-3" /> API Reference
            </button>
            <span className="text-zinc-700">|</span>
            <span className="text-zinc-400">24kHz PCM / MP3 / WAV</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
