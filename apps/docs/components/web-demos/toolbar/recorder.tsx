'use client';

import {
  BrowserIcon,
  ComputerIcon,
  CropIcon,
  Delete02Icon,
  Link01Icon,
  Mic01Icon,
  MicOff01Icon,
  PauseIcon,
  PencilEdit02Icon,
  PlayIcon,
  Video01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useEffect, useState } from 'react';
import { Toolbar } from 'panelui-web/toolbar';

type Stage = 'ready' | 'counting' | 'live' | 'sure' | 'done';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function ToolbarRecorder() {
  const [stage, setStage] = useState<Stage>('ready');
  const [source, setSource] = useState('screen');
  const [muted, setMuted] = useState(false);
  const [camera, setCamera] = useState(true);
  const [paused, setPaused] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [count, setCount] = useState(3);
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0.2);
  const running = stage === 'live' && !paused;

  useEffect(() => {
    if (stage !== 'counting') return;
    const timer = window.setTimeout(() => {
      if (count > 1) setCount(count - 1);
      else setStage('live');
    }, 800);
    return () => window.clearTimeout(timer);
  }, [stage, count]);

  useEffect(() => {
    if (!running) return;
    const second = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    // Stands in for a microphone.
    const voice = window.setInterval(() => {
      const now = performance.now() / 1000;
      setLevel(0.15 + 0.8 * Math.abs(Math.sin(now * 6.3) * Math.cos(now * 2.7)));
    }, 90);
    return () => {
      window.clearInterval(second);
      window.clearInterval(voice);
    };
  }, [running]);

  const start = () => {
    setCount(3);
    setSeconds(0);
    setPaused(false);
    setDrawing(false);
    setStage('counting');
  };

  return (
    <Toolbar shape="pill" aria-label="Screen recorder" tooltipSide="top">
      <Toolbar.Handle />
      <Toolbar.Views value={stage}>
        <Toolbar.View value="ready">
          <Toolbar.Group tone="info" value={source} onValueChange={setSource} aria-label="What to record">
            <Toolbar.Tool value="screen" label="Whole screen">
              <HugeiconsIcon icon={ComputerIcon} />
            </Toolbar.Tool>
            <Toolbar.Tool value="window" label="One window">
              <HugeiconsIcon icon={BrowserIcon} />
            </Toolbar.Tool>
            <Toolbar.Tool value="area" label="An area">
              <HugeiconsIcon icon={CropIcon} />
            </Toolbar.Tool>
          </Toolbar.Group>
          <Toolbar.Separator variant="dashed" />
          <Toolbar.Toggle label="Camera" className="max-sm:hidden" pressed={camera} onPressedChange={setCamera}>
            <HugeiconsIcon icon={Video01Icon} />
          </Toolbar.Toggle>
          <Toolbar.Toggle
            label={muted ? 'Unmute' : 'Mute'}
            tone="destructive"
            pressed={muted}
            onPressedChange={setMuted}
          >
            <HugeiconsIcon icon={muted ? MicOff01Icon : Mic01Icon} />
          </Toolbar.Toggle>
          <Toolbar.Separator variant="dashed" />
          <Toolbar.Button variant="inset" tone="destructive" onClick={start}>
            Record
          </Toolbar.Button>
        </Toolbar.View>
        <Toolbar.View value="counting">
          <Toolbar.Text className="text-foreground">Recording in {count}</Toolbar.Text>
          <Toolbar.Button variant="inset" onClick={() => setStage('ready')}>
            Cancel
          </Toolbar.Button>
        </Toolbar.View>
        <Toolbar.View value="live">
          <Toolbar.Live paused={paused} />
          <Toolbar.Text className="min-w-14 text-foreground">{clock(seconds)}</Toolbar.Text>
          <Toolbar.Meter level={muted || paused ? 0 : level} className="me-1 text-muted-foreground" />
          <Toolbar.Separator variant="dashed" />
          <Toolbar.Button label={paused ? 'Resume' : 'Pause'} onClick={() => setPaused(!paused)}>
            <HugeiconsIcon icon={paused ? PlayIcon : PauseIcon} />
          </Toolbar.Button>
          <Toolbar.Toggle label="Draw on screen" pressed={drawing} onPressedChange={setDrawing}>
            <HugeiconsIcon icon={PencilEdit02Icon} />
          </Toolbar.Toggle>
          <Toolbar.Button
            label="Discard"
            onClick={() => {
              setPaused(true);
              setStage('sure');
            }}
          >
            <HugeiconsIcon icon={Delete02Icon} />
          </Toolbar.Button>
          <Toolbar.Separator variant="dashed" />
          <Toolbar.Button variant="inset" onClick={() => setStage('done')}>
            Stop
          </Toolbar.Button>
        </Toolbar.View>
        <Toolbar.View value="sure">
          <Toolbar.Text className="text-foreground">Discard {clock(seconds)}?</Toolbar.Text>
          <Toolbar.Button
            variant="inset"
            onClick={() => {
              setPaused(false);
              setStage('live');
            }}
          >
            Keep recording
          </Toolbar.Button>
          <Toolbar.Button variant="inset" tone="destructive" onClick={() => setStage('ready')}>
            Discard
          </Toolbar.Button>
        </Toolbar.View>
        <Toolbar.View value="done">
          <Toolbar.Text className="text-foreground">Saved · {clock(seconds)}</Toolbar.Text>
          <Toolbar.Separator variant="dashed" />
          <Toolbar.Button label="Copy link">
            <HugeiconsIcon icon={Link01Icon} />
          </Toolbar.Button>
          <Toolbar.Button variant="inset" onClick={() => setStage('ready')}>
            Record again
          </Toolbar.Button>
        </Toolbar.View>
      </Toolbar.Views>
    </Toolbar>
  );
}
