import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Download,
  Copy,
  Check,
  Share2,
  Repeat,
  Sparkles,
  Sliders,
  FileAudio
} from 'lucide-react';
import { formatTime, downloadAudioFile } from '../utils/audioUtils';

interface AudioPlayerVisualizerProps {
  audioUrl: string | null;
  text: string;
  voiceName: string;
  flag?: string;
  duration?: number;
  provider?: string;
  onSaveToLibrary?: () => void;
  isSaved?: boolean;
}

export const AudioPlayerVisualizer: React.FC<AudioPlayerVisualizerProps> = ({
  audioUrl,
  text,
  voiceName,
  flag = '🎙️',
  duration = 0,
  provider = 'Neural TTS',
  onSaveToLibrary,
  isSaved = false,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(duration);
  const [volume, setVolume] = useState(0.9);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isLooping, setIsLooping] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync duration
  useEffect(() => {
    if (duration > 0) {
      setAudioDuration(duration);
    }
  }, [duration]);

  // Handle audio playback & visualizer loop
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;

    audio.src = audioUrl;
    audio.playbackRate = playbackRate;
    audio.volume = isMuted ? 0 : volume;

    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        setAudioDuration(audio.duration);
      }
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [audioUrl]);

  // Audio Canvas visualizer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const numBars = 48;
      const barWidth = width / numBars - 2;
      const progressRatio = audioDuration > 0 ? currentTime / audioDuration : 0;

      for (let i = 0; i < numBars; i++) {
        const barProgress = i / numBars;
        const isPast = barProgress <= progressRatio;

        // Dynamic frequency height
        let barHeight = 6;
        if (isPlaying) {
          const wave1 = Math.sin(phase + i * 0.35) * 0.5 + 0.5;
          const wave2 = Math.cos(phase * 1.5 + i * 0.2) * 0.5 + 0.5;
          const wave3 = Math.sin(phase * 0.8 + i * 0.6) * 0.5 + 0.5;
          barHeight = 8 + (wave1 * 0.4 + wave2 * 0.4 + wave3 * 0.2) * (height * 0.75);
        } else {
          // Static stylized waveform
          const staticWave = Math.sin(i * 0.25) * 0.35 + 0.5;
          barHeight = 6 + staticWave * 20;
        }

        const x = i * (barWidth + 2);
        const y = (height - barHeight) / 2;

        // Gradient styling
        const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
        if (isPast) {
          gradient.addColorStop(0, '#fbbf24'); // amber-400
          gradient.addColorStop(1, '#f59e0b'); // amber-500
        } else {
          gradient.addColorStop(0, '#3f3f46'); // zinc-700
          gradient.addColorStop(1, '#27272a'); // zinc-800
        }

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x, y, Math.max(2, barWidth), Math.max(4, barHeight), 3);
        ctx.fill();
      }

      if (isPlaying) {
        phase += 0.12;
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, currentTime, audioDuration]);

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => setIsPlaying(true)).catch(err => {
        console.error('Audio play error:', err);
      });
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const handleSkip = (seconds: number) => {
    if (!audioRef.current) return;
    const newTime = Math.max(0, Math.min(audioDuration, audioRef.current.currentTime + seconds));
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleSpeedChange = () => {
    const rates = [0.75, 1.0, 1.25, 1.5, 2.0];
    const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length;
    const newRate = rates[nextIdx];
    setPlaybackRate(newRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = newRate;
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    audioRef.current.volume = newMuted ? 0 : volume;
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    setIsMuted(false);
    if (audioRef.current) {
      audioRef.current.volume = newVol;
    }
  };

  const handleCopyTranscript = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!audioUrl) return;
    const cleanName = voiceName.toLowerCase().replace(/[^a-z0-9]/g, '-');
    downloadAudioFile(audioUrl, `speechstudio-${cleanName}-${Date.now()}.wav`);
  };

  if (!audioUrl) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-8 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-500">
          <FileAudio className="h-7 w-7" />
        </div>
        <h4 className="text-base font-semibold text-zinc-300">No Audio Generated Yet</h4>
        <p className="mt-1 text-xs text-zinc-500 max-w-md mx-auto">
          Type or select a text prompt above, pick a studio voice, and hit <strong className="text-amber-400 font-medium">Generate Audio</strong> to produce real-time sound with spectrum visualization.
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/90 bg-gradient-to-b from-zinc-900/90 to-zinc-950/90 p-5 sm:p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
      <audio ref={audioRef} loop={isLooping} />

      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/30 text-lg">
            {flag}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-white text-sm sm:text-base">{voiceName}</h3>
              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-400 border border-amber-500/20">
                {provider}
              </span>
            </div>
            <p className="text-xs text-zinc-400 line-clamp-1 max-w-md mt-0.5">"{text}"</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            id="btn-copy-transcript"
            onClick={handleCopyTranscript}
            title="Copy Transcript"
            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white transition-all"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Text'}</span>
          </button>

          {onSaveToLibrary && (
            <button
              id="btn-save-library"
              onClick={onSaveToLibrary}
              title="Save to Library"
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-all ${
                isSaved
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          )}

          <button
            id="btn-download-audio"
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 px-3 py-1.5 text-xs font-semibold text-zinc-950 shadow-md shadow-amber-500/20 hover:from-amber-400 hover:to-amber-500 transition-all"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download WAV</span>
          </button>
        </div>
      </div>

      {/* Real-time Spectrum Visualizer */}
      <div className="relative my-5 rounded-xl bg-zinc-950/70 border border-zinc-800/60 p-3 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={640}
          height={68}
          className="w-full h-16 sm:h-20 block cursor-pointer"
          onClick={togglePlayPause}
        />
        <div className="absolute top-2 right-3 flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping"></span>
          24kHz PCM HD
        </div>
      </div>

      {/* Scrub Bar & Time */}
      <div className="space-y-1.5">
        <input
          id="audio-progress-slider"
          type="range"
          min="0"
          max={audioDuration || 1}
          step="0.05"
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
        />
        <div className="flex justify-between text-xs font-mono text-zinc-400">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(audioDuration)}</span>
        </div>
      </div>

      {/* Main Playback Control Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        {/* Left: Speed & Loop */}
        <div className="flex items-center gap-2">
          <button
            id="btn-playback-rate"
            onClick={handleSpeedChange}
            className="rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-xs font-mono text-zinc-300 hover:border-zinc-700 hover:text-white transition-all"
          >
            {playbackRate}x
          </button>
          <button
            id="btn-toggle-loop"
            onClick={() => setIsLooping(!isLooping)}
            className={`rounded-lg border p-1.5 text-xs transition-all ${
              isLooping
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                : 'border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:text-zinc-200'
            }`}
            title="Toggle Loop"
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Center: Play / Pause Controls */}
        <div className="flex items-center gap-3">
          <button
            id="btn-skip-backward"
            onClick={() => handleSkip(-5)}
            title="Rewind 5s"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-all"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            id="btn-play-pause"
            onClick={togglePlayPause}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 text-zinc-950 shadow-lg shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all"
          >
            {isPlaying ? <Pause className="h-6 w-6 fill-zinc-950" /> : <Play className="h-6 w-6 fill-zinc-950 ml-0.5" />}
          </button>

          <button
            id="btn-skip-forward"
            onClick={() => handleSkip(5)}
            title="Forward 5s"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-all"
          >
            <RotateCw className="h-4 w-4" />
          </button>
        </div>

        {/* Right: Volume Slider */}
        <div className="flex items-center gap-2">
          <button
            id="btn-toggle-mute"
            onClick={toggleMute}
            className="text-zinc-400 hover:text-white transition-colors"
          >
            {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            id="audio-volume-slider"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="w-16 sm:w-20 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
          />
        </div>
      </div>
    </div>
  );
};
