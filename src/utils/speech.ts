import type { AudioSettings } from '../types';
import { loadAudioSettings } from './storage';

const audioCache = new Map<string, { audioBase64: string; mimeType: string }>();
let activeAudioEl: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let sharedAudioCtx: AudioContext | null = null;
let currentSettings: AudioSettings = loadAudioSettings();

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
}

export function setActiveAudioSettings(settings: AudioSettings): void {
  currentSettings = settings;
  if (settings.muted) {
    stopAllAudio();
  }
}

export function getActiveAudioSettings(): AudioSettings {
  return currentSettings;
}

export function stopAllAudio(): void {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined';
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function speakSynchronouslyInBrowser(
  text: string,
  lang: 'fr-FR' | 'ar-SA',
  fallbackTransliteration?: string,
  settings: AudioSettings = currentSettings,
): Promise<void> {
  return new Promise((resolve) => {
    if (settings.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }

    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      if (synth.paused) {
        synth.resume();
      }

      const voices = refreshVoices();
      const prefix = lang.slice(0, 2).toLowerCase();
      const matchingVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase())) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(prefix));

      const useFallbackText =
        prefix === 'ar' && voices.length > 0 && !matchingVoice && Boolean(fallbackTransliteration);

      const spokenText = useFallbackText ? String(fallbackTransliteration) : text;
      const spokenLang = useFallbackText ? 'fr-FR' : lang;
      const chosenVoice = useFallbackText
        ? voices.find((v) => v.lang.toLowerCase().startsWith('fr')) || voices[0]
        : matchingVoice;

      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = spokenLang;
      utterance.rate = Math.min(1.3, Math.max(0.7, settings.rate * (prefix === 'ar' ? 0.92 : 1)));
      utterance.volume = Math.min(1, Math.max(0.1, settings.volume));
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }

      activeUtterance = utterance;
      const safetyTimer = setTimeout(() => {
        if (activeUtterance === utterance) activeUtterance = null;
        resolve();
      }, 4500);

      utterance.onend = () => {
        clearTimeout(safetyTimer);
        if (activeUtterance === utterance) activeUtterance = null;
        resolve();
      };
      utterance.onerror = () => {
        clearTimeout(safetyTimer);
        if (activeUtterance === utterance) activeUtterance = null;
        resolve();
      };

      synth.speak(utterance);
      if (synth.paused) {
        synth.resume();
      }
    } catch {
      resolve();
    }
  });
}

function playAmplifiedBase64Audio(
  audioBase64: string,
  mimeType: string,
  settings: AudioSettings = currentSettings,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (settings.muted) {
      resolve();
      return;
    }
    try {
      stopAllAudio();
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audio.volume = Math.min(1, Math.max(0.1, settings.volume));
      audio.playbackRate = Math.min(1.3, Math.max(0.7, settings.rate));
      activeAudioEl = audio;

      // Amplify audio using Web Audio GainNode + DynamicsCompressor so low TTS output becomes loud & clear
      const ctx = getAudioContext();
      if (ctx) {
        try {
          const source = ctx.createMediaElementSource(audio);
          const gainNode = ctx.createGain();
          gainNode.gain.value = Math.min(3.0, Math.max(1.0, settings.boost));

          const compressor = ctx.createDynamicsCompressor();
          compressor.threshold.setValueAtTime(-6, ctx.currentTime);
          compressor.knee.setValueAtTime(12, ctx.currentTime);
          compressor.ratio.setValueAtTime(8, ctx.currentTime);
          compressor.attack.setValueAtTime(0.003, ctx.currentTime);
          compressor.release.setValueAtTime(0.2, ctx.currentTime);

          source.connect(gainNode);
          gainNode.connect(compressor);
          compressor.connect(ctx.destination);
        } catch {
          // Fallback to native HTMLAudioElement playback without WebAudio routing
        }
      }

      audio.onended = () => {
        if (activeAudioEl === audio) activeAudioEl = null;
        resolve();
      };
      audio.onerror = () => {
        if (activeAudioEl === audio) activeAudioEl = null;
        reject(new Error('Lecture audio impossible.'));
      };
      audio.play().catch(reject);
    } catch (err) {
      reject(err);
    }
  });
}

export async function speakText(
  text: string,
  lang: 'fr-FR' | 'ar-SA',
  fallbackTransliteration?: string,
  overrideSettings?: AudioSettings,
): Promise<void> {
  const settings = overrideSettings ?? currentSettings;
  if (settings.muted) return;

  const clean = text.trim();
  if (!clean) return;

  // Prime AudioContext synchronously during the user click gesture
  getAudioContext();

  const cacheKey = `${lang}:${clean}`;
  const cached = audioCache.get(cacheKey);
  if (cached) {
    try {
      await playAmplifiedBase64Audio(cached.audioBase64, cached.mimeType, settings);
      return;
    } catch {
      await speakSynchronouslyInBrowser(clean, lang, fallbackTransliteration, settings);
      return;
    }
  }

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, lang }),
    });
    if (res.ok) {
      const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (data?.audioBase64) {
        const mime = data.mimeType || 'audio/mpeg';
        audioCache.set(cacheKey, { audioBase64: data.audioBase64, mimeType: mime });
        await playAmplifiedBase64Audio(data.audioBase64, mime, settings);
        return;
      }
    }
  } catch {
    // Fallback to browser synthesis
  }

  await speakSynchronouslyInBrowser(clean, lang, fallbackTransliteration, settings);
}
