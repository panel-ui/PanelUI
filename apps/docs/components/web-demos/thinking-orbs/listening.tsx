'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from 'panelui-web/button';
import { ThinkingOrbs } from 'panelui-web/thinking-orbs';

export default function ThinkingOrbsListening() {
  const level = useRef(0);
  const [live, setLive] = useState(false);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    if (!live) return;
    let frame = 0;
    let stopped = false;
    let stream: MediaStream | undefined;
    let audio: AudioContext | undefined;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((found) => {
        stream = found;
        if (stopped) return found.getTracks().forEach((track) => track.stop());
        audio = new AudioContext();
        const analyser = audio.createAnalyser();
        analyser.fftSize = 512;
        audio.createMediaStreamSource(found).connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);
        const read = () => {
          analyser.getByteTimeDomainData(samples);
          const loud = Math.sqrt(samples.reduce((sum, value) => sum + ((value - 128) / 128) ** 2, 0) / samples.length);
          // Rises at once and falls slowly, the way a meter does.
          level.current = Math.max(level.current * 0.92, Math.min(1, loud * 5));
          frame = requestAnimationFrame(read);
        };
        read();
      })
      .catch(() => {
        setRefused(true);
        setLive(false);
      });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
      void audio?.close();
      level.current = 0;
    };
  }, [live]);

  return (
    <div className="flex flex-col items-center gap-6">
      <ThinkingOrbs state={live ? 'listening' : 'idle'} size={148} level={level} />
      <Button variant="outline" onClick={() => setLive(!live)}>
        {live ? 'Stop' : 'Use the microphone'}
      </Button>
      {refused ? <p className="text-xs text-muted-foreground">The browser did not allow the microphone.</p> : null}
    </div>
  );
}
