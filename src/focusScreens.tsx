import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CreatureSVG } from './art';
import { awayTime, formatTime, remainingTime, type FocusClock } from './clock';
import { collectionNames, ranges, rarities, tankCategories, tier, type FocusEvent, type FocusRecord, type Tank } from './data';
import { River } from './scenes';
import { bold, Button, Card, Chip, color, Copy, Field, Label, serif, Sheet, Title, ui } from './ui';

export type Draft = { task: string; minutes: number; away: number; tank: number; event?: FocusEvent };

function Stepper({ label, value, change, min, max, step }: {
  label: string; value: number; change: (minutes: number) => void; min: number; max: number; step: number;
}) {
  return <View style={{ gap: 8 }}>
    <Label>{label}</Label>
    <View style={[ui.spread, local.stepper]}>
      <Button secondary compact disabled={value <= min} onPress={() => change(Math.max(min, value - step))}>−</Button>
      <Text accessibilityLabel={`${value} minutes`} style={ui.smallTitle}>{value} <Text style={ui.label}>min</Text></Text>
      <Button secondary compact disabled={value >= max} onPress={() => change(Math.min(max, value + step))}>+</Button>
    </View>
  </View>;
}

export function Setup({ initial, tanks, catalog, close, next }: {
  initial: Draft; tanks: Tank[]; catalog: Record<string, string[]>; close: () => void; next: (draft: Draft) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const tank = tanks.find(item => item.slot === draft.tank) ?? tanks[0];
  const rarity = tier(draft.minutes);
  const species = catalog[tank.collection]?.[rarity];
  return <Sheet full close={close}>
    <Label>New focus session</Label>
    <Title small>What are you working on?</Title>
    <Label>Task</Label>
    <Field multiline accessibilityLabel="Task" placeholder="Study for chemistry midterm" maxLength={120}
      value={draft.task} onChangeText={task => setDraft({ ...draft, task })} />
    <Label>Tank</Label>
    <View style={ui.wrap}>
      {tanks.map(item => <Chip key={item.slot} active={tank.slot === item.slot} onPress={() => setDraft({ ...draft, tank: item.slot })}>
        {item.name}
      </Chip>)}
    </View>
    <Card><Label>Creature collection</Label><Text style={ui.strong}>{collectionNames[tank.collection]}</Text>
      <Copy dim>{tankCategories[tank.slot]} focus</Copy></Card>
    {draft.event ? <Card><Label>Duration</Label><Copy>{draft.minutes} min</Copy></Card> : <>
      <Stepper label="Duration" value={draft.minutes} change={minutes => setDraft({ ...draft, minutes })} min={5} max={240} step={5} />
      <View style={ui.wrap}>{[15, 25, 45].map(minutes => <Chip key={minutes} active={draft.minutes === minutes} onPress={() => setDraft({ ...draft, minutes })}>
        {minutes} min
      </Chip>)}</View>
    </>}
    <Stepper label="Time allowed away" value={draft.away} change={away => setDraft({ ...draft, away })} min={0} max={15} step={1} />
    <Copy dim>Focus pauses automatically if you leave the app. Your catch gets away when your time away runs out.</Copy>
    <Card><Text style={ui.strong}>{draft.event ? draft.event.kind === 'shared' ? 'Shared session · 2 anglers' : 'Challenge · 2 anglers' : 'Solo session · 1 angler'}</Text></Card>
    <Card style={{ backgroundColor: color.mint }}><Label>Possible catch</Label>
      <Text style={ui.strong}>{species ?? collectionNames[tank.collection]}</Text><Copy dim>{rarities[rarity]} · {ranges[rarity]}</Copy>
    </Card>
    <Button disabled={!draft.task.trim()} onPress={() => next({ ...draft, task: draft.task.trim() })}>Continue to casting</Button>
  </Sheet>;
}

export function Fishing({ clock, now, toggle, cancel, sendAgain, saving, error, draft, cast, goBack, dragging, discard }: {
  clock: FocusClock | null; now: number; toggle: () => void; cancel: () => void; sendAgain: () => void;
  saving: boolean; error: string; draft: Draft | null; cast: () => void; goBack: () => void; discard: () => void; dragging: (active: boolean) => void;
}) {
  if (draft) return <>
    <View><Label>Ready to cast</Label><Title small>{draft.task}</Title></View>
    <River mode="cast" onGesture={cast} dragging={dragging}>
      <View style={local.banner} pointerEvents="none">
        <Text style={local.riverTitle}>Cast your line</Text><Copy>Swipe up or right across the river</Copy>
      </View>
    </River>
    <Button onPress={cast}>Cast line</Button>
    <Button secondary onPress={goBack}>Back to setup</Button>
    <Button compact secondary onPress={discard}>Cancel casting</Button>
  </>;
  if (!clock) return null;
  if (clock.phase === 'lost') return <>
    <Label>Focus session ended</Label><Title>The fish got away</Title>
    <River />
    <Copy dim>You used up your time away.</Copy><Button onPress={cancel}>Start over</Button>
  </>;
  if (clock.phase === 'finished') return <>
    <Label>Focus complete</Label><Title small>{clock.task}</Title>
    <Card><Copy>{saving ? 'Saving your catch…' : error || 'Your catch is ready.'}</Copy>
      {!!error && <Button onPress={sendAgain}>Retry saving catch</Button>}
    </Card>
  </>;
  const paused = clock.phase === 'paused';
  return <>
    <View style={ui.spread}>
      <View style={{ flex: 1, gap: 3 }}><Label>Focus session</Label><Title small>{clock.task}</Title></View>
      <Button compact secondary onPress={toggle}>{paused ? 'Resume' : 'Pause'} · {formatTime(awayTime(clock, now))}</Button>
    </View>
    <River>
      <View pointerEvents="none" style={local.banner}>
        <Text style={local.timer}>{formatTime(remainingTime(clock, now))}</Text>
        <Text style={local.riverMeta}>{clock.eventId ? '2 anglers' : '1 angler'} · {clock.minutes} min</Text>
      </View>
      {paused && <View style={local.pause}>
        <Text style={local.riverTitle}>Session paused</Text>
        <Text style={local.riverMeta}>{formatTime(awayTime(clock, now))} before the fish gets away</Text>
        <Button secondary onPress={toggle}>Resume focus</Button>
      </View>}
    </River>
    <Button secondary onPress={cancel}>End session</Button>
  </>;
}

export function Reward({ record, save, busy, dragging }: {
  record: FocusRecord; save: (decision: 'kept' | 'exchanged', notes: string, visible: boolean) => void; busy: boolean; dragging: (active: boolean) => void;
}) {
  const [reeled, setReeled] = useState(false);
  const [notes, setNotes] = useState('');
  const [visible, setVisible] = useState(true);
  const fish = record.catches!;
  if (!reeled) return <>
    <Label>Focus complete</Label><Title>You have a bite!</Title>
    <River mode="reel" onGesture={() => setReeled(true)} dragging={dragging}>
      <View style={local.banner} pointerEvents="none">
        <Text style={local.riverTitle}>Reel in your catch</Text><Copy>Drag left or down across the river</Copy>
      </View>
    </River>
    <Button onPress={() => setReeled(true)}>Reel in</Button>
  </>;
  return <View style={local.reward}>
    <LinearGradient colors={['#83c3c1', '#256d76']} style={local.rewardArt}>
      <View style={{ width: '74%', height: '72%' }}><CreatureSVG species={fish.species} category={fish.collection} /></View>
    </LinearGradient>
    <View style={{ padding: 20, gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <Text style={local.badge}>{fish.rarity.toUpperCase()}</Text>
        <Title small>{fish.species}</Title>
        <Copy dim>{record.task} · {record.minutes} min</Copy>
      </View>
      <Label>Session notes</Label>
      <Field multiline accessibilityLabel="Session notes" placeholder="What did you finish? What should you remember next time?" maxLength={2000} value={notes} onChangeText={setNotes} />
      <View style={[ui.spread, local.rule]}><View style={{ flex: 1 }}><Text style={ui.strong}>Show this fish to friends</Text><Copy dim>You can change this later.</Copy></View>
        <Switch accessibilityLabel="Show this fish to friends" value={visible} onValueChange={setVisible} trackColor={{ true: color.water }} />
      </View>
      <Button disabled={busy} onPress={() => save('kept', notes, visible)}>Add to aquarium</Button>
      <Button disabled={busy} secondary onPress={() => save('exchanged', notes, visible)}>Exchange for ◉ {fish.value}</Button>
    </View>
  </View>;
}

const local = StyleSheet.create({
  stepper: { borderWidth: 1, borderColor: color.line, backgroundColor: color.white, padding: 8, borderRadius: 16 },
  banner: { position: 'absolute', top: 19, left: 12, right: 12, alignItems: 'center', gap: 5 },
  timer: { color: '#fff', fontFamily: serif, fontSize: 52, textShadowColor: '#336c6a88', textShadowRadius: 12, textShadowOffset: { width: 0, height: 2 } },
  riverTitle: { fontFamily: serif, fontSize: 31, color: '#fff', textShadowColor: '#12464a99', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } },
  riverMeta: { color: '#fff', fontSize: 15 },
  pause: { ...StyleSheet.absoluteFillObject, backgroundColor: '#17444c9e', gap: 13, alignItems: 'center', justifyContent: 'center' },
  reward: { borderRadius: 27, overflow: 'hidden', backgroundColor: color.white },
  rewardArt: { height: 230, alignItems: 'center', justifyContent: 'center' },
  badge: { borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, overflow: 'hidden', backgroundColor: color.mint, fontSize: 11, letterSpacing: 1.1, fontFamily: bold, color: color.deep },
  rule: { borderTopWidth: 1, borderTopColor: color.line, paddingVertical: 9 },
});
