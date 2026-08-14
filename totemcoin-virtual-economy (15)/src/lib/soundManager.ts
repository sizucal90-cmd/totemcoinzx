import React, { useState, useEffect, useCallback } from 'react';

// Enhanced Sound Manager using browser Audio API
class SoundManager {
  private static instance: SoundManager;
  private audioCtx: AudioContext | null = null;
  private sfxEnabled: boolean = true;
  private masterVolume: number = 0.5;

  private constructor() {}

  static getInstance(): SoundManager {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager();
    }
    return SoundManager.instance;
  }

  setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  setMasterVolume(volume: number) {
    this.masterVolume = volume;
  }

  private initContext() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  async playSound(soundName: string) {
    if (!this.sfxEnabled) return;
    try {
      this.initContext();
      if (!this.audioCtx) return;

      const t = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      
      // Default gain envelope
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(this.masterVolume, t + 0.02);
      
      let duration = 0.1;

      switch (soundName) {
        case 'button_click':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(800, t);
          osc.frequency.exponentialRampToValueAtTime(300, t + 0.05);
          duration = 0.05;
          gain.gain.exponentialRampToValueAtTime(0.01, t + duration);
          break;
          
        case 'tile_safe':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(600, t);
          osc.frequency.setValueAtTime(800, t + 0.05);
          osc.frequency.setValueAtTime(1200, t + 0.1);
          duration = 0.15;
          gain.gain.setValueAtTime(this.masterVolume * 0.5, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + duration);
          break;
          
        case 'mine_hit':
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(100, t);
          osc.frequency.exponentialRampToValueAtTime(20, t + 0.3);
          duration = 0.4;
          gain.gain.setValueAtTime(this.masterVolume, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + duration);
          break;
          
        case 'cashout':
        case 'win':
          osc.type = 'square';
          osc.frequency.setValueAtTime(900, t);
          osc.frequency.setValueAtTime(1200, t + 0.1);
          duration = 0.3;
          gain.gain.setValueAtTime(this.masterVolume * 0.3, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + duration);
          break;
          
        case 'wheel_spin':
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1000, t);
          osc.frequency.exponentialRampToValueAtTime(100, t + 0.05);
          duration = 0.05;
          gain.gain.setValueAtTime(this.masterVolume * 0.2, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + duration);
          break;
          
        case 'card_flip':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(300, t);
          osc.frequency.linearRampToValueAtTime(400, t + 0.05);
          duration = 0.08;
          gain.gain.setValueAtTime(this.masterVolume * 0.4, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + duration);
          break;
          
        default:
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, t);
          duration = 0.1;
          gain.gain.exponentialRampToValueAtTime(0.01, t + duration);
      }

      osc.start(t);
      osc.stop(t + duration);
    } catch (e) {
      console.error('Audio play error:', e);
    }
  }
}

export const soundManager = SoundManager.getInstance();

export const useSoundManager = () => {
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [masterVolume, setMasterVolume] = useState(0.5);

  useEffect(() => {
    soundManager.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    soundManager.setMasterVolume(masterVolume);
  }, [masterVolume]);

  const playSound = useCallback((name: string) => soundManager.playSound(name), []);

  return { sfxEnabled, setSfxEnabled, masterVolume, setMasterVolume, playSound };
};
