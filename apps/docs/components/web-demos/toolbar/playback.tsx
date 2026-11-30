'use client';

import {
  ClosedCaptionIcon,
  GoBackward10SecIcon,
  GoForward10SecIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  VolumeHighIcon,
  VolumeMute02Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useEffect, useState } from 'react';
import { Menu } from 'panelui-web/menu';
import { Slider } from 'panelui-web/slider';
import { Toolbar } from 'panelui-web/toolbar';

const LENGTH = 214;
const SPEEDS = ['0.75', '1', '1.25', '1.5', '2'];

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export default function ToolbarPlayback() {
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(47);
  const [speed, setSpeed] = useState('1');
  const [captions, setCaptions] = useState(true);
  const [loop, setLoop] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setAt((value) => {
        const next = value + 0.25 * Number(speed);
        if (next < LENGTH) return next;
        if (!loop) setPlaying(false);
        return loop ? 0 : LENGTH;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [playing, speed, loop]);

  const seek = (by: number) => setAt((value) => Math.min(LENGTH, Math.max(0, value + by)));

  return (
    <Toolbar shape="pill" aria-label="Playback" tooltipSide="top">
      <Toolbar.Button label="Back 10 seconds" shortcut="J" onClick={() => seek(-10)}>
        <HugeiconsIcon icon={GoBackward10SecIcon} />
      </Toolbar.Button>
      <Toolbar.Button label={playing ? 'Pause' : 'Play'} shortcut="K" onClick={() => setPlaying(!playing)}>
        <HugeiconsIcon icon={playing ? PauseIcon : PlayIcon} />
      </Toolbar.Button>
      <Toolbar.Button label="Forward 10 seconds" shortcut="L" onClick={() => seek(10)}>
        <HugeiconsIcon icon={GoForward10SecIcon} />
      </Toolbar.Button>
      <Toolbar.Separator variant="dashed" />
      <Toolbar.Text className="min-w-12 justify-end text-foreground">{clock(at)}</Toolbar.Text>
      <div className="flex w-20 items-center px-1 sm:w-48">
        <Slider
          variant="line"
          label="Seek"
          min={0}
          max={LENGTH}
          step={1}
          value={Math.round(at)}
          onValueChange={(value) => setAt(value as number)}
        />
      </div>
      <Toolbar.Text className="min-w-12 max-sm:hidden">{clock(LENGTH)}</Toolbar.Text>
      <Toolbar.Separator variant="dashed" />
      <Menu>
        <Toolbar.Button label="Speed" render={<Menu.Trigger />} className="px-2 text-sm tabular-nums max-sm:hidden">
          <span>{speed}×</span>
        </Toolbar.Button>
        <Menu.Content side="top" align="center">
          <Menu.RadioGroup value={speed} onValueChange={(next) => setSpeed(String(next))}>
            {SPEEDS.map((each) => (
              <Menu.RadioItem key={each} value={each}>
                {each === '1' ? 'Normal' : `${each}×`}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu>
      <Toolbar.Toggle
        label="Captions"
        shortcut="C"
        className="max-sm:hidden"
        pressed={captions}
        onPressedChange={setCaptions}
      >
        <HugeiconsIcon icon={ClosedCaptionIcon} />
      </Toolbar.Toggle>
      <Toolbar.Toggle label="Loop" className="max-sm:hidden" pressed={loop} onPressedChange={setLoop}>
        <HugeiconsIcon icon={RepeatIcon} />
      </Toolbar.Toggle>
      <Toolbar.Toggle label={muted ? 'Unmute' : 'Mute'} tone="destructive" pressed={muted} onPressedChange={setMuted}>
        <HugeiconsIcon icon={muted ? VolumeMute02Icon : VolumeHighIcon} />
      </Toolbar.Toggle>
    </Toolbar>
  );
}
