/**
 * High-fidelity Text-to-Speech (ElevenLabs) with Browser SpeechSynthesis Fallback
 */

let currentAudio: HTMLAudioElement | null = null;
let isNativeSpeaking = false;

export interface TTSOptions {
  apiKey?: string;
  voiceId?: string; // Default: '21m00Tcm4TlvDq8ikWAM' (Rachel - natural, clinical clarity)
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

export const speakWithElevenLabsOrFallback = async (
  text: string, 
  options?: TTSOptions
): Promise<void> => {
  stopAudioPlayback();

  const key = options?.apiKey || (process.env.ELEVENLABS_API_KEY as string);
  const voiceId = options?.voiceId || '21m00Tcm4TlvDq8ikWAM'; // Rachel

  // Try ElevenLabs if key is present
  if (key && key.trim().length > 5) {
    try {
      options?.onStart?.();

      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': key,
          'Accept': 'audio/mpeg'
        },
        body: JSON.stringify({
          text: text.slice(0, 1000), // Protect token budget
          model_id: 'eleven_turbo_v2_5',
          voice_settings: {
            stability: 0.55,
            similarity_boost: 0.8,
            style: 0.1,
            use_speaker_boost: true
          }
        })
      });

      if (!response.ok) {
        throw new Error(`ElevenLabs API error status: ${response.status}`);
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      currentAudio = audio;

      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        currentAudio = null;
        options?.onEnd?.();
      };

      audio.onerror = (e) => {
        console.warn('ElevenLabs audio playback failed, switching to native speech:', e);
        fallbackToNativeSpeech(text, options);
      };

      await audio.play();
      return;
    } catch (err) {
      console.warn('ElevenLabs request failed, falling back to Web Speech API:', err);
    }
  }

  // Fallback to Native Web Speech Synthesis
  fallbackToNativeSpeech(text, options);
};

const fallbackToNativeSpeech = (text: string, options?: TTSOptions) => {
  if (!('speechSynthesis' in window)) {
    options?.onError?.(new Error('Speech synthesis not supported in this browser'));
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    // Pick natural English voice if available
    const voices = window.speechSynthesis.getVoices();
    const naturalVoice = voices.find(v => 
      v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha'))
    );
    if (naturalVoice) {
      utterance.voice = naturalVoice;
    }

    utterance.onstart = () => {
      isNativeSpeaking = true;
      options?.onStart?.();
    };

    utterance.onend = () => {
      isNativeSpeaking = false;
      options?.onEnd?.();
    };

    utterance.onerror = (err) => {
      isNativeSpeaking = false;
      options?.onError?.(err);
    };

    window.speechSynthesis.speak(utterance);
  } catch (e) {
    options?.onError?.(e);
  }
};

export const stopAudioPlayback = () => {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    isNativeSpeaking = false;
  }
};

export const isAudioPlaying = (): boolean => {
  if (currentAudio && !currentAudio.paused) return true;
  if ('speechSynthesis' in window && window.speechSynthesis.speaking) return true;
  return isNativeSpeaking;
};

/**
 * Check and request microphone permission with human-readable error messages
 */
export const requestMicrophonePermission = async (): Promise<{ granted: boolean; error?: string }> => {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return { granted: false, error: "Microphone access is not supported in this browser." };
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    // Release immediately after verification
    stream.getTracks().forEach(track => track.stop());
    return { granted: true };
  } catch (err: any) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      return { granted: false, error: "Microphone permission denied. Please allow microphone in browser settings." };
    }
    if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      return { granted: false, error: "No microphone device detected on this system." };
    }
    return { granted: false, error: err.message || "Microphone access error." };
  }
};
