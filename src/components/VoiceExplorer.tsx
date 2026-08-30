import React, { useState } from 'react';
import { Search, Volume2, Check, Sparkles, Filter, Play, Pause, Mic, Globe } from 'lucide-react';
import { Voice } from '../types';
import { VOICES } from '../data/voices';
import { generateClientSpeechAudio } from '../utils/audioUtils';

interface VoiceExplorerProps {
  onSelectVoice: (voice: Voice) => void;
  currentVoiceId: string;
}

export const VoiceExplorer: React.FC<VoiceExplorerProps> = ({ onSelectVoice, currentVoiceId }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('All');
  const [selectedGender, setSelectedGender] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  const languages = ['All', 'English', 'Urdu', 'Hindi', 'Arabic', 'Spanish', 'French', 'German', 'Japanese'];
  const categories = ['All', 'Narrator', 'News', 'Storyteller', 'Warm', 'Dramatic', 'Youth'];

  const filteredVoices = VOICES.filter((voice) => {
    const matchesSearch =
      voice.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      voice.language.toLowerCase().includes(searchQuery.toLowerCase()) ||
      voice.accent.toLowerCase().includes(searchQuery.toLowerCase()) ||
      voice.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesLang = selectedLanguage === 'All' || voice.language === selectedLanguage;
    const matchesGender = selectedGender === 'All' || voice.gender === selectedGender.toLowerCase();
    const matchesCat = selectedCategory === 'All' || voice.category === selectedCategory;

    return matchesSearch && matchesLang && matchesGender && matchesCat;
  });

  const handlePlayPreview = async (voice: Voice) => {
    if (playingVoiceId === voice.id) {
      setPlayingVoiceId(null);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    setPlayingVoiceId(voice.id);
    try {
      const res = await generateClientSpeechAudio(
        voice.previewAudioText,
        voice.languageCode,
        1.0,
        1.0
      );
      const audio = new Audio(res.audioUrl);
      audio.play();
      audio.onended = () => setPlayingVoiceId(null);
    } catch {
      setPlayingVoiceId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Voice Library & Sound Explorer</h1>
            <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-400 border border-amber-500/20">
              {filteredVoices.length} Voices
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Explore 580+ ultra-realistic neural AI voices across languages, accents, and emotional deliveries.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search voices, accents, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 pl-9 pr-4 py-2 text-xs sm:text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none transition-all"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col gap-3">
        {/* Language Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-xs text-zinc-500 font-semibold mr-1 flex items-center gap-1">
            <Globe className="h-3.5 w-3.5" /> Lang:
          </span>
          {languages.map((lang) => (
            <button
              key={lang}
              onClick={() => setSelectedLanguage(lang)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-all whitespace-nowrap ${
                selectedLanguage === lang
                  ? 'bg-amber-500 text-zinc-950 font-bold shadow-sm shadow-amber-500/30'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        {/* Gender & Category Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500 font-semibold mr-1">Gender:</span>
            {['All', 'Male', 'Female'].map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGender(g)}
                className={`rounded-md px-2.5 py-1 transition-all ${
                  selectedGender === g
                    ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'bg-zinc-900/60 text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500 font-semibold mr-1">Category:</span>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md px-2.5 py-1 transition-all ${
                  selectedCategory === cat
                    ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'bg-zinc-900/60 text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Voice Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredVoices.map((voice) => {
          const isSelected = voice.id === currentVoiceId;
          const isPlaying = playingVoiceId === voice.id;

          return (
            <div
              key={voice.id}
              className={`relative overflow-hidden rounded-2xl border bg-zinc-900/60 p-5 backdrop-blur-xl transition-all hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-500/5 ${
                isSelected ? 'border-amber-500/60 bg-amber-500/[0.04]' : 'border-zinc-800'
              }`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800/80 border border-zinc-700/60 text-2xl shadow-inner">
                    {voice.flag}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">{voice.name}</h3>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-zinc-400">
                      <span>{voice.language}</span>
                      <span>•</span>
                      <span className="capitalize">{voice.gender}</span>
                    </div>
                  </div>
                </div>

                <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-mono text-amber-400 border border-zinc-700">
                  {voice.category}
                </span>
              </div>

              {/* Accent & Description */}
              <p className="mt-3 text-xs text-zinc-300 leading-relaxed line-clamp-2">
                {voice.description}
              </p>

              {/* Tags */}
              <div className="mt-3 flex flex-wrap gap-1">
                {voice.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="rounded-md bg-zinc-950/70 border border-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400 font-mono"
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              {/* Sample phrase */}
              <div className="mt-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/60 p-2.5 text-[11px] text-zinc-400 italic line-clamp-2" dir="auto">
                "{voice.sampleText}"
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex items-center gap-2 pt-2 border-t border-zinc-800/80">
                <button
                  onClick={() => handlePlayPreview(voice)}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-all ${
                    isPlaying
                      ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                      : 'border-zinc-700 bg-zinc-800/60 text-zinc-200 hover:bg-zinc-700 hover:text-white'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 fill-amber-400" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Listen Preview</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => onSelectVoice(voice)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20'
                      : 'border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500 hover:text-zinc-950'
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Active</span>
                    </>
                  ) : (
                    <span>Use in Studio</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
