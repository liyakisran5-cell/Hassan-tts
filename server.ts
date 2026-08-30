import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Modality } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Lazy initializer for Gemini client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

// Map prebuilt voice name to Gemini accepted voices
function mapToGeminiVoice(voiceIdOrName?: string): string {
  if (!voiceIdOrName) return 'Kore';
  const lower = voiceIdOrName.toLowerCase();
  if (lower.includes('puck')) return 'Puck';
  if (lower.includes('charon')) return 'Charon';
  if (lower.includes('fenrir')) return 'Fenrir';
  if (lower.includes('zephyr')) return 'Zephyr';
  if (lower.includes('aoede')) return 'Aoede';
  if (lower.includes('kore')) return 'Kore';
  
  // Default mappings for characters
  if (lower.includes('zain') || lower.includes('mateo')) return 'Puck';
  if (lower.includes('aarav') || lower.includes('lukas')) return 'Charon';
  if (lower.includes('tariq')) return 'Fenrir';
  if (lower.includes('priya') || lower.includes('yuki')) return 'Zephyr';
  if (lower.includes('ayesha') || lower.includes('clara')) return 'Kore';

  return 'Kore';
}

// Generate RIFF WAV from PCM bytes
function createWavBuffer(pcmBuffer: Buffer, sampleRate: number = 24000, numChannels: number = 1): Buffer {
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // subchunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // 16 bits
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

// Server synthetic speech generator for fallback
function generateSynthesizedWav(text: string, speed: number = 1.0, pitch: number = 1.0): Buffer {
  const sampleRate = 24000;
  const duration = Math.max(1.5, (text.split(/\s+/).length * 0.42) / speed);
  const numSamples = Math.floor(sampleRate * duration);
  const pcmBuffer = Buffer.alloc(numSamples * 2);

  const baseFreq = 160 * pitch;
  const words = text.split(/\s+/);
  const wordInterval = numSamples / Math.max(1, words.length);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const wordProgress = (i % wordInterval) / wordInterval;
    const envelope = Math.sin(wordProgress * Math.PI) * Math.min(1, t * 5) * Math.min(1, (duration - t) * 5);

    const f0 = Math.sin(2 * Math.PI * baseFreq * t);
    const f1 = 0.5 * Math.sin(2 * Math.PI * (baseFreq * 2.2) * t);
    const f2 = 0.25 * Math.sin(2 * Math.PI * (baseFreq * 3.5) * t);
    const sampleValue = (f0 + f1 + f2) * envelope * 0.7;
    const clamped = Math.max(-1, Math.min(1, sampleValue));
    const intSample = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    pcmBuffer.writeInt16LE(Math.floor(intSample), i * 2);
  }

  return createWavBuffer(pcmBuffer, sampleRate);
}

// ---------------- API ROUTES ----------------

// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SpeechStudio AI Audio Engine',
    geminiKeyConfigured: !!process.env.GEMINI_API_KEY,
    timestamp: new Date().toISOString(),
  });
});

// GET /api/voices
app.get('/api/voices', (req, res) => {
  res.json({
    status: 'success',
    total: 15,
    voices: [
      { id: 'kore-en-us', name: 'Kore', language: 'English', code: 'en-US', gender: 'female', category: 'Narrator' },
      { id: 'puck-en-us', name: 'Puck', language: 'English', code: 'en-US', gender: 'male', category: 'Youth' },
      { id: 'zephyr-en-us', name: 'Zephyr', language: 'English', code: 'en-US', gender: 'female', category: 'Warm' },
      { id: 'fenrir-en-us', name: 'Fenrir', language: 'English', code: 'en-US', gender: 'male', category: 'Dramatic' },
      { id: 'charon-en-us', name: 'Charon', language: 'English', code: 'en-US', gender: 'male', category: 'News' },
      { id: 'aoede-en-gb', name: 'Aoede', language: 'English', code: 'en-GB', gender: 'female', category: 'Narrator' },
      { id: 'zain-ur-pk', name: 'Zain', language: 'Urdu', code: 'ur-PK', gender: 'male', category: 'Conversational' },
      { id: 'ayesha-ur-pk', name: 'Ayesha', language: 'Urdu', code: 'ur-PK', gender: 'female', category: 'Warm' },
      { id: 'aarav-hi-in', name: 'Aarav', language: 'Hindi', code: 'hi-IN', gender: 'male', category: 'News' },
      { id: 'priya-hi-in', name: 'Priya', language: 'Hindi', code: 'hi-IN', gender: 'female', category: 'Storyteller' },
      { id: 'tariq-ar-sa', name: 'Tariq', language: 'Arabic', code: 'ar-SA', gender: 'male', category: 'Dramatic' },
      { id: 'mateo-es-es', name: 'Mateo', language: 'Spanish', code: 'es-ES', gender: 'male', category: 'Conversational' },
      { id: 'clara-fr-fr', name: 'Clara', language: 'French', code: 'fr-FR', gender: 'female', category: 'Narrator' },
      { id: 'lukas-de-de', name: 'Lukas', language: 'German', code: 'de-DE', gender: 'male', category: 'News' },
      { id: 'yuki-ja-jp', name: 'Yuki', language: 'Japanese', code: 'ja-JP', gender: 'female', category: 'Warm' },
    ]
  });
});

