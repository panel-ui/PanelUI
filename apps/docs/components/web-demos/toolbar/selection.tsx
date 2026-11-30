'use client';

import {
  AlignHorizontalCenterIcon,
  AlignLeftIcon,
  AlignTopIcon,
  BorderFullIcon,
  Cancel01Icon,
  Copy01Icon,
  Cursor01Icon,
  DashedLine01Icon,
  Delete02Icon,
  DistributeHorizontalCenterIcon,
  GroupLayersIcon,
  HandGrabIcon,
  Layers01Icon,
  PenTool01Icon,
  TextIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useState } from 'react';
import { Toolbar } from 'panelui-web/toolbar';

const SHAPES = ['Square', 'Circle', 'Triangle'];

const FILLS = ['bg-info', 'bg-success', 'bg-warning'];

export default function ToolbarSelection() {
  const [chosen, setChosen] = useState<string[]>([]);
  const [fills, setFills] = useState<Record<string, number>>({ Square: 0, Circle: 1, Triangle: 2 });
  const [dashed, setDashed] = useState(false);
  const only = chosen.length === 1 ? chosen[0]! : null;
  const view = chosen.length === 0 ? 'tools' : only ? 'shape' : 'several';

  return (
    <div className="flex w-full flex-col items-center gap-10">
      <Toolbar shape="pill" aria-label="Canvas">
        <Toolbar.Handle />
        <Toolbar.Views value={view}>
          <Toolbar.View value="tools">
            <Toolbar.Group tone="info" defaultValue="select" aria-label="Tools">
              <Toolbar.Tool value="select" label="Select" shortcut="V">
                <HugeiconsIcon icon={Cursor01Icon} />
              </Toolbar.Tool>
              <Toolbar.Tool value="hand" label="Pan" shortcut="H">
                <HugeiconsIcon icon={HandGrabIcon} />
              </Toolbar.Tool>
              <Toolbar.Tool value="pen" label="Pen" shortcut="P">
                <HugeiconsIcon icon={PenTool01Icon} />
              </Toolbar.Tool>
              <Toolbar.Tool value="text" label="Text" shortcut="T">
                <HugeiconsIcon icon={TextIcon} />
              </Toolbar.Tool>
            </Toolbar.Group>
          </Toolbar.View>
          <Toolbar.View value="shape">
            <Toolbar.Text className="text-foreground">{only ?? chosen[0] ?? 'Shape'}</Toolbar.Text>
            <Toolbar.Separator variant="dashed" />
            {FILLS.map((fill, index) => (
              <Toolbar.Button
                key={fill}
                label={['Blue', 'Green', 'Amber'][index]}
                aria-pressed={only ? fills[only] === index : false}
                onClick={() => only && setFills({ ...fills, [only]: index })}
              >
                <span
                  className={`size-4 rounded-full ${fill} ${only && fills[only] === index ? 'ring-2 ring-foreground/70 ring-offset-2 ring-offset-popover' : ''}`}
                />
              </Toolbar.Button>
            ))}
            <Toolbar.Separator variant="dashed" />
            <Toolbar.Toggle label="Border" pressed={dashed} onPressedChange={setDashed}>
              <HugeiconsIcon icon={dashed ? DashedLine01Icon : BorderFullIcon} />
            </Toolbar.Toggle>
            <Toolbar.Button label="Bring to front">
              <HugeiconsIcon icon={Layers01Icon} />
            </Toolbar.Button>
            <Toolbar.Button label="Duplicate" shortcut="⌘D">
              <HugeiconsIcon icon={Copy01Icon} />
            </Toolbar.Button>
            <Toolbar.Button label="Deselect" onClick={() => setChosen([])}>
              <HugeiconsIcon icon={Cancel01Icon} />
            </Toolbar.Button>
          </Toolbar.View>
          <Toolbar.View value="several">
            <Toolbar.Text className="text-foreground">{Math.max(2, chosen.length)} selected</Toolbar.Text>
            <Toolbar.Separator variant="dashed" />
            <Toolbar.Button label="Align left">
              <HugeiconsIcon icon={AlignLeftIcon} />
            </Toolbar.Button>
            <Toolbar.Button label="Align centres">
              <HugeiconsIcon icon={AlignHorizontalCenterIcon} />
            </Toolbar.Button>
            <Toolbar.Button label="Align tops">
              <HugeiconsIcon icon={AlignTopIcon} />
            </Toolbar.Button>
            <Toolbar.Button label="Space evenly" disabled={chosen.length < 3}>
              <HugeiconsIcon icon={DistributeHorizontalCenterIcon} />
            </Toolbar.Button>
            <Toolbar.Separator variant="dashed" />
            <Toolbar.Button label="Delete" onClick={() => setChosen([])}>
              <HugeiconsIcon icon={Delete02Icon} />
            </Toolbar.Button>
            <Toolbar.Button variant="inset">
              <HugeiconsIcon icon={GroupLayersIcon} />
              Group
            </Toolbar.Button>
          </Toolbar.View>
        </Toolbar.Views>
      </Toolbar>

      <div className="flex items-center gap-8">
        {SHAPES.map((shape) => {
          const on = chosen.includes(shape);
          return (
            <button
              key={shape}
              type="button"
              aria-pressed={on}
              aria-label={shape}
              onClick={() => setChosen(on ? chosen.filter((each) => each !== shape) : [...chosen, shape])}
              className={`rounded-lg p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring ${on ? 'ring-2 ring-info' : 'hover:ring-1 hover:ring-border'}`}
            >
              <span
                className={[
                  'block size-14',
                  FILLS[fills[shape]!],
                  shape === 'Circle'
                    ? 'rounded-full'
                    : shape === 'Square'
                      ? 'rounded-md'
                      : '[clip-path:polygon(50%_4%,100%_96%,0_96%)]',
                ].join(' ')}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
