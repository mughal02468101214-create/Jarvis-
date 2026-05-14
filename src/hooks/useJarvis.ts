import { useState, useEffect, useCallback, useRef } from 'react';
import { getJarvisResponse } from '../lib/gemini';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export type JarvisState = 'idle' | 'listening' | 'thinking' | 'speaking';

export function useJarvis() {
  const [state, setState] = useState<JarvisState>('idle');
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [history, setHistory] = useState<{ role: 'user' | 'model', parts: { text: string }[] }[]>([]);
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => setState('listening');
    recognition.onend = () => {
      setState(current => current === 'listening' ? 'idle' : current);
    };
    recognition.onerror = (event: any) => {
      console.error('Speech Recognition Error:', event.error);
      setState('idle');
    };

    recognition.onresult = (event: any) => {
      const current = event.resultIndex;
      const resultTranscript = event.results[current][0].transcript;
      setTranscript(resultTranscript);

      if (event.results[current].isFinal) {
        processCommand(resultTranscript);
      }
    };

    recognitionRef.current = recognition;
    synthRef.current = window.speechSynthesis;
  }, []);

  const saveCommandToFirestore = async (command: string, aiResponse: string) => {
    const user = auth.currentUser;
    if (!user) return;

    const path = `users/${user.uid}/commands`;
    try {
      await addDoc(collection(db, path), {
        userId: user.uid,
        transcript: command,
        response: aiResponse,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const speak = (text: string) => {
    if (!synthRef.current) return;
    
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synthRef.current.getVoices();

    // Determine if the text contains Urdu characters or the user prefers Urdu
    const isUrdu = /[\u0600-\u06FF]/.test(text);

    let selectedVoice = null;

    if (isUrdu) {
      // Look for Urdu specific voices
      selectedVoice = voices.find(v => v.lang.startsWith('ur') || v.name.includes('Urdu'));
    }

    // If no Urdu voice or not Urdu text, fallback to the high-quality Jarvis-style UK English
    if (!selectedVoice) {
      selectedVoice = voices.find(v => 
        v.name.includes('Google UK English Male') || 
        v.name.includes('Microsoft James') ||
        (v.lang.startsWith('en-GB') && v.name.includes('Male'))
      ) || voices.find(v => v.lang.startsWith('en-GB')) 
        || voices.find(v => v.name.includes('Male')) 
        || voices[0];
    }

    if (selectedVoice) utterance.voice = selectedVoice;
    
    // Fine-tune for "Quick" response feel
    utterance.pitch = isUrdu ? 1.0 : 0.88;
    utterance.rate = isUrdu ? 1.1 : 1.05; // Slightly faster for snappier feel

    utterance.onstart = () => setState('speaking');
    utterance.onend = () => setState('idle');
    
    synthRef.current.speak(utterance);
  };

  const playBootSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1);

      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.3);
    } catch (e) {
      console.warn("Audio Context not allowed without interaction");
    }
  };

  const processCommand = async (command: string) => {
    if (!command.trim()) return;
    
    setState('thinking');

    // Wake word detection simulation
    let processedPrompt = command;
    if (command.toLowerCase().includes('jarvis')) {
      processedPrompt = `The user specifically addressed you. ${command}`;
    }

    const aiResponse = await getJarvisResponse(processedPrompt, history);
    
    setResponse(aiResponse);
    setHistory(prev => [
      ...prev,
      { role: 'user', parts: [{ text: command }] },
      { role: 'model', parts: [{ text: aiResponse }] }
    ]);
    
    // Save to Firestore asynchronously
    saveCommandToFirestore(command, aiResponse).catch(err => {
      console.error("Failed to save command logs:", err);
    });
    
    speak(aiResponse);
  };

  const toggleListening = useCallback(() => {
    if (state === 'listening') {
      try {
        recognitionRef.current?.stop();
      } catch (e) {
        console.error("Error stopping recognition:", e);
      }
      setState('idle');
    } else {
      setTranscript('');
      playBootSound();
      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.error("Error starting recognition:", e);
        setState('idle');
      }
    }
  }, [state]);

  return {
    state,
    transcript,
    response,
    toggleListening,
    isSupported,
  };
}
