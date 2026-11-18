import { useState } from 'react';
import { Text, View, Switch } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TankTabs, TankView } from './aquariumScreens';
import { formatTime } from './clock';
import type { FocusEvent, Friend, Profile, Resident, Visit } from './data';
import { bold, Button, Card, Chip, color, Copy, Field, icon as Icon, Label, Sheet, Title, ui } from './ui';

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('');
}
export function Avatar({ name, size = 43 }: { name: string; size?: number }) {
  return <LinearGradient colors={['#9bc8c1', '#639999']} style={{ height: size, width: size, borderRadius: size, alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ color: '#fff', fontFamily: bold, fontSize: 13 }}>{initials(name)}</Text>
  </LinearGradient>;
}

export function Friends({ profile, friends, events, busy, add, settings, respondFriend, visit, plan, respondEvent, join }: {
  profile: Profile; friends: Friend[]; events: FocusEvent[]; busy: boolean; add: () => void;
  settings: (key: 'show_aquarium' | 'show_details', value: boolean) => void;
  respondFriend: (friend: Friend, accept: boolean) => void; visit: (friend: Friend) => void;
  plan: (friend: Friend) => void; respondEvent: (event: FocusEvent, accept: boolean) => void; join: (event: FocusEvent) => void;
}) {
  return <>
    <View style={ui.spread}><View><Label>Focus circle</Label><Title>Friends</Title></View><Button secondary compact onPress={add}>Add friend</Button></View>
    <Card>
      <View style={ui.row}>
        <View style={{ backgroundColor: color.mint, padding: 10, borderRadius: 14 }}><Icon name="eye-outline" color={color.water} size={24} /></View>
        <View style={{ flex: 1 }}><Title small>Sharing settings</Title><Copy dim>Choose what your friends can see.</Copy></View>
      </View>
      {([
        ['show_aquarium', 'Show my aquarium'],
        ['show_details', 'Show task details'],
      ] as const).map(([key, label]) => <View key={key} style={[ui.spread, { borderTopWidth: 1, borderTopColor: color.line, paddingTop: 8 }]}>
        <View style={{ flex: 1 }}><Text style={ui.strong}>{label}</Text>{key === 'show_details' && <Copy dim>Includes task, notes, date, and duration.</Copy>}</View>
        <Switch accessibilityLabel={label} value={profile[key]} disabled={busy} onValueChange={value => settings(key, value)} trackColor={{ true: color.water }} />
      </View>)}
    </Card>
    {events.map(event => {
      const youHost = event.host === profile.id;
      const friend = friends.find(item => item.id === (youHost ? event.guest : event.host));
      const youFinished = youHost ? event.host_finished : event.guest_finished;
      const yourSeconds = youHost ? event.host_seconds : event.guest_seconds;
      const theirSeconds = youHost ? event.guest_seconds : event.host_seconds;
      return <Card key={event.id} style={{ backgroundColor: '#e2ede3' }}>
        <Label>{event.kind === 'shared' ? 'Shared session' : 'Challenge'} · {event.status === 'invited' ? 'Invitation' : event.status}</Label>
        <Title small>{event.title}</Title>
        <Copy>{friend?.display_name ?? 'Friend'} · {new Date(event.starts_at).toLocaleString()} · {event.minutes} min</Copy>
        {event.status === 'invited' && !youHost && <View style={ui.wrap}>
          <Button compact disabled={busy} onPress={() => respondEvent(event, true)}>Accept</Button>
          <Button compact secondary disabled={busy} onPress={() => respondEvent(event, false)}>Decline</Button>
        </View>}
        {event.status === 'invited' && youHost && <Copy dim>Waiting for your friend to accept.</Copy>}
        {(event.status === 'accepted' || event.status === 'complete') && <>
          <View style={ui.spread}><Copy>You · {formatTime(yourSeconds * 1000)}</Copy><Copy>{friend?.display_name ?? 'Friend'} · {formatTime(theirSeconds * 1000)}</Copy></View>
          {event.winner && <Text style={ui.strong}>{event.winner === profile.id ? 'You finished first' : `${friend?.display_name ?? 'Your friend'} finished first`}</Text>}
          {!youFinished && <Button compact disabled={Date.parse(event.starts_at) > Date.now()} onPress={() => join(event)}>Join focus</Button>}
        </>}
      </Card>;
    })}
    {!friends.length && <Card><Copy dim>Add a friend by username to visit their aquarium or plan a focus session.</Copy></Card>}
    {friends.map(friend => <Card key={friend.id}>
      <View style={ui.row}><Avatar name={friend.display_name} size={52} /><View style={{ flex: 1, paddingLeft: 5 }}>
        <Text style={ui.strong}>{friend.display_name}</Text><Copy dim>@{friend.username}</Copy>
      </View></View>
      {friend.state === 'friend' && <View style={ui.wrap}>
        <Button compact secondary disabled={busy} onPress={() => visit(friend)}>Visit</Button>
        <Button compact onPress={() => plan(friend)}>Focus together</Button>
      </View>}
      {friend.state === 'sent' && <Copy dim>Friend request sent</Copy>}
      {friend.state === 'incoming' && <View style={ui.wrap}>
        <Button compact disabled={busy} onPress={() => respondFriend(friend, true)}>Accept request</Button>
        <Button compact secondary disabled={busy} onPress={() => respondFriend(friend, false)}>Decline</Button>
      </View>}
    </Card>)}
  </>;
}

