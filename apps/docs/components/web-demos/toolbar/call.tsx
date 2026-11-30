'use client';

import {
  ComputerScreenShareIcon,
  Mic01Icon,
  MicOff01Icon,
  SmileIcon,
  Video01Icon,
  VideoOffIcon,
  WavingHand01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useEffect, useState } from 'react';
import { Menu } from 'panelui-web/menu';
import { Toolbar } from 'panelui-web/toolbar';

const REACTIONS = ['👏', '❤️', '😂', '🎉'];

export default function ToolbarCall() {
  const [muted, setMuted] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [hand, setHand] = useState(false);
  const [left, setLeft] = useState(false);
  const [seconds, setSeconds] = useState(754);
  const [level, setLevel] = useState(0.3);

  useEffect(() => {
    if (left) return;
    const clock = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    // Stands in for a microphone: speech comes in bursts with pauses between.
    const voice = window.setInterval(() => {
      const now = performance.now() / 1000;
      setLevel(Math.sin(now * 0.9) > -0.35 ? 0.25 + 0.75 * Math.abs(Math.sin(now * 7) * Math.cos(now * 3.1)) : 0.04);
    }, 90);
    return () => {
      window.clearInterval(clock);
      window.clearInterval(voice);
    };
  }, [left]);

  return (
    <Toolbar shape="pill" size="lg" aria-label="Call" tooltipSide="top">
      <Toolbar.Handle />
      <Toolbar.Views value={left ? 'left' : 'call'}>
        <Toolbar.View value="call">
          <Toolbar.Toggle
            label={muted ? 'Unmute' : 'Mute'}
            shortcut="M"
            tone="destructive"
            pressed={muted}
            onPressedChange={setMuted}
            className="gap-1.5"
          >
            <HugeiconsIcon icon={muted ? MicOff01Icon : Mic01Icon} />
            <Toolbar.Meter level={muted ? 0 : level} />
          </Toolbar.Toggle>
          <Toolbar.Toggle
            label={hidden ? 'Turn camera on' : 'Turn camera off'}
            shortcut="C"
            tone="destructive"
            pressed={hidden}
            onPressedChange={setHidden}
          >
            <HugeiconsIcon icon={hidden ? VideoOffIcon : Video01Icon} />
          </Toolbar.Toggle>
          <Toolbar.Separator variant="dashed" />
          <Toolbar.Toggle label="Share screen" pressed={sharing} onPressedChange={setSharing}>
            <HugeiconsIcon icon={ComputerScreenShareIcon} />
          </Toolbar.Toggle>
          <Toolbar.Toggle label="Raise hand" shortcut="H" pressed={hand} onPressedChange={setHand}>
            <HugeiconsIcon icon={WavingHand01Icon} />
          </Toolbar.Toggle>
          <Menu>
            <Toolbar.Button label="React" render={<Menu.Trigger />}>
              <HugeiconsIcon icon={SmileIcon} />
            </Toolbar.Button>
            <Menu.Content side="top" align="center" className="flex min-w-0 gap-1">
              {REACTIONS.map((reaction) => (
                <Menu.Item key={reaction} className="text-lg">
                  {reaction}
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu>
          <Toolbar.Separator variant="dashed" />
          <Toolbar.Text>
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
          </Toolbar.Text>
          <Toolbar.Button variant="inset" tone="destructive" onClick={() => setLeft(true)}>
            Leave
          </Toolbar.Button>
        </Toolbar.View>
        <Toolbar.View value="left">
          <Toolbar.Text className="text-foreground">You left the call</Toolbar.Text>
          <Toolbar.Button variant="inset" onClick={() => setLeft(false)}>
            Rejoin
          </Toolbar.Button>
        </Toolbar.View>
      </Toolbar.Views>
    </Toolbar>
  );
}
