import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { AlertTriangleIcon, Button, Card, CheckCircleIcon, ClockIcon, Micro, type MicroTone, Spinner, Text, UploadIcon } from "panelui-native";
import type { ComponentEntry } from '../component-types';

/* -------------------------------------------------------------------------- */
/* Micro                                                                      */
/* -------------------------------------------------------------------------- */

function MicroUploadDemo() {
  const [expanded, setExpanded] = useState(false);
  return (
    <View className="items-center">
      <Micro floating={false} tone="info" expanded={expanded} onExpandedChange={setExpanded}>
        <Micro.Summary icon={<UploadIcon />} label="Sending report" detail="68%" />
        <Micro.Content>
          <Micro.Progress value={68} />
          <Micro.Description>3 of 5 photos sent · 2.4 MB left</Micro.Description>
          <Micro.Actions>
            <Micro.Action variant="ghost">Cancel</Micro.Action>
            <Micro.Action>View report</Micro.Action>
          </Micro.Actions>
        </Micro.Content>
      </Micro>
    </View>
  );
}

function MicroStatesDemo() {
  return (
    <View className="gap-3">
      <Micro floating={false} tone="warning" defaultExpanded>
        <Micro.Summary icon={<ClockIcon />} label="Saved on this phone" detail="2 waiting" />
        <Micro.Content>
          <Micro.Description>They send on their own when you are back online.</Micro.Description>
        </Micro.Content>
      </Micro>
      <Micro floating={false} tone="destructive" defaultExpanded>
        <Micro.Summary icon={<AlertTriangleIcon />} label="Report not sent" />
        <Micro.Content>
          <Micro.Description>The connection dropped after 4 of 5 photos.</Micro.Description>
          <Micro.Actions>
            <Micro.Action>Retry</Micro.Action>
          </Micro.Actions>
        </Micro.Content>
      </Micro>
      <View className="items-center">
        <Micro floating={false} tone="success">
          <Micro.Summary icon={<CheckCircleIcon />} label="Report received" />
        </Micro>
      </View>
    </View>
  );
}

type UploadStage = 'sending' | 'offline' | 'failed' | 'done';

const STAGE_TONE: Record<UploadStage, MicroTone> = {
  sending: 'info',
  offline: 'warning',
  failed: 'destructive',
  done: 'success',
};

/** One report going out, with the connection under the reader's thumb. */
function MicroReportVersion() {
  const [stage, setStage] = useState<UploadStage>('sending');
  const [sent, setSent] = useState(0);
  const [visible, setVisible] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const total = 5;

  useEffect(() => {
    if (stage !== 'sending') return;
    if (sent >= total) {
      setStage('done');
      return;
    }
    const timer = setTimeout(() => setSent((count) => count + 1), 1400);
    return () => clearTimeout(timer);
  }, [stage, sent]);

  useEffect(() => {
    if (stage !== 'done') return;
    const timer = setTimeout(() => {
      setExpanded(false);
      setVisible(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, [stage]);

  const restart = () => {
    setSent(0);
    setStage('sending');
    setVisible(true);
  };

  const summary = {
    sending: { icon: <Spinner size="sm" />, label: 'Sending report', detail: `${sent}/${total}` },
    offline: { icon: <ClockIcon />, label: 'Saved on this phone', detail: 'Offline' },
    failed: { icon: <AlertTriangleIcon />, label: 'Report not sent', detail: undefined },
    done: { icon: <CheckCircleIcon />, label: 'Report received', detail: undefined },
  }[stage];

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-4 px-6 pb-16 pt-24">
        <Text size="2xl" weight="bold">
          Broken streetlight
        </Text>
        <Text muted>
          Corner of Mill Lane and Station Road. The lamp has been flickering since Tuesday and went out completely last
          night.
        </Text>
        <Card>
          <Card.Header>
            <Card.Title>Connection</Card.Title>
            <Card.Description>Change it while the report sends and watch the pill follow.</Card.Description>
          </Card.Header>
          <Card.Footer className="flex-row flex-wrap gap-2">
            <Button size="sm" variant="outline" onPress={() => setStage('offline')} disabled={stage !== 'sending'}>
              Go offline
            </Button>
            <Button size="sm" variant="outline" onPress={() => setStage('sending')} disabled={stage !== 'offline'}>
              Back online
            </Button>
            <Button size="sm" variant="outline" onPress={() => setStage('failed')} disabled={stage !== 'sending'}>
              Fail
            </Button>
            <Button size="sm" variant="outline" onPress={restart}>
              Send again
            </Button>
          </Card.Footer>
        </Card>
        {Array.from({ length: 6 }, (_, index) => (
          <Card key={index}>
            <Card.Header>
              <Card.Title>{['Pothole on Ash Grove', 'Bin not collected', 'Graffiti on the underpass', 'Blocked drain', 'Fallen branch', 'Bus shelter glass'][index]}</Card.Title>
              <Card.Description>{['Sent 2 days ago', 'Sent last week', 'Closed', 'In review', 'Sent 3 weeks ago', 'Closed'][index]}</Card.Description>
            </Card.Header>
          </Card>
        ))}
      </ScrollView>
      <Micro visible={visible} tone={STAGE_TONE[stage]} expanded={expanded} onExpandedChange={setExpanded}>
        <Micro.Summary icon={summary.icon} label={summary.label} detail={summary.detail} />
        <Micro.Content>
          {stage === 'sending' || stage === 'offline' ? <Micro.Progress value={sent} max={total} /> : null}
          <Micro.Description>
            {stage === 'sending'
              ? `${sent} of ${total} photos sent`
              : stage === 'offline'
                ? 'It sends on its own when you are back online.'
                : stage === 'failed'
                  ? `The connection dropped after ${sent} of ${total} photos.`
                  : 'The council has your report. Reference SL-20418.'}
          </Micro.Description>
          {stage === 'failed' ? (
            <Micro.Actions>
              <Micro.Action variant="ghost" onPress={() => setVisible(false)}>
                Keep on phone
              </Micro.Action>
              <Micro.Action onPress={() => setStage('sending')}>Retry</Micro.Action>
            </Micro.Actions>
          ) : null}
        </Micro.Content>
      </Micro>
    </View>
  );
}

export const ENTRIES: ComponentEntry[] = [
  {
    slug: 'micro',
    name: 'Micro',
    summary: 'A status pill that stays on screen and opens in place to show details',
    demos: [
      {
        label: 'Sending a report',
        id: 'report',
        fullPage: true,
        description:
          'A report with photos sending in the background. Go offline, fail it and retry, and the one pill follows the task.',
        render: () => <MicroReportVersion />,
      },
      { label: 'Upload progress', render: () => <MicroUploadDemo /> },
      { label: 'Queued, failed and received', render: () => <MicroStatesDemo /> },
    ],
  },
];
export const ENTRIES_BY_SLUG = Object.fromEntries(ENTRIES.map((entry) => [entry.slug, entry]));