export function AddFriend({ close, submit, busy }: { close: () => void; submit: (username: string) => void; busy: boolean }) {
  const [username, setUsername] = useState('');
  return <Sheet close={close}>
    <Label>Focus circle</Label><Title small>Add friend</Title>
    <Field accessibilityLabel="Friend’s username" autoCapitalize="none" autoCorrect={false} placeholder="@username" value={username} onChangeText={setUsername} />
    <Button disabled={!username.trim() || busy} onPress={() => submit(username.trim())}>Send request</Button>
  </Sheet>;
}

export function Plan({ friend, close, submit, busy }: {
  friend: Friend; close: () => void; busy: boolean;
  submit: (title: string, kind: 'shared' | 'challenge', minutes: number, starts: string) => void;
}) {
  const [kind, setKind] = useState<'shared' | 'challenge'>('shared');
  const [title, setTitle] = useState('');
  const [length, setLength] = useState('25');
  const [delay, setDelay] = useState('0');
  const valid = /^\d+$/.test(length) && +length >= 5 && +length <= 240 && /^\d+$/.test(delay) && +delay <= 10080;
  return <Sheet close={close}>
    <View style={{ alignItems: 'center', gap: 8 }}><Avatar name={friend.display_name} size={57} />
      <Label>With {friend.display_name}</Label><Title small>Focus together</Title>
    </View>
    <View style={ui.wrap}><Chip active={kind === 'shared'} onPress={() => setKind('shared')}>Shared session</Chip>
      <Chip active={kind === 'challenge'} onPress={() => setKind('challenge')}>Challenge</Chip></View>
    <Copy dim>{kind === 'shared' ? 'Cast and focus together.' : 'Race to complete the same amount of focus time.'}</Copy>
    <Label>Session title</Label><Field accessibilityLabel="Session title" maxLength={120} value={title} onChangeText={setTitle} placeholder="Midterm deep-dive" />
    <Label>Duration in minutes</Label><Field accessibilityLabel="Duration in minutes" keyboardType="number-pad" maxLength={3} value={length} onChangeText={setLength} />
    <Label>Start in how many minutes?</Label><Field accessibilityLabel="Minutes until start" keyboardType="number-pad" maxLength={5} value={delay} onChangeText={setDelay} />
    <Copy dim>Use 0 to start as soon as your friend accepts.</Copy>
    <Button disabled={busy || !valid || !title.trim()} onPress={() => submit(title.trim(), kind, +length, new Date(Date.now() + +delay * 60_000).toISOString())}>Send invitation</Button>
  </Sheet>;
}

export function VisitFriend({ friend, visit, close }: { friend: Friend; visit: Visit | null; close: () => void }) {
  const [slot, setSlot] = useState(0);
  const [fish, setFish] = useState<Resident | null>(null);
  const tank = visit?.tanks.find(item => item.slot === slot);
  return <Sheet full close={close}>
    <Label>Visiting @{friend.username}</Label><Title small>{friend.display_name}’s aquarium</Title>
    {visit && tank ? <>
      <TankTabs tanks={visit.tanks} active={slot} change={next => { setSlot(next); setFish(null); }} />
      <TankView tank={tank} fish={visit.fish} inspect={setFish} />
      {fish && <Card>
        <Label>{fish.rarity}</Label><Title small>{fish.species}</Title>
        {fish.task && <Copy>{fish.task} · {fish.minutes} min</Copy>}
        {fish.completed_at && <Copy dim>{new Date(fish.completed_at).toLocaleString()}</Copy>}
        {!!fish.notes && <Copy>{fish.notes}</Copy>}
      </Card>}
      <Copy dim>Tap a fish to inspect it.</Copy>
    </> : <Copy>This aquarium is private.</Copy>}
  </Sheet>;
}
