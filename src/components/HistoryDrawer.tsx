import React, { useState } from 'react';
import { Bookmark, Play, Pause, Download, Trash2, Clock, Volume2, Search, Sparkles } from 'lucide-react';
import { SpeechHistoryItem } from '../types';
import { formatTime, downloadAudioFile } from '../utils/audioUtils';

interface HistoryDrawerProps {
  items: SpeechHistoryItem[];
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onSelectTrack: (item: SpeechHistoryItem) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  items,
  onDeleteItem,
  onClearAll,
  onSelectTrack,
}) => {
  const [search, setSearch] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);

  const filteredItems = items.filter(
    (item) =>
      item.text.toLowerCase().includes(search.toLowerCase()) ||
      item.voiceName.toLowerCase().includes(search.toLowerCase()) ||
      item.language.toLowerCase().includes(search.toLowerCase())
  );

  const handlePlayToggle = (item: SpeechHistoryItem) => {
    if (playingId === item.id) {
      if (audioEl) {
        audioEl.pause();
      }
      setPlayingId(null);
    } else {
      if (audioEl) {
        audioEl.pause();
      }
      const newAudio = new Audio(item.audioUrl);
      newAudio.play();
      newAudio.onended = () => setPlayingId(null);
      setAudioEl(newAudio);
      setPlayingId(item.id);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Saved Audio Library</h1>
            <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-400 border border-amber-500/20">
              {items.length} Tracks
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Access, play, and download your previously generated text-to-speech audio files.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-3">
            <button
              onClick={onClearAll}
              className="flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20 transition-all"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-500">
            <Bookmark className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold text-zinc-300">No Saved Audios Yet</h3>
          <p className="mt-1 text-xs text-zinc-500 max-w-sm mx-auto">
            When you generate voice tracks in Studio or Multi-Speaker modes, click "Save" to keep them here for quick replay and batch downloads.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const isPlaying = playingId === item.id;

            return (
              <div
                key={item.id}
                className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5 backdrop-blur-xl transition-all hover:border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                {/* Left Content */}
                <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                  <button
                    onClick={() => handlePlayToggle(item)}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all ${
                      isPlaying
                        ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/30'
                        : 'bg-zinc-800 text-zinc-200 hover:bg-amber-500 hover:text-zinc-950'
                    }`}
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5 fill-zinc-950" />
                    ) : (
                      <Play className="h-5 w-5 fill-current ml-0.5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm">{item.flag}</span>
                      <h4 className="font-semibold text-white text-xs sm:text-sm truncate">
                        {item.voiceName}
                      </h4>
                      <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-mono text-zinc-400">
                        {item.language}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-300 line-clamp-1 italic" dir="auto">
                      "{item.text}"
                    </p>
                  </div>
                </div>

                {/* Right Actions */}
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <span className="text-xs font-mono text-zinc-400 mr-2">
                    {formatTime(item.duration)}
                  </span>

                  <button
                    onClick={() => downloadAudioFile(item.audioUrl, `speechstudio-${item.id}.wav`)}
                    className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-zinc-700 hover:text-white transition-colors"
                    title="Download"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">WAV</span>
                  </button>

                  <button
                    onClick={() => onDeleteItem(item.id)}
                    className="rounded-lg border border-zinc-800 p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