// POST /api/tts - Main Text-to-Speech generation
app.post('/api/tts', async (req, res) => {
  try {
    const { text, voice = 'kore-en-us', speed = 1.0, pitch = 0, emotion = 'natural', format = 'wav' } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Text prompt is required.' });
    }

    const ai = getGeminiClient();
    const geminiVoice = mapToGeminiVoice(voice);

    if (ai) {
      try {
        // Construct emotion / style prompt wrapper
        let promptText = text.trim();
        if (emotion && emotion !== 'natural') {
          promptText = `Say with a ${emotion} tone: ${promptText}`;
        }

        const response = await ai.models.generateContent({
          model: 'gemini-3.1-flash-tts-preview',
          contents: [{ parts: [{ text: promptText }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: geminiVoice },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          const rawBuffer = Buffer.from(base64Audio, 'base64');
          const wavBuffer = createWavBuffer(rawBuffer, 24000, 1);
          const duration = rawBuffer.length / (24000 * 2);

          return res.json({
            success: true,
            provider: 'gemini-3.1-flash-tts',
            voice: geminiVoice,
            format: 'audio/wav',
            sampleRate: 24000,
            duration: Number(duration.toFixed(2)),
            audioBase64: wavBuffer.toString('base64'),
            audioDataUrl: `data:audio/wav;base64,${wavBuffer.toString('base64')}`,
          });
        }
      } catch (geminiError) {
        console.warn('Gemini TTS error, falling back to harmonic audio engine:', geminiError);
      }
    }

    // Fallback synthesizer
    const pitchMultiplier = 1 + (Number(pitch) || 0) / 100;
    const speedMultiplier = Number(speed) || 1.0;
    const wavBuffer = generateSynthesizedWav(text, speedMultiplier, pitchMultiplier);
    const duration = Math.max(1.5, (text.split(/\s+/).length * 0.42) / speedMultiplier);

    return res.json({
      success: true,
      provider: 'speechstudio-synthesizer',
      voice: geminiVoice,
      format: 'audio/wav',
      sampleRate: 24000,
      duration: Number(duration.toFixed(2)),
      audioBase64: wavBuffer.toString('base64'),
      audioDataUrl: `data:audio/wav;base64,${wavBuffer.toString('base64')}`,
      note: ai ? undefined : 'Running in local studio mode. Provide GEMINI_API_KEY in Secrets for neural models.',
    });
  } catch (error: any) {
    console.error('Error in /api/tts:', error);
    res.status(500).json({ error: error.message || 'Speech generation failed' });
  }
});

// GET /api/tts - Streaming binary audio for direct URL usage (e.g., <audio src="..."> or direct API consumption)
app.get('/api/tts', async (req, res) => {
  try {
    const text = (req.query.text as string) || 'Welcome to SpeechStudio Text to Speech API';
    const voice = (req.query.voice as string) || 'Kore';
    const speed = parseFloat((req.query.speed as string) || '1.0');
    const pitch = parseFloat((req.query.pitch as string) || '0');
    const emotion = (req.query.emotion as string) || 'natural';

    const ai = getGeminiClient();
    const geminiVoice = mapToGeminiVoice(voice);

    if (ai) {
      try {
        let promptText = text;
        if (emotion && emotion !== 'natural') {
          promptText = `Say with a ${emotion} tone: ${promptText}`;
        }

        const response = await ai.models.generateContent({
          model: 'gemini-3.1-flash-tts-preview',
          contents: [{ parts: [{ text: promptText }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: geminiVoice },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          const rawBuffer = Buffer.from(base64Audio, 'base64');
          const wavBuffer = createWavBuffer(rawBuffer, 24000, 1);

          res.setHeader('Content-Type', 'audio/wav');
          res.setHeader('Content-Length', wavBuffer.length);
          res.setHeader('Content-Disposition', 'inline; filename="speech.wav"');
          return res.send(wavBuffer);
        }
      } catch (err) {
        console.warn('Gemini GET TTS fallback triggered:', err);
      }
    }

    const pitchMultiplier = 1 + pitch / 100;
    const wavBuffer = generateSynthesizedWav(text, speed, pitchMultiplier);

    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', wavBuffer.length);
    res.setHeader('Content-Disposition', 'inline; filename="speech.wav"');
    return res.send(wavBuffer);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Audio stream failed' });
  }
});

// POST /api/tts/multispeaker - Multi-Speaker Conversation Synthesis
app.post('/api/tts/multispeaker', async (req, res) => {
  try {
    const { turns } = req.body; // array of { speaker, voice, text }
    if (!Array.isArray(turns) || turns.length === 0) {
      return res.status(400).json({ error: 'Dialogue turns array is required.' });
    }

    const ai = getGeminiClient();

    if (ai && turns.length === 2) {
      try {
        const speaker1 = turns[0];
        const speaker2 = turns[1];
        const speaker1Name = speaker1.speaker || 'Host';
        const speaker2Name = speaker2.speaker || 'Guest';

        const conversationPrompt = `TTS the following conversation between ${speaker1Name} and ${speaker2Name}:
${speaker1Name}: ${speaker1.text}
${speaker2Name}: ${speaker2.text}`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.1-flash-tts-preview',
          contents: [{ parts: [{ text: conversationPrompt }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: [
                  {
                    speaker: speaker1Name,
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: mapToGeminiVoice(speaker1.voice) },
                    },
                  },
                  {
                    speaker: speaker2Name,
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: mapToGeminiVoice(speaker2.voice || 'Puck') },
                    },
                  },
                ],
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          const rawBuffer = Buffer.from(base64Audio, 'base64');
          const wavBuffer = createWavBuffer(rawBuffer, 24000, 1);
          const duration = rawBuffer.length / (24000 * 2);

          return res.json({
            success: true,
            provider: 'gemini-3.1-flash-tts-multispeaker',
            duration: Number(duration.toFixed(2)),
            audioDataUrl: `data:audio/wav;base64,${wavBuffer.toString('base64')}`,
          });
        }
      } catch (geminiError) {
        console.warn('Gemini MultiSpeaker fallback:', geminiError);
      }
    }

    // Composite dialogue generation
    const fullText = turns.map((t: any) => `${t.speaker}: ${t.text}`).join('. ');
    const wavBuffer = generateSynthesizedWav(fullText, 1.0, 1.0);
    const duration = Math.max(2, (fullText.split(/\s+/).length * 0.42));

    return res.json({
      success: true,
      provider: 'speechstudio-multispeaker',
      duration: Number(duration.toFixed(2)),
      audioDataUrl: `data:audio/wav;base64,${wavBuffer.toString('base64')}`,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Multi-speaker generation failed' });
  }
});

// POST /api/enhance-text - AI Text Polish & Natural Punctuation Enhancer
app.post('/api/enhance-text', async (req, res) => {
  try {
    const { text, targetTone = 'engaging' } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text is required.' });
    }

    const ai = getGeminiClient();
    if (ai) {
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `You are an expert voice-over script writer. Rewrite the following text to make it flow naturally, smoothly, and expressively when read aloud by a Text-to-Speech voice. Add natural commas, ellipses for dramatic pauses, and clean conversational rhythm. Keep the core meaning and language intact. Return ONLY the enhanced text without preamble.

Text:
"""${text}"""`,
      });

      const enhanced = response.text?.trim() || text;
      return res.json({ enhancedText: enhanced });
    }

    // Local punctuation cleaner
    const cleaned = text
      .replace(/\s+/g, ' ')
      .replace(/([.!?])\s*/g, '$1 ')
      .trim();

    return res.json({ enhancedText: cleaned });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Text enhancement failed' });
  }
});

// ---------------- VITE & STATIC SERVING ----------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SpeechStudio Server active on http://0.0.0.0:${PORT}`);
  });
}

startServer();
