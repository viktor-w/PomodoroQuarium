import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { DMSans_400Regular, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import { randomUUID } from 'expo-crypto';
import type { Session } from '@supabase/supabase-js';
import { Auth } from './Auth';
import { BrandIcon } from './BrandIcon';
import { CreatureSVG } from './art';
import { EditTank, FishDetails, History, Home } from './aquariumScreens';
import { pause, resume } from './clock';
import { backend, unwrap, type FocusEvent, type FocusRecord, type Friend, type Profile, type Resident, type Tank, type Visit } from './data';
import { Fishing, Reward, Setup, type Draft } from './focusScreens';
import { AddFriend, Avatar, Friends, Plan, VisitFriend } from './socialScreens';
import { bold, Button, Card, color, Copy, icon as Icon, Label, sans, serif, Sheet, Title, ui } from './ui';
import { useFocus } from './useFocus';

const tabs = [
  { title: 'Aquarium', icon: 'home-outline' },
  { title: 'Focus', icon: 'hook' },
  { title: 'History', icon: 'text-box-outline' },
  { title: 'Friends', icon: 'account-multiple-outline' },
] as const;
type Tab = (typeof tabs)[number]['title'];
type ModalState = { name: 'setup'; draft: Draft } | { name: 'edit' | 'add' | 'account' }
  | { name: 'plan'; friend: Friend } | { name: 'visit'; friend: Friend; visit: Visit | null }
  | { name: 'fish'; fish: Resident };

function report(error: unknown) {
  const message = error && typeof error === 'object' && 'message' in error ? String(error.message) : 'Please try again.';
  Alert.alert('PomodoroQuarium', message);
}

function Diagnostics({ close }: { close: () => void }) {
  const [show, setShow] = useState<'hello' | 'styles'>('hello');
  return <Sheet close={close}>
    <Label>Developer previews</Label>
    <View style={ui.row}><Button compact secondary={show !== 'hello'} onPress={() => setShow('hello')}>Hello World</Button>
      <Button compact secondary={show !== 'styles'} onPress={() => setShow('styles')}>Style guide</Button></View>
    {show === 'hello' ? <Card><Title>Hello World</Title><Copy>PomodoroQuarium · React Native and Expo</Copy></Card> : <>
      <Card><Title small>DM Serif Display</Title><Copy>DM Sans · Body text</Copy><Text style={ui.strong}>DM Sans · Bold</Text></Card>
      <Card><Label>Palette</Label><View style={ui.wrap}>
        {[color.teal, color.water, color.mint, color.paper, color.sand, color.ink].map(value =>
          <View key={value} accessibilityLabel={value} style={{ width: 37, height: 37, borderRadius: 10, backgroundColor: value, borderWidth: 1, borderColor: color.line }} />)}
      </View></Card>
      <Card><Label>Icons and native SVG</Label><View style={ui.row}><View style={styles.brandIcon}><BrandIcon /></View>{tabs.map(tab => <Icon key={tab.title} name={tab.icon} size={25} color={color.water} />)}</View>
        <View style={{ height: 95 }}><CreatureSVG species="Blue tang" category="tropical-reef" /></View></Card>
    </>}
  </Sheet>;
}

export default function App() {
  const [fonts, fontError] = useFonts({ DMSans_400Regular, DMSans_700Bold, DMSerifDisplay_400Regular, ...Icon.font });
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!backend);
  const [diagnostics, setDiagnostics] = useState(false);
  useEffect(() => {
    if (!backend) return;
    const client = backend;
    const { data } = client.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === 'INITIAL_SESSION') setReady(true);
    });
    const setRefresh = (state: string) => {
      if (state === 'active') void client.auth.startAutoRefresh();
      else void client.auth.stopAutoRefresh();
    };
    if (AppState.currentState) setRefresh(AppState.currentState);
    const lifecycle = AppState.addEventListener('change', setRefresh);
    return () => { data.subscription.unsubscribe(); lifecycle.remove(); void client.auth.stopAutoRefresh(); };
  }, []);
  return <SafeAreaProvider><SafeAreaView style={styles.safe}>
    <StatusBar barStyle="dark-content" />
    {fontError ? <Text style={{ padding: 20 }}>The app fonts could not be loaded. {fontError.message}</Text>
      : !fonts || !ready ? <Loading /> : session ? <Account key={session.user.id} id={session.user.id} diagnostics={() => setDiagnostics(true)} />
        : <Auth diagnostics={() => setDiagnostics(true)} />}
    {diagnostics && <Diagnostics close={() => setDiagnostics(false)} />}
  </SafeAreaView></SafeAreaProvider>;
}

