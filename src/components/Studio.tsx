import React, { useState } from 'react';
import {
  Sparkles,
  Sliders,
  Play,
  Volume2,
  Trash2,
  Clipboard,
  Upload,
  Check,
  ChevronDown,
  Wand2,
  Mic2,
  Zap,
  Globe,
  Radio
} from 'lucide-react';
import { Voice, SpeechSettings } from '../types';
import { VOICES, SAMPLE_PROMPTS } from '../data/voices';
import { AudioPlayerVisualizer } from './AudioPlayerVisualizer';
import { generateClientSpeechAudio } from '../utils/audioUtils';

interface StudioProps {
  selectedVoice: Voice;
  setSelectedVoice: (voice: Voice) => void;
  onAudioGenerated: (item: {
    text: string;
    voiceId: string;
    voiceName: string;
    language: string;
    flag: string;
    gender: string;
    audioUrl: string;
    duration: number;
    settings: SpeechSettings;
  }) => void;
  isSavedCurrent: boolean;
  onSaveCurrent: () => void;
}

export const Studio: React.FC<StudioProps> = ({
  selectedVoice,
  setSelectedVoice,
  onAudioGenerated,
  isSavedCurrent,
  onSaveCurrent,
}) => {
  const [inputText, setInputText] = useState<string>(
    'Welcome to SpeechStudio. The future of natural voice synthesis is here. Transform any text into ultra-realistic studio speech in seconds.'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);

  // Audio settings
  const [settings, setSettings] = useState<SpeechSettings>({
    speed: 1.0,
    pitch: 0,
    emotion: 'natural',
    format: 'wav',
    sampleRate: 24000,
  });

  // Current generated audio output
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string | null>(null);
  const [currentDuration, setCurrentDuration] = useState<number>(0);
  const [currentProvider, setCurrentProvider] = useState<string>('Neural TTS');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const characterCount = inputText.length;
  const wordCount = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;

  // Handle sample selection
  const handleSelectSample = (sample: typeof SAMPLE_PROMPTS[0]) => {
    setInputText(sample.text);
    const matchedVoice = VOICES.find(v => v.id === sample.voiceId);
    if (matchedVoice) {
      setSelectedVoice(matchedVoice);
    }
  };

  // Paste text from clipboard
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setInputText(text);
    } catch {
      // Fallback
    }
  };

  // Upload .txt file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) setInputText(content);
    };
    reader.readAsText(file);
  };

  // Polish text using Gemini
  const handlePolishText = async () => {
    if (!inputText.trim()) return;
    setIsPolishing(true);
    try {
      const res = await fetch('/api/enhance-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: inputText }),
      });
      const data = await res.json();
      if (data.enhancedText) {
        setInputText(data.enhancedText);
      }
    } catch (err) {
      console.error('Polish error:', err);
    } finally {
      setIsPolishing(false);
    }
  };

  // Play instant sample preview for a voice
  const handleVoicePreview = async (voice: Voice, e: React.MouseEvent) => {
    e.stopPropagation();
    if (previewingVoiceId === voice.id) {
      setPreviewingVoiceId(null);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    setPreviewingVoiceId(voice.id);
    try {
      // Generate preview
      const previewRes = await generateClientSpeechAudio(
        voice.previewAudioText,
        voice.languageCode,
        1.0,
        1.0
      );
      const audio = new Audio(previewRes.audioUrl);
      audio.play();
      audio.onended = () => setPreviewingVoiceId(null);
    } catch {
      setPreviewingVoiceId(null);
    }
  };

  // Main Speech Generation Trigger
  const handleGenerate = async () => {
    if (!inputText.trim()) return;

    setIsGenerating(true);
    setStatusMessage('Synthesizing studio audio waveforms...');

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          voice: selectedVoice.id,
          speed: settings.speed,
          pitch: settings.pitch,
          emotion: settings.emotion,
          format: settings.format,
        }),
      });

      const data = await response.json();

      let finalAudioUrl = '';
      let duration = 0;
      let provider = 'Neural 24kHz Engine';

      if (data.audioDataUrl) {
        finalAudioUrl = data.audioDataUrl;
        duration = data.duration || 3;
        provider = data.provider || 'Gemini 3.1 TTS';
      } else {
        // Fallback to client synthesis
        const clientRes = await generateClientSpeechAudio(
          inputText,
          selectedVoice.languageCode,
          settings.speed,
          1 + settings.pitch / 100
        );
        finalAudioUrl = clientRes.audioUrl;
        duration = clientRes.duration;
        provider = 'Client Web Synthesis';
      }

      setCurrentAudioUrl(finalAudioUrl);
      setCurrentDuration(duration);
      setCurrentProvider(provider);
      setStatusMessage(null);

      // Add to history
      onAudioGenerated({
        text: inputText,
        voiceId: selectedVoice.id,
        voiceName: selectedVoice.name,
        language: selectedVoice.language,
        flag: selectedVoice.flag,
        gender: selectedVoice.gender,
        audioUrl: finalAudioUrl,
        duration: duration,
        settings: { ...settings },
      });
    } catch (err: any) {
      console.error('TTS Generation error:', err);
      // Fallback
      const clientRes = await generateClientSpeechAudio(
        inputText,
        selectedVoice.languageCode,
        settings.speed,
        1 + settings.pitch / 100
      );
      setCurrentAudioUrl(clientRes.audioUrl);
      setCurrentDuration(clientRes.duration);
      setCurrentProvider('Local Synth Fallback');
      setStatusMessage(null);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Sample presets bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider whitespace-nowrap flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-amber-400" /> Presets:
        </span>
        {SAMPLE_PROMPTS.map((sample, idx) => (
          <button
            key={idx}
            onClick={() => handleSelectSample(sample)}
            className="rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-300 hover:border-amber-500/40 hover:bg-zinc-800 hover:text-white transition-all whitespace-nowrap flex items-center gap-1.5"
          >
            <span className="text-[10px] text-amber-400/80 font-mono">[{sample.lang}]</span>
            <span>{sample.title}</span>
          </button>
        ))}
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Text Input & Editor (7 cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <div className="relative rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl backdrop-blur-xl flex flex-col flex-1">
            {/* Header & Tools */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-amber-400"></span>
                <h2 className="text-sm font-semibold text-white">Input Script / Text</h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="btn-polish-text"
                  onClick={handlePolishText}
                  disabled={isPolishing || !inputText.trim()}
                  className="flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-xs font-medium text-purple-300 hover:bg-purple-500/20 disabled:opacity-50 transition-all"
                  title="Enhance natural pauses and voice flow with Gemini AI"
                >
                  <Wand2 className={`h-3.5 w-3.5 ${isPolishing ? 'animate-spin' : ''}`} />
                  <span>{isPolishing ? 'Polishing...' : 'AI Enhance'}</span>
                </button>

                <button
                  id="btn-paste-clipboard"
                  onClick={handlePaste}
                  className="rounded-lg border border-zinc-800 bg-zinc-800/50 p-1.5 text-zinc-400 hover:text-white transition-colors"
                  title="Paste Clipboard"
                >
                  <Clipboard className="h-3.5 w-3.5" />
                </button>

                <label
                  htmlFor="file-upload-input"
                  className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-800/50 p-1.5 text-zinc-400 hover:text-white transition-colors"
                  title="Upload .txt"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <input
                    id="file-upload-input"
                    type="file"
                    accept=".txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                <button
                  id="btn-clear-text"
                  onClick={() => setInputText('')}
                  className="rounded-lg border border-zinc-800 bg-zinc-800/50 p-1.5 text-zinc-400 hover:text-red-400 transition-colors"
                  title="Clear"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Textarea */}
            <textarea
              id="studio-text-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Enter your script, dialogue, poem, article, or announcement here (English, Urdu, Hindi, Arabic, Spanish, French, etc.)..."
              className="w-full flex-1 min-h-[220px] resize-y bg-transparent text-sm leading-relaxed text-zinc-100 placeholder-zinc-500 focus:outline-none scrollbar-thin"
              dir="auto"
            />

            {/* Footer counters */}
            <div className="mt-3 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs font-mono text-zinc-500">
              <div className="flex items-center gap-3">
                <span>{characterCount} chars</span>
                <span>•</span>
                <span>{wordCount} words</span>
                <span>•</span>
                <span>~{Math.max(1, Math.round(wordCount / 2.5))} sec estimated</span>
              </div>
              <span className="text-[11px] text-zinc-600">Supports unlimited text</span>
            </div>
          </div>
        </div>

        {/* Right Column: Voice Selection & Tuning (5 cols) */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          {/* Voice Selector Card */}
          <div className="relative rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Mic2 className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">Voice Model</h3>
              </div>
              <span className="text-xs font-mono text-amber-400/90">{selectedVoice.language}</span>
            </div>

            {/* Selected Voice Display Button */}
            <div
              id="voice-selector-dropdown"
              onClick={() => setShowVoicePicker(!showVoicePicker)}
              className="group cursor-pointer rounded-xl border border-zinc-700/80 bg-zinc-800/60 p-3.5 hover:border-amber-500/50 hover:bg-zinc-800 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/30 text-2xl shadow-inner">
                    {selectedVoice.flag}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-white text-sm group-hover:text-amber-300 transition-colors">
                        {selectedVoice.name}
                      </h4>
                      <span className="rounded-full bg-zinc-700/60 px-2 py-0.5 text-[10px] text-zinc-300 capitalize">
                        {selectedVoice.gender}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">{selectedVoice.accent} • {selectedVoice.category}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => handleVoicePreview(selectedVoice, e)}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 hover:bg-amber-500 hover:text-zinc-950 transition-all"
                    title="Listen Preview"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <ChevronDown className={`h-4 w-4 text-zinc-400 transition-transform ${showVoicePicker ? 'rotate-180' : ''}`} />
                </div>
              </div>
            </div>

            {/* Voice Dropdown Picker Modal */}
            {showVoicePicker && (
              <div className="mt-3 max-h-60 overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-950 p-2 space-y-1.5 shadow-2xl z-20 scrollbar-thin">
                {VOICES.map((voice) => {
                  const isSelected = voice.id === selectedVoice.id;
                  return (
                    <div
                      key={voice.id}
                      onClick={() => {
                        setSelectedVoice(voice);
                        setShowVoicePicker(false);
                      }}
                      className={`flex items-center justify-between rounded-lg p-2.5 cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-amber-500/15 border border-amber-500/40 text-amber-300'
                          : 'hover:bg-zinc-900 text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg">{voice.flag}</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-white">{voice.name}</span>
                            <span className="text-[10px] text-zinc-500 font-mono">[{voice.language}]</span>
                          </div>
                          <p className="text-[11px] text-zinc-400">{voice.category} • {voice.gender}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={(e) => handleVoicePreview(voice, e)}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-zinc-300 hover:text-amber-400 transition-colors"
                        >
                          <Volume2 className="h-3 w-3" />
                        </button>
                        {isSelected && <Check className="h-4 w-4 text-amber-400" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tuning Controls */}
            <div className="mt-5 space-y-4 border-t border-zinc-800/80 pt-4">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-300">
                <span className="flex items-center gap-1.5">
                  <Sliders className="h-3.5 w-3.5 text-amber-400" /> Speech Rate / Speed
                </span>
                <span className="font-mono text-amber-400">{settings.speed.toFixed(1)}x</span>
              </div>
              <input
                id="slider-speed"
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={settings.speed}
                onChange={(e) => setSettings({ ...settings, speed: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />

              <div className="flex items-center justify-between text-xs font-medium text-zinc-300">
                <span>Pitch Shift</span>
                <span className="font-mono text-amber-400">{settings.pitch > 0 ? `+${settings.pitch}` : settings.pitch}%</span>
              </div>
              <input
                id="slider-pitch"
                type="range"
                min="-50"
                max="50"
                step="5"
                value={settings.pitch}
                onChange={(e) => setSettings({ ...settings, pitch: parseInt(e.target.value) })}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />

              {/* Emotion / Tone Mode */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-medium text-zinc-300">Tone & Emotion</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['natural', 'cheerful', 'serious', 'whisper', 'dramatic', 'energetic'] as const).map((emotion) => (
                    <button
                      key={emotion}
                      onClick={() => setSettings({ ...settings, emotion })}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium capitalize transition-all ${
                        settings.emotion === emotion
                          ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                          : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {emotion}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Primary Generate Button */}
            <div className="mt-5">
              <button
                id="btn-generate-audio"
                onClick={handleGenerate}
                disabled={isGenerating || !inputText.trim()}
                className="w-full relative overflow-hidden rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 p-3.5 text-center font-bold text-zinc-950 shadow-lg shadow-amber-500/25 hover:from-amber-400 hover:to-orange-400 active:scale-[0.99] disabled:opacity-50 transition-all"
              >
                <div className="flex items-center justify-center gap-2">
                  {isGenerating ? (
                    <>
                      <div className="h-4 w-4 rounded-full border-2 border-zinc-950 border-t-transparent animate-spin" />
                      <span>Synthesizing Voice...</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-5 w-5 fill-zinc-950" />
                      <span className="text-sm sm:text-base">Generate Audio Track</span>
                    </>
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Output Audio & Real-time Waveform Player */}
      <div className="mt-8">
        <AudioPlayerVisualizer
          audioUrl={currentAudioUrl}
          text={inputText}
          voiceName={selectedVoice.name}
          flag={selectedVoice.flag}
          duration={currentDuration}
          provider={currentProvider}
          onSaveToLibrary={currentAudioUrl ? onSaveCurrent : undefined}
          isSaved={isSavedCurrent}
        />
      </div>
    </div>
  );
};
