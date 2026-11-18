import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { CreatureSVG, type DecorColor, type DecorType } from './art';
import { collectionNames, tankCategories, type FocusRecord, type Profile, type Resident, type Tank } from './data';
import { Aquarium } from './scenes';
import { bold, Button, Card, Chip, color, Copy, Field, icon as Icon, Label, serif, Sheet, Title, ui } from './ui';

export function TankTabs({ tanks, active, change }: { tanks: Tank[]; active: number; change: (slot: number) => void }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
    {tanks.map(tank => <Chip key={tank.slot} active={active === tank.slot} onPress={() => change(tank.slot)}>{tank.name}</Chip>)}
  </ScrollView>;
}

export function TankView({ tank, fish, inspect }: { tank: Tank; fish: Resident[]; inspect: (fish: Resident) => void }) {
  const residents = fish.filter(item => item.tank === tank.slot);
  return <Aquarium decorations={tank.decorations} fish={residents} inspect={inspect}>
    <View style={local.caption}>
      <Text style={{ color: '#fff', fontFamily: serif, fontSize: 25 }}>{tank.name}</Text>
      <Text style={{ color: '#fff', fontFamily: bold, fontSize: 12 }}>{tankCategories[tank.slot]} · {residents.length} {residents.length === 1 ? 'resident' : 'residents'}</Text>
    </View>
  </Aquarium>;
}

function localDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
function streak(records: FocusRecord[]) {
  const days = new Set(records.map(record => localDay(new Date(record.completed_at)).getTime()));
  const day = localDay(new Date());
  if (!days.has(day.getTime())) day.setDate(day.getDate() - 1);
  let length = 0;
  while (days.has(day.getTime())) {
    length++;
    day.setDate(day.getDate() - 1);
  }
  return length;
}
function minutesLabel(minutes: number) {
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function Home({ profile, tank, tanks, fish, records, change, edit, inspect, refresh, start, busy }: {
  profile: Profile; tank: Tank; tanks: Tank[]; fish: Resident[]; records: FocusRecord[];
  change: (slot: number) => void; edit: () => void; inspect: (fish: Resident) => void;
  refresh: () => void; start: () => void; busy: boolean;
}) {
  const today = localDay(new Date()).getTime();
  const focused = records.filter(record => Date.parse(record.completed_at) >= today);
  const total = focused.reduce((sum, record) => sum + record.minutes, 0);
  const daysAgo = Math.max(0, Math.floor((Date.now() - Date.parse(tank.maintained_at)) / 86_400_000));
  const health = Math.max(0, 100 - daysAgo * 12);
  return <>
    <View style={ui.spread}>
      <View style={{ flex: 1, gap: 4 }}><Label>Welcome back, {profile.display_name.split(' ')[0]}</Label><Title>{tank.name}</Title></View>
      <Button compact secondary onPress={edit}>Edit tank</Button>
    </View>
    <TankTabs tanks={tanks} active={tank.slot} change={change} />
    <TankView tank={tank} fish={fish} inspect={inspect} />
    <Card>
      <View style={ui.spread}><Text style={ui.strong}>Water health</Text><Text style={ui.strong}>{health}%</Text></View>
      <View accessibilityLabel={`Water health ${health} percent`} style={local.meter}>
        <View style={{ height: 6, width: `${health}%`, backgroundColor: color.water }} />
      </View>
      <Copy dim>{daysAgo ? `Maintained ${daysAgo} ${daysAgo === 1 ? 'day' : 'days'} ago` : 'Maintained today'}</Copy>
      <View style={ui.row}><Button compact secondary disabled={busy} onPress={refresh}>Refresh water</Button></View>
    </Card>
    <Card><Label>Today’s focus</Label><Title>{total} min</Title>
      <View style={ui.row}>{[0, 1, 2, 3].map(item => <View key={item} style={[local.check, item < focused.length && { backgroundColor: color.water }]}>
        {item < focused.length && <Icon name="check" size={18} color="#fff" />}
      </View>)}</View>
      <Button secondary onPress={start}>Start next session</Button>
    </Card>
    <Card><Label>Aquarium development</Label>
      <Text style={ui.strong}>Level {1 + Math.floor(fish.length / 2)} · {fish.length} {fish.length === 1 ? 'resident' : 'residents'}</Text>
    </Card>
  </>;
}

const decorationTypes: DecorType[] = ['coral', 'grass', 'rocks', 'shell', 'pebbles', 'driftwood'];
const decorationColors: DecorColor[] = ['natural', 'coral', 'mint', 'violet', 'sand'];

export function EditTank({ tank, fish, save, close, busy }: {
  tank: Tank; fish: Resident[]; save: (tank: Tank) => void; close: () => void; busy: boolean;
}) {
  const [draft, setDraft] = useState(tank);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState('');
  const item = draft.decorations.find(decoration => decoration.id === selected);
  return <Sheet full close={close} scrollEnabled={!dragging}>
    <Label>Aquarium</Label><Title small>Edit tank</Title>
    <Label>Tank name</Label><Field accessibilityLabel="Tank name" value={draft.name} maxLength={40} onChangeText={name => setDraft(old => ({ ...old, name }))} />
    <Label>Creature collection</Label>
    <View style={ui.wrap}>{Object.entries(collectionNames).map(([key, label]) =>
      <Chip key={key} active={draft.collection === key} onPress={() => setDraft(old => ({ ...old, collection: key }))}>{label}</Chip>)}</View>
    <Copy dim>Drag a decoration to move it. Tap it to change its color or remove it.</Copy>
    <Aquarium decorations={draft.decorations} fish={fish.filter(resident => resident.tank === tank.slot)} height={360}
      select={decoration => setSelected(decoration.id)} dragging={setDragging}
      move={next => setDraft(old => ({ ...old, decorations: old.decorations.map(decoration => decoration.id === next.id ? next : decoration) }))} />
    {item && <>
      <Label>{item.type} color</Label>
      <View style={ui.wrap}>{decorationColors.map(tint => <Chip key={tint} active={item.color === tint}
        onPress={() => setDraft(old => ({ ...old, decorations: old.decorations.map(decoration => decoration.id === selected ? { ...decoration, color: tint } : decoration) }))}>{tint}</Chip>)}</View>
      <Button compact secondary onPress={() => {
        setDraft(old => ({ ...old, decorations: old.decorations.filter(decoration => decoration.id !== selected) }));
        setSelected('');
      }}>Remove {item.type}</Button>
    </>}
    {draft.decorations.length < 16 && <>
      <Label>Add a decoration</Label>
      <View style={ui.wrap}>{decorationTypes.map(type => <Chip key={type} onPress={() => {
        const id = randomUUID();
        setDraft(old => ({ ...old, decorations: [...old.decorations, { id, type, color: 'natural', x: .5, y: .77 }] }));
        setSelected(id);
      }}>{type}</Chip>)}</View>
    </>}
    <Button disabled={busy || !draft.name.trim()} onPress={() => save({ ...draft, name: draft.name.trim() })}>Save tank</Button>
  </Sheet>;
}

export function History({ records, tanks, inspect, openReward }: {
  records: FocusRecord[]; tanks: Tank[]; inspect: (fish: Resident) => void; openReward: (id: string) => void;
}) {
  const [collection, setCollection] = useState('');
  const [date, setDate] = useState(0);
  const start = localDay(new Date());
  if (date > 1) start.setDate(start.getDate() - date + 1);
  const filtered = records.filter(record =>
    (!collection || record.catches?.collection === collection) &&
    (!date || Date.parse(record.completed_at) >= start.getTime()));
  const summary = [
    [minutesLabel(filtered.reduce((sum, record) => sum + record.minutes, 0)), 'Total focus'],
    [filtered.length, 'Sessions'],
    [filtered.filter(record => record.catches?.disposition === 'kept').length, 'In tanks'],
    [`${streak(records)}d`, 'Streak'],
  ];
  return <>
    <View><Label>Field journal</Label><Title>Your focused hours</Title></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {[['', 'All creatures'], ...Object.entries(collectionNames)].map(([key, label]) =>
        <Chip key={key} active={collection === key} onPress={() => setCollection(key)}>{label}</Chip>)}
    </ScrollView>
    <View style={ui.wrap}>
      <Label>Date</Label>
      {[[0, 'All time'], [1, 'Today'], [7, '7 days'], [30, '30 days']].map(([key, label]) =>
        <Chip key={key} active={date === key} onPress={() => setDate(Number(key))}>{label}</Chip>)}
    </View>
    <Card style={{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 6, gap: 3 }}>
      {summary.map(([value, label]) => <View key={label} style={{ alignItems: 'center' }}>
        <Text style={{ fontFamily: serif, fontSize: 21 }}>{value}</Text><Text style={{ color: color.muted, fontSize: 10 }}>{label}</Text>
      </View>)}
    </Card>
    {!filtered.length && <Card><Copy dim>No focus sessions in this view.</Copy></Card>}
    {filtered.map(record => {
      const fish = record.catches;
      return <Card key={record.id} style={{ backgroundColor: '#eff5ef', borderLeftColor: '#70aeb0', borderLeftWidth: 4 }}>
        <Label>{new Date(record.completed_at).toLocaleString()}</Label>
        <View style={ui.spread}>
          <View style={{ flex: 1, gap: 7 }}>
            <Title small>{record.task}</Title>
            <Copy dim>{record.minutes} min · {tanks.find(tank => tank.slot === record.tank)?.name} · {record.event_id ? 'Together' : 'Solo'}</Copy>
            {fish && <Text style={ui.strong}>{fish.species} · {fish.rarity}</Text>}
          </View>
          {fish && <View style={{ width: 88, height: 65 }}><CreatureSVG species={fish.species} category={fish.collection} /></View>}
        </View>
        {!!record.notes && <Copy>{record.notes}</Copy>}
        {fish?.disposition === 'pending' && <Button secondary compact onPress={() => openReward(record.id)}>Collect catch</Button>}
        {fish?.disposition === 'kept' && <Button secondary compact onPress={() => inspect({ ...record, ...fish })}>View resident</Button>}
        {fish?.disposition === 'exchanged' && <Copy dim>Exchanged for ◉ {fish.value}</Copy>}
      </Card>;
    })}
  </>;
}

export function FishDetails({ fish, close, visible, toggle, busy }: {
  fish: Resident; close: () => void; visible?: boolean; toggle?: (value: boolean) => void; busy?: boolean;
}) {
  return <Sheet close={close}>
    <Label>{fish.rarity}</Label><Title small>{fish.species}</Title>
    <View style={{ height: 150, borderRadius: 18, backgroundColor: color.mint }}><CreatureSVG species={fish.species} category={fish.collection} /></View>
    {fish.task && <Text style={ui.strong}>{fish.task} · {fish.minutes} min</Text>}
    {fish.completed_at && <Copy dim>{new Date(fish.completed_at).toLocaleString()}</Copy>}
    {!!fish.notes && <Copy>{fish.notes}</Copy>}
    {toggle && <View style={ui.spread}><Text style={ui.strong}>Show this fish to friends</Text>
      <Switch accessibilityLabel="Show this fish to friends" disabled={busy} value={visible} onValueChange={toggle} trackColor={{ true: color.water }} />
    </View>}
  </Sheet>;
}

const local = StyleSheet.create({
  caption: { alignSelf: 'flex-start', borderRadius: 13, paddingHorizontal: 9, paddingVertical: 5, backgroundColor: '#123f46bc' },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  meter: { height: 6, backgroundColor: color.line, borderRadius: 4, overflow: 'hidden' },
});
