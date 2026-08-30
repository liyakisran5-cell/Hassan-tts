import React, { useState } from 'react';
import { Users, Plus, Trash2, Volume2, Sparkles, Play, MessageSquare, RefreshCw, Layers } from 'lucide-react';
import { Voice, MultiSpeakerTurn, SpeechSettings } from '../types';
import { VOICES } from '../data/voices';
import { AudioPlayerVisualizer } from './AudioPlayerVisualizer';
import { generateClientSpeechAudio } from '../utils/audioUtils';

interface MultiSpeakerStudioProps {
  onAudioGenerated: (item: any) => void;
}

export const MultiSpeakerStudio: React.FC<MultiSpeakerStudioProps> = ({ onAudioGenerated }) => {
  const [speaker1Voice, setSpeaker1Voice] = useState<string>('kore-en-us');
  const [speaker2Voice, setSpeaker2Voice] = useState<string>('puck-en-us');

  const [turns, setTurns] = useState<MultiSpeakerTurn[]>([
    {
      id: '1',
      speaker: 'Alex (Host)',
      voiceId: 'kore-en-us',
      text: "Welcome to today's episode. We have an exciting discussion ahead about next-generation AI speech models."
    },
    {
      id: '2',
      speaker: 'Jordan (Guest)',
      voiceId: 'puck-en-us',
      text: "Thanks for having me Alex! The transition from robotic text-to-speech to emotionally aware synthetic voices has been phenomenal."
    },
    {
      id: '3',
      speaker: 'Alex (Host)',
      voiceId: 'kore-en-us',
      text: "Absolutely. With real-time latency and multi-speaker awareness, applications can now feel like genuine human dialogues."
    },
    {
      id: '4',
      speaker: 'Jordan (Guest)',
      voiceId: 'puck-en-us',
      text: "Precisely. Content creators can now generate entire podcasts, game narratives, and audio dramas in seconds."
    }
  ]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string | null>(null);
  const [currentDuration, setCurrentDuration] = useState<number>(0);
  const [currentProvider, setCurrentProvider] = useState<string>('Multi-Speaker Neural');

  const handleAddTurn = () => {
    const isEven = turns.length % 2 === 0;
    const newTurn: MultiSpeakerTurn = {
      id: Date.now().toString(),
      speaker: isEven ? 'Alex (Host)' : 'Jordan (Guest)',
      voiceId: isEven ? speaker1Voice : speaker2Voice,
      text: ''
    };
    setTurns([...turns, newTurn]);
  };

  const handleUpdateTurn = (id: string, text: string) => {
    setTurns(turns.map(t => t.id === id ? { ...t, text } : t));
  };

  const handleDeleteTurn = (id: string) => {
    if (turns.length <= 1) return;
    setTurns(turns.filter(t => t.id !== id));
  };

  const handleGenerateDialogue = async () => {
    const validTurns = turns.filter(t => t.text.trim().length > 0);
    if (validTurns.length === 0) return;

    setIsGenerating(true);

    try {
      const response = await fetch('/api/tts/multispeaker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          turns: validTurns.map(t => ({
            speaker: t.speaker,
            voice: t.voiceId,
            text: t.text
          }))
        })
      });

      const data = await response.json();

      let finalUrl = '';
      let dur = 0;

      if (data.audioDataUrl) {
        finalUrl = data.audioDataUrl;
        dur = data.duration || 6;
      } else {
        const fullScript = validTurns.map(t => `${t.speaker}: ${t.text}`).join('. ');
        const clientRes = await generateClientSpeechAudio(fullScript, 'en-US', 1.0, 1.0);
        finalUrl = clientRes.audioUrl;
        dur = clientRes.duration;
      }

      setCurrentAudioUrl(finalUrl);
      setCurrentDuration(dur);
      setCurrentProvider(data.provider || 'Gemini Multi-Speaker');

      onAudioGenerated({
        text: `Dialogue (${validTurns.length} turns): ${validTurns[0].text.substring(0, 40)}...`,
        voiceId: 'multi-speaker',
        voiceName: 'Multi-Speaker Conversation',
        language: 'Multilingual',
        flag: '🎭',
        gender: 'Duo',
        audioUrl: finalUrl,
        duration: dur,
        settings: { speed: 1.0, pitch: 0, emotion: 'natural', format: 'wav', sampleRate: 24000 },
        isMultiSpeaker: true,
      });
    } catch (err) {
      console.error('Multi-speaker synthesis error:', err);
      const fullScript = validTurns.map(t => `${t.speaker}: ${t.text}`).join('. ');
      const clientRes = await generateClientSpeechAudio(fullScript, 'en-US', 1.0, 1.0);
      setCurrentAudioUrl(clientRes.audioUrl);
      setCurrentDuration(clientRes.duration);
      setCurrentProvider('Local Dialogue Synth');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Multi-Speaker Dialogue Studio</h1>
            <span className="rounded-full bg-purple-500/10 px-2.5 py-0.5 text-xs font-semibold text-purple-400 border border-purple-500/20">
              Conversational AI
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Compose dynamic conversations, podcast co-host banter, interviews, and radio dramas with multiple distinct AI voices.
          </p>
        </div>
      </div>

      {/* Speaker Roles Configuration Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 backdrop-blur-xl">
        {/* Speaker 1 */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.03] p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Speaker 1 (Alex / Host)</span>
            <span className="text-xs text-zinc-400">Primary Voice</span>
          </div>
          <select
            value={speaker1Voice}
            onChange={(e) => setSpeaker1Voice(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-xs sm:text-sm text-white focus:border-amber-500 focus:outline-none"
          >
            {VOICES.map(v => (
              <option key={v.id} value={v.id}>
                {v.flag} {v.name} ({v.language} - {v.gender})
              </option>
            ))}
          </select>
        </div>

        {/* Speaker 2 */}
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/[0.03] p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Speaker 2 (Jordan / Guest)</span>
            <span className="text-xs text-zinc-400">Secondary Voice</span>
          </div>
          <select
            value={speaker2Voice}
            onChange={(e) => setSpeaker2Voice(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-xs sm:text-sm text-white focus:border-cyan-500 focus:outline-none"
          >
            {VOICES.map(v => (
              <option key={v.id} value={v.id}>
                {v.flag} {v.name} ({v.language} - {v.gender})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Script Builder */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-amber-400" /> Dialogue Timeline
          </h3>
          <button
            onClick={handleAddTurn}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-500 hover:text-white transition-all"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Dialogue Turn</span>
          </button>
        </div>

        <div className="space-y-3">
          {turns.map((turn, index) => {
            const isSpeaker1 = turn.speaker.includes('Alex') || index % 2 === 0;

            return (
              <div
                key={turn.id}
                className={`relative rounded-2xl border p-4 transition-all ${
                  isSpeaker1
                    ? 'border-amber-500/30 bg-zinc-900/80 pl-5'
                    : 'border-cyan-500/30 bg-zinc-900/80 pl-5'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        isSpeaker1 ? 'bg-amber-400' : 'bg-cyan-400'
                      }`}
                    />
                    <span className="text-xs font-bold text-white">{turn.speaker}</span>
                    <span className="text-[10px] text-zinc-500 font-mono">Turn #{index + 1}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeleteTurn(turn.id)}
                      disabled={turns.length <= 1}
                      className="text-zinc-500 hover:text-red-400 disabled:opacity-30 transition-colors p-1"
                      title="Delete Turn"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <textarea
                  value={turn.text}
                  onChange={(e) => handleUpdateTurn(turn.id, e.target.value)}
                  placeholder={`What does ${turn.speaker} say?`}
                  rows={2}
                  className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
                  dir="auto"
                />
              </div>
            );
          })}
        </div>

        {/* Generate Button */}
        <div className="pt-3">
          <button
            onClick={handleGenerateDialogue}
            disabled={isGenerating || turns.filter(t => t.text.trim()).length === 0}
            className="w-full rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 p-3.5 text-center font-bold text-zinc-950 shadow-lg shadow-amber-500/25 hover:from-amber-400 hover:to-orange-400 active:scale-[0.99] disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <div className="h-4 w-4 rounded-full border-2 border-zinc-950 border-t-transparent animate-spin" />
                <span>Synthesizing Dual-Speaker Dialogue...</span>
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5 fill-zinc-950" />
                <span>Generate Multi-Speaker Audio Track</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Output Visualizer */}
      <div className="mt-8">
        <AudioPlayerVisualizer
          audioUrl={currentAudioUrl}
          text={turns.map(t => `${t.speaker}: ${t.text}`).join(' ')}
          voiceName="Dual Speaker Dialogue"
          flag="🎭"
          duration={currentDuration}
          provider={currentProvider}
        />
      </div>
    </div>
  );
};
