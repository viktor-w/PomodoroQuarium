import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const alice = '00000000-0000-4000-8000-000000000001';
const bob = '00000000-0000-4000-8000-000000000002';
const outsider = '00000000-0000-4000-8000-000000000003';
const solo = '10000000-0000-4000-8000-000000000001';
const exchange = '10000000-0000-4000-8000-000000000002';
const hostRun = '10000000-0000-4000-8000-000000000003';
const guestRun = '10000000-0000-4000-8000-000000000004';

test('migration enforces catch timing, ownership, privacy and challenge completion', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated;
      insert into auth.users values ('${alice}'),('${bob}'),('${outsider}');
    `);
    await db.exec(await readFile(new URL('../supabase/migrations/20261118000000_initial.sql', import.meta.url), 'utf8'));
    const user = async id => {
      await db.exec('reset role; set role authenticated');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
    };
    const query = async (sql, values) => (await db.query(sql, values)).rows;
    const age = async (id, seconds) => {
      await db.exec('reset role');
      await db.query("update focus_runs set started_at=clock_timestamp() - $2 * interval '1 second' where id=$1", [id, seconds]);
      await db.exec('set role authenticated');
    };

    for (const [id, name] of [[alice,'alice'],[bob,'bobby'],[outsider,'outlier']]) {
      await user(id);
      await query('select setup_profile($1,$2)', [name, name]);
    }
    await user(alice);
    const [localTank] = await query('select * from tanks where slot=0');
    assert.equal(localTank.name, 'Study Reef');
    assert.equal((await query('select * from tanks')).length, 3);

    await query("select begin_focus($1,0,'Review chemistry',25)", [solo]);
    await assert.rejects(query('select complete_focus($1)', [solo]), /timer has not elapsed/);
    await age(solo, 1501);
    await query('select complete_focus($1)', [solo]);
    await query('select complete_focus($1)', [solo]);
    const [fish] = await query('select * from catches');
    assert.equal(fish.species, 'Blue tang');
    assert.equal(fish.rarity, 'uncommon');
    assert.equal(fish.disposition, 'pending');
    await query("select resolve_catch($1,'kept','Private notes',true)", [solo]);
    await query("update tanks set name='My reef', decorations=jsonb_set(decorations,'{0,x}','0.45') where slot=0");

    await query("select begin_focus($1,0,'Read',5)", [exchange]);
    await age(exchange, 301);
    await query('select complete_focus($1)', [exchange]);
    await query("select resolve_catch($1,'exchanged','',false)", [exchange]);
    await query("select resolve_catch($1,'exchanged','',false)", [exchange]);
    assert.deepEqual(await query('select coins from profiles'), [{ coins: 5 }]);
    await query("select request_friend('@bobby')");
    await user(bob);
    assert.deepEqual(await query('select * from sessions'), []);
    await assert.rejects(query('select visit_friend($1)', [alice]), /accepted friends/);
    await query('select respond_friend($1,true)', [alice]);
    let [{ visit }] = await query('select visit_friend($1) as visit', [alice]);
    assert.equal(visit.fish.length, 1);
    assert.equal(visit.fish[0].notes, undefined);
    assert.equal(visit.tanks[0].name, 'My reef');
    assert.equal(visit.tanks[0].decorations[0].x, .45);

    await user(alice);
    await query('update profiles set show_details=true');
    await user(bob);
    [{ visit }] = await query('select visit_friend($1) as visit', [alice]);
    assert.equal(visit.fish[0].notes, 'Private notes');
    await user(alice);
    await query('select set_fish_visibility($1,false)', [solo]);
    await user(bob);
    [{ visit }] = await query('select visit_friend($1) as visit', [alice]);
    assert.deepEqual(visit.fish, []);
    await user(alice);
    await query('update profiles set show_aquarium=false');
    const [{ id: event }] = await query("select plan_event($1,'Sprint','challenge',5,now()) as id", [bob]);
    await assert.rejects(query("select begin_focus($1,0,'Sprint',5,$2)", [hostRun,event]), /unavailable/);

    await user(bob);
    assert.deepEqual(await query('select visit_friend($1) as visit', [alice]), [{ visit: null }]);
    await query('select respond_event($1,true)', [event]);
    await query("select begin_focus($1,0,'Sprint',5,$2)", [guestRun,event]);
    await age(guestRun, 10);
    await query('select publish_progress($1,8)', [guestRun]);

    await user(alice);
    assert.deepEqual(await query('select status,guest_seconds from events'), [{ status: 'accepted', guest_seconds: 8 }]);
    await query("select begin_focus($1,0,'Sprint',5,$2)", [hostRun,event]);
    await age(hostRun, 301);
    await query('select complete_focus($1)', [hostRun]);

    await user(bob);
    await age(guestRun, 301);
    await query('select complete_focus($1)', [guestRun]);
    assert.deepEqual(await query('select status,host_seconds,guest_seconds,winner from events'), [
      { status: 'complete', host_seconds: 300, guest_seconds: 300, winner: alice },
    ]);
    await user(outsider);
    assert.deepEqual(await query('select * from events'), []);
    await assert.rejects(query('select visit_friend($1)', [alice]), /accepted friends/);
    await assert.rejects(query('select complete_focus($1)', [solo]), /not started/);
    await db.exec('reset role; set role anon');
    await assert.rejects(query('select friend_list()'), /permission denied/);
  } finally {
    await db.close();
  }
});
