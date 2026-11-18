import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { backend, unwrap } from './data';
import { Button, Card, Copy, Field, Label, Title, ui } from './ui';

export function Auth({ profile, onReady, diagnostics }: { profile?: boolean; onReady?: () => Promise<void>; diagnostics: () => void }) {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!backend || busy) return;
    setBusy(true);
    setMessage('');
    try {
      if (profile) {
        unwrap(await backend.rpc('setup_profile', { handle: username, label: name }));
        await onReady?.();
      } else if (signup) {
        const data = unwrap(await backend.auth.signUp({ email: email.trim(), password }));
        if (!data.session) {
          setSignup(false);
          setMessage('Check your email to confirm the account, then sign in here.');
        }
      } else {
        const { error } = await backend.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 22, gap: 18 }}>
    <View style={{ gap: 6 }}><Label>PomodoroQuarium</Label><Title>{profile ? 'Make it yours' : 'Find your focus'}</Title></View>
    <Card>
      {!backend ? <Copy>Set the Supabase URL and publishable key in .env to use the aquarium and focus sessions.</Copy> : <>
        {profile ? <>
          <Label>Display name</Label>
          <Field accessibilityLabel="Display name" maxLength={48} value={name} onChangeText={setName} placeholder="Nick Chen" />
          <Label>Username</Label>
          <Field accessibilityLabel="Username" autoCapitalize="none" autoCorrect={false} maxLength={24} value={username} onChangeText={setUsername} placeholder="nickchen" />
          <Copy dim>Use 3–24 letters, numbers, or underscores. Friends can find you by this name.</Copy>
        </> : <>
          <Label>Email</Label>
          <Field accessibilityLabel="Email" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} placeholder="you@example.com" />
          <Label>Password</Label>
          <Field accessibilityLabel="Password" secureTextEntry autoComplete={signup ? 'new-password' : 'current-password'} value={password} onChangeText={setPassword} placeholder="Password" />
        </>}
        <Button disabled={busy || (profile ? !name.trim() || !/^[a-z0-9_]{3,24}$/i.test(username.trim()) : !email.trim() || !password)} onPress={() => void submit()}>
          {busy ? 'Please wait…' : profile ? 'Create aquarium' : signup ? 'Create account' : 'Sign in'}
        </Button>
        {profile ? <Button secondary onPress={() => void backend!.auth.signOut()}>Sign out</Button> : <Button secondary onPress={() => { setSignup(!signup); setMessage(''); }}>
          {signup ? 'Back to sign in' : 'Create an account'}
        </Button>}
      </>}
      {message && <Text accessibilityLiveRegion="polite" style={ui.copy}>{message}</Text>}
    </Card>
    <Button compact secondary onPress={diagnostics}>Developer previews</Button>
  </ScrollView>;
}
