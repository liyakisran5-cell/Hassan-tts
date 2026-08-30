export interface Voice {
  id: string;
  name: string;
  geminiVoice: string; // 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr' | 'Aoede'
  language: string;
  languageCode: string;
  country: string;
  flag: string;
  gender: 'male' | 'female' | 'neutral';
  category: 'Narrator' | 'Conversational' | 'News' | 'Storyteller' | 'Warm' | 'Dramatic' | 'Youth';
  accent: string;
  sampleText: string;
  previewAudioText: string;
  description: string;
  tags: string[];
}

export interface SpeechSettings {
  speed: number; // 0.5 to 2.0
  pitch: number; // -50 to 50
  emotion: 'natural' | 'cheerful' | 'serious' | 'whisper' | 'dramatic' | 'energetic';
  format: 'mp3' | 'wav';
  sampleRate: 24000 | 48000;
}

export interface SpeechHistoryItem {
  id: string;
  text: string;
  voiceId: string;
  voiceName: string;
  language: string;
  flag: string;
  gender: string;
  audioUrl: string;
  duration: number;
  timestamp: number;
  settings: SpeechSettings;
  isMultiSpeaker?: boolean;
}

export interface MultiSpeakerTurn {
  id: string;
  speaker: string;
  voiceId: string;
  text: string;
}

export interface ApiEndpointDoc {
  method: 'GET' | 'POST';
  path: string;
  description: string;
  params: {
    name: string;
    type: string;
    required: boolean;
    default?: string;
    description: string;
  }[];
  requestExample?: string;
  responseExample: string;
}
