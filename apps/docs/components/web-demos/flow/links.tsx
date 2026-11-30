'use client';

import { CloudIcon, ComputerIcon, LaptopIcon, ServerStack01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useState } from 'react';
import { Flow } from 'panelui-web/flow';
import { Menu } from 'panelui-web/menu';

const MACHINES = [
  { id: 'attic', name: 'Attic', icon: ServerStack01Icon, routes: ['Direct', 'Relay'], off: true },
  { id: 'studio', name: 'Studio', icon: CloudIcon, routes: ['Relay', 'Direct'] },
  { id: 'render', name: 'Render box', icon: ServerStack01Icon, routes: ['Direct', 'Relay'] },
  { id: 'desk', name: 'Front desk', icon: ComputerIcon, routes: ['Local network'] },
];

const ACCESS = ['Read only', 'Ask first', 'Full access'];

interface Link {
  from: string;
  to: string;
  access: number;
}

const place = (index: number) => ({ x: 640, y: 52 + index * 136 });

/** How much one machine may do on another, as bars. */
function Level({ value }: { value: number }) {
  return (
    <svg viewBox="0 0 14 12" aria-hidden="true">
      {[0, 1, 2].map((bar) => (
        <rect
          key={bar}
          x={bar * 5}
          y={8 - bar * 4}
          width="3.5"
          height={4 + bar * 4}
          rx="1"
          fill="currentColor"
          opacity={bar <= value ? 1 : 0.25}
        />
      ))}
    </svg>
  );
}

export default function FlowLinks() {
  // The route each machine is reached by, and which machines may reach each other.
  const [route, setRoute] = useState<Record<string, number>>({ studio: 0, render: 0, desk: 0 });
  const [links, setLinks] = useState<Link[]>([
    { from: 'studio', to: 'render', access: 2 },
    { from: 'render', to: 'desk', access: 1 },
    { from: 'desk', to: 'studio', access: 2 },
  ]);

  return (
    <div className="h-[34rem] w-full">
      <Flow
        defaultViewport={{ x: 24, y: 8, zoom: 0.86 }}
        fitViewOnMount
        fitViewPadding={28}
        label="Machines and how they are reached"
        className="h-full rounded-none border-0"
      >
        <Flow.Background variant="dots" gap={28} />
        <Flow.Caption position={{ x: 0, y: 0 }}>This device</Flow.Caption>
        <Flow.Caption position={{ x: 640, y: 0 }}>Machines</Flow.Caption>

        <Flow.Node id="device" position={{ x: 0, y: 266 }} shape="pill">
          <Flow.NodeContent className="flex items-center gap-3 px-5 py-3.5">
            <HugeiconsIcon icon={LaptopIcon} className="size-5 shrink-0 text-muted-foreground" />
            <Flow.NodeTitle className="whitespace-nowrap">Travel laptop</Flow.NodeTitle>
          </Flow.NodeContent>
        </Flow.Node>

        {MACHINES.map((machine, index) => {
          const out = links.filter((link) => link.from === machine.id).length;
          const open = MACHINES.filter(
            (other) =>
              other.id !== machine.id &&
              !other.off &&
              !links.some((link) => link.from === machine.id && link.to === other.id)
          );
          return (
            <Flow.Node
              key={machine.id}
              id={machine.id}
              position={place(index)}
              off={machine.off}
              className="w-60 rounded-xl"
            >
              <Flow.NodeContent className="flex items-center gap-3.5 px-4 py-4">
                <Flow.NodeIcon status={machine.off ? 'muted' : 'success'}>
                  <HugeiconsIcon icon={machine.icon} />
                </Flow.NodeIcon>
                <div className="min-w-0">
                  <Flow.NodeTitle>{machine.name}</Flow.NodeTitle>
                  <Flow.NodeDescription>
                    {machine.off
                      ? 'Asleep'
                      : out === 0
                        ? 'No links out'
                        : out === 1
                          ? '1 link out'
                          : `${out} links out`}
                  </Flow.NodeDescription>
                </div>
              </Flow.NodeContent>
              {machine.off || open.length === 0 ? null : (
                <Menu>
                  <Menu.Trigger render={<Flow.NodeAction label={`Link ${machine.name} to another machine`} />} />
                  <Menu.Content align="end">
                    {open.map((other) => (
                      <Menu.Item
                        key={other.id}
                        onClick={() => setLinks([...links, { from: machine.id, to: other.id, access: 0 }])}
                      >
                        <HugeiconsIcon icon={other.icon} />
                        Link to {other.name}
                      </Menu.Item>
                    ))}
                  </Menu.Content>
                </Menu>
              )}
            </Flow.Node>
          );
        })}

        {MACHINES.flatMap((machine, index) =>
          machine.routes.map((name, which) => {
            const on = !machine.off && route[machine.id] === which;
            const single = machine.routes.length === 1;
            return (
              <Flow.Edge
                key={`${machine.id}-${name}`}
                from="device"
                to={machine.id}
                fromSide="right"
                toSide="left"
                // Fanned out along the device's edge in the order the machines stand.
                fromOffset={0.3 + (index * 2 + which) * 0.065}
                toOffset={single ? 0.5 : which === 0 ? 0.44 : 0.56}
                width={on ? 2 : 1.5}
                color={on ? 'success' : undefined}
                dashed={machine.off}
                label={<span className="min-w-20 text-center">{name}</span>}
                labelOffset={{ x: -248, y: single ? 0 : which === 0 ? -16 : 10 }}
                labelPressed={on}
                onLabelPress={machine.off ? undefined : () => setRoute({ ...route, [machine.id]: which })}
              />
            );
          })
        )}

        {links.map((link, index) => (
          <Flow.Edge
            key={`${link.from}-${link.to}`}
            from={link.from}
            to={link.to}
            fromSide="left"
            toSide="left"
            // Each link out of a machine, and into one, has its own place on the edge.
            fromOffset={0.78}
            toOffset={0.2}
            variant="smoothstep"
            gap={26 + (index % 4) * 16}
            radius={10}
            width={4}
            arrow
            label={
              <>
                <Level value={link.access} />
                {ACCESS[link.access]}
              </>
            }
            onLabelPress={() =>
              setLinks(links.map((each) => (each === link ? { ...each, access: (each.access + 1) % 3 } : each)))
            }
          />
        ))}
        <Flow.Controls position="bottom-left" lock={false} />
      </Flow>
    </div>
  );
}