function Loading() {
  return <View style={styles.loading}><ActivityIndicator color={color.water} size="large" /></View>;
}

function Account({ id, diagnostics }: { id: string; diagnostics: () => void }) {
  const [profile, setProfile] = useState<Profile | null | undefined>();
  const [error, setError] = useState('');
  const loadProfile = useCallback(async () => {
    setError('');
    try {
      const next = unwrap(await backend!.from('profiles').select('*').eq('id', id).maybeSingle());
      setProfile(next as Profile | null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not load your profile');
    }
  }, [id]);
  useEffect(() => { void loadProfile(); }, [loadProfile]);
  if (error) return <View style={styles.loading}><Copy>{error}</Copy><Button onPress={() => void loadProfile()}>Retry</Button></View>;
  if (profile === undefined) return <Loading />;
  if (profile === null) return <Auth profile onReady={loadProfile} diagnostics={diagnostics} />;
  return <Quarium initialProfile={profile} diagnostics={diagnostics} />;
}

function Quarium({ initialProfile, diagnostics }: { initialProfile: Profile; diagnostics: () => void }) {
  const client = backend!;
  const userId = initialProfile.id;
  const [profile, setProfile] = useState(initialProfile);
  const [tanks, setTanks] = useState<Tank[]>([]);
  const [catalog, setCatalog] = useState<Record<string, string[]>>({});
  const [records, setRecords] = useState<FocusRecord[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [events, setEvents] = useState<FocusEvent[]>([]);
  const [tab, setTab] = useState<Tab>('Aquarium');
  const [slot, setSlot] = useState(0);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [casting, setCasting] = useState<Draft | null>(null);
  const [rewardId, setRewardId] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [socialError, setSocialError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const busyRef = useRef(false);
  const socialRequest = useRef(0);
  const close = () => setModal(null);

  const reload = useCallback(async () => {
    const [person, layouts, species] = await Promise.all([
      client.from('profiles').select('*').eq('id', userId).single().then(unwrap),
      client.from('tanks').select('*').eq('owner', userId).order('slot').then(unwrap),
      client.from('species_catalog').select('*').then(unwrap),
    ]);
    const history: FocusRecord[] = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const page = unwrap(await client.from('sessions').select('*, catches(*)').eq('owner', userId)
        .order('completed_at', { ascending: false }).order('id').range(offset, offset + pageSize - 1));
      history.push(...((page ?? []) as unknown as FocusRecord[]));
      if ((page?.length ?? 0) < pageSize) break;
    }
    setProfile(person as Profile);
    setTanks(layouts as Tank[]);
    setCatalog(Object.fromEntries((species ?? []).map(row => [row.collection, row.species])));
    setRecords(history);
  }, [client, userId]);

  const firstLoad = useCallback(async () => {
    setLoadError('');
    try {
      await reload();
      setLoaded(true);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load your aquarium.');
    }
  }, [reload]);
  useEffect(() => { void firstLoad(); }, [firstLoad]);

  const reloadSocial = useCallback(async () => {
    const request = ++socialRequest.current;
    try {
      const [list, plans] = await Promise.all([
        client.rpc('friend_list').then(unwrap),
        client.from('events').select('*').order('starts_at', { ascending: false }).then(unwrap),
      ]);
      if (request === socialRequest.current) {
        setFriends(list ?? []);
        setEvents(plans as FocusEvent[]);
        setSocialError('');
      }
    } catch (error) {
      if (request === socialRequest.current) {
        setSocialError(error instanceof Error ? error.message : 'Could not load friends.');
      }
    }
  }, [client]);

  const { clock, now, ready, change, save, saveError, sending } = useFocus(userId, reload, report);
  const eventId = clock?.eventId;
  useEffect(() => {
    if (tab !== 'Friends' && !eventId) return;
    void reloadSocial();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void reloadSocial();
    }, 2000);
    return () => clearInterval(timer);
  }, [eventId, reloadSocial, tab]);

  useEffect(() => { if (clock) setTab('Focus'); }, [clock?.id, clock?.phase === 'finished']);

  async function run(action: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try { await action(); } catch (error) { report(error); }
    finally { setBusy(false); busyRef.current = false; }
  }

  if (loadError) return <View style={styles.loading}><Copy>{loadError}</Copy><Button onPress={() => void firstLoad()}>Retry</Button></View>;
  if (!loaded || !ready) return <Loading />;
  const tank = tanks.find(item => item.slot === slot) ?? tanks[0];
  if (!tank) return <View style={styles.loading}><Copy>No tanks were found for this account.</Copy><Button onPress={() => void firstLoad()}>Retry</Button></View>;
  const fish = records.flatMap<Resident>(record => record.catches?.disposition === 'kept' ? [{ ...record, ...record.catches }] : []);
  const pending = records.find(record => record.id === rewardId && record.catches?.disposition === 'pending')
    ?? records.find(record => record.catches?.disposition === 'pending');

  function inspect(item: Resident) { setModal({ name: 'fish', fish: item }); }
  function start(event?: FocusEvent) {
    setTab('Focus');
    if (!tank) return;
    if (clock || casting || pending) {
      if (event) Alert.alert('Focus already in progress', 'Finish the current session or collect its catch before joining.');
      return;
    }
    setModal({ name: 'setup', draft: { task: event?.title ?? '', minutes: event?.minutes ?? 25, away: 2, tank: tank.slot, event } });
  }
  function cast() {
    if (!casting || clock) return;
    void run(async () => {
      const id = randomUUID();
      unwrap(await client.rpc('begin_focus', {
        session_key: id, tank_slot: casting.tank, focus_task: casting.task,
        length_minutes: casting.minutes, event_key: casting.event?.id ?? null,
      }));
      const start = Date.now();
      const next = { id, task: casting.task, tank: casting.tank, minutes: casting.minutes, eventId: casting.event?.id,
        remaining: casting.minutes * 60_000, allowance: casting.away * 60_000, phase: 'running' as const, since: start };
      change(AppState.currentState === 'active' ? next : pause(next, start));
      setCasting(null);
    });
  }
  function cancel() {
    if (!clock) return;
    function abandon() {
      if (!clock) return;
      change(null);
      void Promise.resolve(client.rpc('abandon_focus', { session_key: clock.id })).then(unwrap).catch(report);
    }
    if (clock.phase === 'lost') { abandon(); return; }
    Alert.alert('End this session?', 'The current catch will get away.', [
      { text: 'Keep focusing', style: 'cancel' }, { text: 'End session', style: 'destructive', onPress: abandon },
    ]);
  }
  function updateTank(saved: Tank) {
    return run(async () => {
      const { name, collection, decorations, maintained_at } = saved;
      const updated = unwrap(await client.from('tanks').update({ name, collection, decorations, maintained_at }).eq('owner', userId).eq('slot', saved.slot).select().single());
      setTanks(old => old.map(item => item.slot === updated.slot ? updated as Tank : item));
      close();
    });
  }
  const modalFish = modal?.name === 'fish' ? records.find(record => record.id === modal.fish.id)?.catches : null;

  return <>
    <View style={[ui.spread, styles.header]}>
      <View style={[ui.row, { flex: 1 }]}>
        <View style={styles.brandIcon}><BrandIcon /></View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.brand}>PomodoroQuarium</Text>
      </View>
      <View style={styles.coins}><Text style={ui.copy}>◉ {profile.coins}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Account" onPress={() => setModal({ name: 'account' })}><Avatar name={profile.display_name} size={38} /></Pressable>
    </View>
    <ScrollView key={tab} scrollEnabled={!dragging}
      keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      {tab === 'Aquarium' && <Home profile={profile} tank={tank} tanks={tanks} fish={fish} records={records}
        change={setSlot} edit={() => setModal({ name: 'edit' })} inspect={inspect} busy={busy}
        refresh={() => void updateTank({ ...tank, maintained_at: new Date().toISOString() })} start={() => start()} />}
      {tab === 'Focus' && <>
        {clock || casting ? <Fishing clock={clock} now={now} toggle={() => {
          if (clock) change(clock.phase === 'paused' ? resume(clock, Date.now()) : pause(clock, Date.now()));
        }} cancel={cancel} sendAgain={() => void save()} saving={sending} error={saveError} draft={casting} cast={cast} dragging={setDragging} discard={() => setCasting(null)}
          goBack={() => { if (casting) setModal({ name: 'setup', draft: casting }); }} />
          : pending ? <Reward key={pending.id} record={pending} busy={busy} dragging={setDragging} save={(decision, notes, visible) => void run(async () => {
            unwrap(await client.rpc('resolve_catch', { session_key: pending.id, decision, session_notes: notes, share_fish: visible }));
            await reload();
            setRewardId(undefined);
            setSlot(pending.tank);
            setTab('Aquarium');
          })} /> : <><Label>Focus fishing</Label><Title>Cast for focus</Title><Card>
            <Copy>Choose a task and focus duration. Finish your session to reel in a creature for your tank.</Copy>
            <Button onPress={() => start()}>Start focus session</Button>
          </Card></>}
      </>}
      {tab === 'History' && <History tanks={tanks} records={records} inspect={inspect} openReward={id => { setRewardId(id); setTab('Focus'); }} />}
      {tab === 'Friends' && <>
        {!!socialError && <Card><Copy>{socialError}</Copy><Button compact secondary onPress={() => void reloadSocial()}>Retry</Button></Card>}
        <Friends profile={profile} friends={friends} events={events} busy={busy} add={() => setModal({ name: 'add' })}
          settings={(key, value) => void run(async () => {
            setProfile(unwrap(await client.from('profiles').update({ [key]: value }).eq('id', userId).select().single()) as Profile);
          })}
          respondFriend={(friend, accept) => void run(async () => {
            unwrap(await client.rpc('respond_friend', { other_id: friend.id, accept })); await reloadSocial();
          })}
          visit={friend => void run(async () => {
            const visit = unwrap(await client.rpc('visit_friend', { other_id: friend.id })) as Visit | null;
            setModal({ name: 'visit', friend, visit });
          })}
          plan={friend => setModal({ name: 'plan', friend })}
          respondEvent={(event, accept) => void run(async () => {
            unwrap(await client.rpc('respond_event', { event_key: event.id, accept })); await reloadSocial();
          })}
          join={start} />
      </>}
    </ScrollView>
    <View style={styles.nav}>
      {tabs.map(item => <Pressable key={item.title} accessibilityRole="tab" accessibilityState={{ selected: tab === item.title }}
        onPress={() => { setDragging(false); setTab(item.title); }} style={[styles.navItem, tab === item.title && styles.navSelected]}>
        <View style={item.title === 'Focus' ? styles.focusIcon : styles.navIcon}>
          <Icon name={item.icon} size={23} color={item.title === 'Focus' ? '#fff' : tab === item.title ? color.teal : color.muted} />
        </View>
        <Text style={[styles.navLabel, tab === item.title && { color: color.teal }]}>{item.title}</Text>
      </Pressable>)}
    </View>
    {modal?.name === 'setup' && <Setup initial={modal.draft} tanks={tanks} catalog={catalog} close={close}
      next={draft => { setCasting(draft); close(); }} />}
    {modal?.name === 'edit' && <EditTank tank={tank} fish={fish} busy={busy} close={close} save={draft => void updateTank(draft)} />}
    {modal?.name === 'add' && <AddFriend busy={busy} close={close} submit={handle => void run(async () => {
      unwrap(await client.rpc('request_friend', { handle })); await reloadSocial(); close();
    })} />}
    {modal?.name === 'visit' && <VisitFriend friend={modal.friend} visit={modal.visit} close={close} />}
    {modal?.name === 'plan' && <Plan friend={modal.friend} busy={busy} close={close} submit={(title, kind, length, starts) => void run(async () => {
      unwrap(await client.rpc('plan_event', { other_id: modal.friend.id, event_title: title, event_kind: kind, length_minutes: length, start_time: starts }));
      await reloadSocial(); close();
    })} />}
    {modal?.name === 'fish' && <FishDetails fish={modal.fish} close={close} busy={busy} visible={modalFish?.visible}
      toggle={visible => void run(async () => {
        unwrap(await client.rpc('set_fish_visibility', { session_key: modal.fish.id, share_fish: visible })); await reload();
      })} />}
    {modal?.name === 'account' && <Sheet close={close}>
      <Label>Account</Label><Title small>{profile.display_name}</Title><Copy dim>@{profile.username}</Copy>
      <Button secondary onPress={() => { close(); diagnostics(); }}>Developer previews</Button>
      <Button disabled={busy} onPress={() => void run(async () => {
        const { error } = await client.auth.signOut();
        if (error) throw error;
      })}>Sign out</Button>
    </Sheet>}
  </>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.paper },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 12 },
  header: { paddingVertical: 9, paddingHorizontal: 15, borderBottomWidth: 1, borderBottomColor: color.line },
  brandIcon: { width: 35, height: 35, borderRadius: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: color.teal },
  brand: { flex: 1, color: color.deep, fontFamily: serif, fontSize: 23 },
  coins: { borderColor: color.line, borderWidth: 1, borderRadius: 22, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: color.white },
  page: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 20, gap: 14 },
  nav: { backgroundColor: color.white, flexDirection: 'row', borderColor: '#fff', borderWidth: 1, borderRadius: 25, marginHorizontal: 10, marginBottom: 5, padding: 4, gap: 3, elevation: 4 },
  navItem: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 20, paddingVertical: 4 },
  navSelected: { backgroundColor: color.mint },
  navIcon: { height: 31, justifyContent: 'center' },
  focusIcon: { width: 39, height: 39, borderRadius: 24, backgroundColor: color.teal, alignItems: 'center', justifyContent: 'center', marginTop: -10, marginBottom: 3 },
  navLabel: { fontFamily: sans, fontSize: 11, color: color.muted },
});
