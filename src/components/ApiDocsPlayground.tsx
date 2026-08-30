import React, { useState } from 'react';
import {
  Terminal,
  Code2,
  Copy,
  Check,
  Play,
  Send,
  Sparkles,
  Zap,
  Globe,
  Layers,
  CheckCircle2,
  ExternalLink,
  Volume2
} from 'lucide-react';
import { VOICES } from '../data/voices';

export const ApiDocsPlayground: React.FC = () => {
  const [selectedEndpoint, setSelectedEndpoint] = useState<'post-tts' | 'get-tts' | 'get-voices' | 'post-multispeaker'>('post-tts');
  const [activeCodeTab, setActiveCodeTab] = useState<'curl' | 'javascript' | 'python' | 'nodejs' | 'php' | 'html'>('curl');
  const [copiedCode, setCopiedCode] = useState(false);

  // Playground tester state
  const [testText, setTestText] = useState('Hello world! SpeechStudio API provides high quality voice generation.');
  const [testVoice, setTestVoice] = useState('kore-en-us');
  const [testSpeed, setTestSpeed] = useState(1.0);
  const [testPitch, setTestPitch] = useState(0);
  const [testEmotion, setTestEmotion] = useState('natural');

  const [isRunningTest, setIsRunningTest] = useState(false);
  const [testResponseStatus, setTestResponseStatus] = useState<number | null>(null);
  const [testResponseTime, setTestResponseTime] = useState<number | null>(null);
  const [testResponseBody, setTestResponseBody] = useState<string | null>(null);
  const [testAudioUrl, setTestAudioUrl] = useState<string | null>(null);

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://speechstudio.ai';

  // Run live API test from the playground
  const handleRunApiTest = async () => {
    setIsRunningTest(true);
    setTestResponseStatus(null);
    setTestResponseBody(null);
    setTestAudioUrl(null);
    const startTime = performance.now();

    try {
      if (selectedEndpoint === 'get-tts') {
        const url = `${baseUrl}/api/tts?text=${encodeURIComponent(testText)}&voice=${encodeURIComponent(testVoice)}&speed=${testSpeed}&pitch=${testPitch}&emotion=${testEmotion}`;
        const res = await fetch(url);
        const endTime = performance.now();
        setTestResponseStatus(res.status);
        setTestResponseTime(Math.round(endTime - startTime));

        if (res.ok) {
          const blob = await res.blob();
          const audioUrl = URL.createObjectURL(blob);
          setTestAudioUrl(audioUrl);
          setTestResponseBody(JSON.stringify({
            status: 'success',
            contentType: res.headers.get('content-type'),
            contentLength: `${blob.size} bytes`,
            streamUrl: url
          }, null, 2));
        } else {
          setTestResponseBody(await res.text());
        }
      } else if (selectedEndpoint === 'get-voices') {
        const res = await fetch(`${baseUrl}/api/voices`);
        const endTime = performance.now();
        setTestResponseStatus(res.status);
        setTestResponseTime(Math.round(endTime - startTime));
        const data = await res.json();
        setTestResponseBody(JSON.stringify(data, null, 2));
      } else {
        // POST /api/tts
        const res = await fetch(`${baseUrl}/api/tts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: testText,
            voice: testVoice,
            speed: testSpeed,
            pitch: testPitch,
            emotion: testEmotion,
            format: 'wav'
          })
        });
        const endTime = performance.now();
        setTestResponseStatus(res.status);
        setTestResponseTime(Math.round(endTime - startTime));

        const data = await res.json();
        setTestResponseBody(JSON.stringify({
          success: data.success,
          provider: data.provider,
          voice: data.voice,
          duration: data.duration,
          format: data.format,
          sampleRate: data.sampleRate,
          audioBase64: `${(data.audioBase64 || '').substring(0, 80)}... (truncated)`
        }, null, 2));

        if (data.audioDataUrl) {
          setTestAudioUrl(data.audioDataUrl);
        }
      }
    } catch (err: any) {
      setTestResponseStatus(500);
      setTestResponseBody(JSON.stringify({ error: err.message || 'Request failed' }, null, 2));
    } finally {
      setIsRunningTest(false);
    }
  };

  // Generate code snippet
  const getSnippet = () => {
    if (selectedEndpoint === 'get-tts') {
      const getUrl = `${baseUrl}/api/tts?text=${encodeURIComponent(testText)}&voice=${testVoice}&speed=${testSpeed}`;
      switch (activeCodeTab) {
        case 'curl':
          return `# Direct audio binary download / stream
curl -X GET "${getUrl}" -o "speech.wav"`;
        case 'javascript':
          return `// Direct Audio stream playback
const audio = new Audio("${getUrl}");
audio.play();`;
        case 'html':
          return `<!-- HTML5 Direct Audio Embed -->
<audio controls autoplay src="${getUrl}">
  Your browser does not support the audio element.
</audio>`;
        case 'python':
          return `import requests

url = "${getUrl}"
response = requests.get(url)

with open("output.wav", "wb") as f:
    f.write(response.content)
print("Saved audio to output.wav")`;
        case 'nodejs':
          return `const fs = require('fs');
const axios = require('axios');

async function downloadSpeech() {
  const response = await axios({
    url: '${getUrl}',
    method: 'GET',
    responseType: 'stream'
  });
  response.data.pipe(fs.createWriteStream('speech.wav'));
}
downloadSpeech();`;
        case 'php':
          return `<?php
$url = "${getUrl}";
$audioData = file_get_contents($url);
file_put_contents("speech.wav", $audioData);
echo "Audio saved successfully!";
?>`;
      }
    }

    // POST /api/tts snippets
    switch (activeCodeTab) {
      case 'curl':
        return `curl -X POST "${baseUrl}/api/tts" \\
  -H "Content-Type: application/json" \\
  -d '{
    "text": "${testText.replace(/"/g, '\\"')}",
    "voice": "${testVoice}",
    "speed": ${testSpeed},
    "pitch": ${testPitch},
    "emotion": "${testEmotion}",
    "format": "wav"
  }'`;

      case 'javascript':
        return `// JavaScript / TypeScript (Fetch)
async function generateSpeech() {
  const response = await fetch("${baseUrl}/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: "${testText.replace(/"/g, '\\"')}",
      voice: "${testVoice}",
      speed: ${testSpeed},
      pitch: ${testPitch},
      emotion: "${testEmotion}",
      format: "wav"
    })
  });

  const data = await response.json();
  console.log("Duration:", data.duration);

  // Play audio directly
  const audio = new Audio(data.audioDataUrl);
  audio.play();
}

generateSpeech();`;

      case 'python':
        return `import requests
import base64

payload = {
    "text": "${testText.replace(/"/g, '\\"')}",
    "voice": "${testVoice}",
    "speed": ${testSpeed},
    "pitch": ${testPitch},
    "emotion": "${testEmotion}",
    "format": "wav"
}

response = requests.post("${baseUrl}/api/tts", json=payload)
data = response.json()

# Save base64 audio to WAV file
audio_bytes = base64.b64decode(data["audioBase64"])
with open("speech.wav", "wb") as f:
    f.write(audio_bytes)

print(f"Generated {data['duration']}s audio successfully.")`;

      case 'nodejs':
        return `const axios = require('axios');
const fs = require('fs');

async function synthesize() {
  const response = await axios.post('${baseUrl}/api/tts', {
    text: '${testText.replace(/'/g, "\\'")}',
    voice: '${testVoice}',
    speed: ${testSpeed},
    pitch: ${testPitch},
    emotion: '${testEmotion}'
  });

  const buffer = Buffer.from(response.data.audioBase64, 'base64');
  fs.writeFileSync('speech.wav', buffer);
  console.log('Audio file speech.wav created!');
}

synthesize();`;

      case 'php':
        return `<?php
$ch = curl_init("${baseUrl}/api/tts");
$payload = json_encode([
  "text" => "${testText}",
  "voice" => "${testVoice}",
  "speed" => ${testSpeed},
  "pitch" => ${testPitch},
  "emotion" => "${testEmotion}"
]);

curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type:application/json']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$result = curl_exec($ch);
curl_close($ch);

$data = json_decode($result, true);
file_put_contents("speech.wav", base64_decode($data['audioBase64']));
echo "Audio saved!";
?>`;

      case 'html':
        return `<!-- Direct stream with <audio> -->
<audio controls src="${baseUrl}/api/tts?text=${encodeURIComponent(testText)}&voice=${testVoice}">
  Your browser does not support audio.
</audio>`;
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(getSnippet());
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/40 via-zinc-900/80 to-zinc-950 p-6 sm:p-8 backdrop-blur-xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-mono font-semibold text-cyan-400 border border-cyan-500/30">
                REST API v1.0
              </span>
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-mono font-semibold text-emerald-400 border border-emerald-500/30">
                Unlimited Requests
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              SpeechStudio Text-to-Speech API Reference
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Programmatically convert text to natural human-like speech. Access 580+ AI voices, real-time binary audio streaming, customizable cadence, and emotional tones through simple HTTP requests.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 text-center">
              <div className="text-lg font-bold text-cyan-400 font-mono">24kHz / 48kHz</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Audio Quality</div>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 text-center">
              <div className="text-lg font-bold text-amber-400 font-mono">&lt; 350ms</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Avg Latency</div>
            </div>
          </div>
        </div>
      </div>

      {/* Endpoint Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-zinc-800 scrollbar-none">
        <button
          onClick={() => setSelectedEndpoint('post-tts')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
            selectedEndpoint === 'post-tts'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
              : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
          }`}
        >
          <span className="rounded bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 text-[10px] font-mono font-bold">
            POST
          </span>
          <span className="font-mono">/api/tts</span>
        </button>

        <button
          onClick={() => setSelectedEndpoint('get-tts')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
            selectedEndpoint === 'get-tts'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
              : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
          }`}
        >
          <span className="rounded bg-blue-500/20 text-blue-400 px-1.5 py-0.5 text-[10px] font-mono font-bold">
            GET
          </span>
          <span className="font-mono">/api/tts (Audio Stream)</span>
        </button>

        <button
          onClick={() => setSelectedEndpoint('get-voices')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
            selectedEndpoint === 'get-voices'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
              : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
          }`}
        >
          <span className="rounded bg-blue-500/20 text-blue-400 px-1.5 py-0.5 text-[10px] font-mono font-bold">
            GET
          </span>
          <span className="font-mono">/api/voices</span>
        </button>
      </div>

      {/* Main Grid: Interactive Playground (Left) & Code Snippets (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive API Tester Console (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl backdrop-blur-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Live API Request Builder</h3>
              </div>
              <span className="text-xs font-mono text-zinc-500">Interactive Tester</span>
            </div>

            {/* Params fields */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-zinc-400 mb-1 block">Text / Prompt (required)</label>
                <textarea
                  value={testText}
                  onChange={(e) => setTestText(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs sm:text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">Voice Model</label>
                  <select
                    value={testVoice}
                    onChange={(e) => setTestVoice(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  >
                    {VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.flag} {v.name} ({v.language})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">Emotion / Tone</label>
                  <select
                    value={testEmotion}
                    onChange={(e) => setTestEmotion(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="natural">Natural (Default)</option>
                    <option value="cheerful">Cheerful</option>
                    <option value="serious">Serious</option>
                    <option value="whisper">Whisper</option>
                    <option value="dramatic">Dramatic</option>
                    <option value="energetic">Energetic</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-xs text-zinc-400 mb-1">
                    <span>Speed ({testSpeed}x)</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={testSpeed}
                    onChange={(e) => setTestSpeed(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-zinc-400 mb-1">
                    <span>Pitch ({testPitch}%)</span>
                  </div>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    step="5"
                    value={testPitch}
                    onChange={(e) => setTestPitch(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                </div>
              </div>
            </div>

            {/* Run Button */}
            <button
              id="btn-send-api-test"
              onClick={handleRunApiTest}
              disabled={isRunningTest || !testText.trim()}
              className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 p-3 text-center font-bold text-zinc-950 shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {isRunningTest ? (
                <>
                  <div className="h-4 w-4 rounded-full border-2 border-zinc-950 border-t-transparent animate-spin" />
                  <span>Sending Request...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Send Test Request</span>
                </>
              )}
            </button>

            {/* Response Console Output */}
            {testResponseStatus !== null && (
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-mono font-bold ${
                        testResponseStatus === 200
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}
                    >
                      {testResponseStatus} OK
                    </span>
                    <span className="text-xs font-mono text-zinc-400">{testResponseTime}ms</span>
                  </div>
                  <span className="text-[10px] text-zinc-500 font-mono">Response Payload</span>
                </div>

                {testAudioUrl && (
                  <div className="rounded-lg bg-zinc-900 border border-zinc-800 p-2.5">
                    <audio controls autoPlay src={testAudioUrl} className="w-full h-8" />
                  </div>
                )}

                <pre className="max-h-48 overflow-y-auto rounded-lg bg-zinc-900/90 p-3 text-xs font-mono text-cyan-300/90 scrollbar-thin">
                  {testResponseBody}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Code Snippets & Examples (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl backdrop-blur-xl flex flex-col h-full">
            {/* Code Tabs Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3 mb-3">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                {(['curl', 'javascript', 'python', 'nodejs', 'php', 'html'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveCodeTab(tab)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-mono transition-all ${
                      activeCodeTab === tab
                        ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </div>

              <button
                id="btn-copy-api-code"
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-800/60 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-700 hover:text-white transition-all"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>

            {/* Code Display Area */}
            <div className="relative flex-1 rounded-xl bg-zinc-950 border border-zinc-800/90 p-4 font-mono text-xs text-zinc-200 overflow-x-auto scrollbar-thin leading-relaxed">
              <pre>{getSnippet()}</pre>
            </div>
          </div>
        </div>
      </div>

      {/* Parameter Reference Table */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6 backdrop-blur-xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Code2 className="h-5 w-5 text-cyan-400" /> Request Parameters Reference
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 font-mono uppercase tracking-wider">
                <th className="pb-3 pr-4">Parameter</th>
                <th className="pb-3 pr-4">Type</th>
                <th className="pb-3 pr-4">Required</th>
                <th className="pb-3 pr-4">Default</th>
                <th className="pb-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-zinc-300 font-mono">
              <tr>
                <td className="py-3 pr-4 font-bold text-cyan-300">text</td>
                <td className="py-3 pr-4 text-purple-400">string</td>
                <td className="py-3 pr-4 text-amber-400">Yes</td>
                <td className="py-3 pr-4 text-zinc-500">—</td>
                <td className="py-3 text-zinc-300 font-sans">The input script to convert to speech (supports any language).</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-bold text-cyan-300">voice</td>
                <td className="py-3 pr-4 text-purple-400">string</td>
                <td className="py-3 pr-4 text-zinc-400">No</td>
                <td className="py-3 pr-4 text-zinc-400">'kore-en-us'</td>
                <td className="py-3 text-zinc-300 font-sans">Voice model ID (e.g. Kore, Puck, Zephyr, Fenrir, Zain, Priya, etc.).</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-bold text-cyan-300">speed</td>
                <td className="py-3 pr-4 text-purple-400">float</td>
                <td className="py-3 pr-4 text-zinc-400">No</td>
                <td className="py-3 pr-4 text-zinc-400">1.0</td>
                <td className="py-3 text-zinc-300 font-sans">Speech playback pace from 0.5 (slow) to 2.0 (fast).</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-bold text-cyan-300">pitch</td>
                <td className="py-3 pr-4 text-purple-400">integer</td>
                <td className="py-3 pr-4 text-zinc-400">No</td>
                <td className="py-3 pr-4 text-zinc-400">0</td>
                <td className="py-3 text-zinc-300 font-sans">Voice pitch adjustment from -50 (deep) to +50 (high).</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-bold text-cyan-300">emotion</td>
                <td className="py-3 pr-4 text-purple-400">string</td>
                <td className="py-3 pr-4 text-zinc-400">No</td>
                <td className="py-3 pr-4 text-zinc-400">'natural'</td>
                <td className="py-3 text-zinc-300 font-sans">'natural', 'cheerful', 'serious', 'whisper', 'dramatic', 'energetic'.</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-bold text-cyan-300">format</td>
                <td className="py-3 pr-4 text-purple-400">string</td>
                <td className="py-3 pr-4 text-zinc-400">No</td>
                <td className="py-3 pr-4 text-zinc-400">'wav'</td>
                <td className="py-3 text-zinc-300 font-sans">Output audio format ('wav' or 'mp3').</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
