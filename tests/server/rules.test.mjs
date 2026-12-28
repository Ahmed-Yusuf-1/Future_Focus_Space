import { after, before, beforeEach, describe, test } from 'node:test';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ADA, as, BEN, EVE, openRules } from './people.mjs';

let env;
before(async () => {
  env = await openRules();
});
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const dbOf = (person, options) => as(env, person, options).firestore();
/** Puts something there the way the server would. */
const given = (path, data) =>
  env.withSecurityRulesDisabled((server) =>
    setDoc(doc(server.firestore(), path), data),
  );

const TOKEN = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]';

describe('profiles', () => {
  const profile = {
    uid: ADA.uid,
    email: ADA.email,
    displayName: 'Ada',
    pushToken: null,
  };

  test('are created and changed by their owner, like every app version does', async () => {
    const mine = doc(dbOf(ADA), 'users/ada');
    const merge = { merge: true };
    await assertSucceeds(
      setDoc(mine, { ...profile, createdAt: serverTimestamp() }),
    );
    await assertSucceeds(setDoc(mine, { lastActive: Date.now() }, merge));
    await assertSucceeds(
      setDoc(
        mine,
        {
          email: ADA.email,
          emailLower: ADA.email,
          pushProjectId: '00d167b6-6db3-4858-b15d-985594837ba1',
          pushToken: TOKEN,
          lastActive: Date.now(),
        },
        merge,
      ),
    );
    await assertSucceeds(setDoc(mine, { pushToken: null }, merge));
    await assertSucceeds(
      setDoc(
        mine,
        {
          displayName: 'Ada L',
          email: ADA.email,
          photoURL: 'https://firebasestorage.googleapis.com/v0/b/x/o/y',
          updatedAt: new Date(),
        },
        merge,
      ),
    );
    await assertSucceeds(getDoc(mine));
  });

  test('can start with any of these writes, in any order', async () => {
    await assertSucceeds(
      setDoc(doc(dbOf(ADA), 'users/ada'), { lastActive: 1 }, { merge: true }),
    );
  });

  test('that hold something from an old version still accept changes', async () => {
    await given('users/ada', { ...profile, email: 7, theme: { old: true } });
    await assertSucceeds(
      setDoc(doc(dbOf(ADA), 'users/ada'), { lastActive: 1 }, { merge: true }),
    );
  });

  test('are closed to everybody else', async () => {
    await given('users/ada', profile);
    const theirs = (db) => doc(db, 'users/ada');
    const visitor = env.unauthenticatedContext().firestore();
    for (const db of [dbOf(BEN), visitor]) {
      await assertFails(getDoc(theirs(db)));
      await assertFails(updateDoc(theirs(db), { displayName: 'Mine' }));
      await assertFails(getDocs(collection(db, 'users')));
    }
  });

  test('take only known fields, of a sensible kind and size', async () => {
    await given('users/ada', profile);
    const mine = doc(dbOf(ADA), 'users/ada');
    await assertFails(updateDoc(mine, { isAdmin: true }));
    await assertFails(updateDoc(mine, { uid: 'ben' }));
    await assertFails(updateDoc(mine, { displayName: 'x'.repeat(500) }));
    await assertFails(updateDoc(mine, { displayName: ['Ada'] }));
    await assertFails(updateDoc(mine, { pushToken: 'x'.repeat(5000) }));
    await assertFails(updateDoc(mine, { lastActive: 'now' }));
  });

  test('are deleted by the server only, together with everything else', async () => {
    await given('users/ada', profile);
    await assertFails(deleteDoc(doc(dbOf(ADA), 'users/ada')));
  });

  test('do not come back after the account was deleted', async () => {
    const later = Timestamp.fromMillis(Date.now() + 3_600_000);
    await given('_deleted_accounts/ada', { expiresAt: later });
    const db = dbOf(ADA);
    await assertFails(
      setDoc(doc(db, 'users/ada'), { pushToken: null }, { merge: true }),
    );
    await assertFails(
      addDoc(collection(db, 'study_history'), {
        userId: ADA.uid,
        topic: 'cells',
        weaknesses: [],
        timestamp: Timestamp.now(),
      }),
    );
    // A deletion that broke off must not lock its person out.
    await given('_deleted_accounts/ada', {
      expiresAt: Timestamp.fromMillis(1),
    });
    await assertSucceeds(
      setDoc(doc(db, 'users/ada'), { pushToken: null }, { merge: true }),
    );
  });
});

describe('study history', () => {
  const entry = {
    userId: ADA.uid,
    topic: 'photosynthesis',
    weaknesses: ['stroma'],
    timestamp: Timestamp.now(),
  };

  test('is saved, found and updated by its owner', async () => {
    const all = collection(dbOf(ADA), 'study_history');
    const { id } = await assertSucceeds(addDoc(all, entry));
    await assertSucceeds(
      getDocs(
        query(
          all,
          where('userId', '==', ADA.uid),
          where('topic', '==', 'photosynthesis'),
        ),
      ),
    );
    await assertSucceeds(
      updateDoc(doc(all, id), {
        weaknesses: ['chlorophyll'],
        timestamp: Timestamp.now(),
      }),
    );
  });

  test('of somebody else can be neither read nor written', async () => {
    await given('study_history/one', entry);
    const theirs = doc(dbOf(BEN), 'study_history/one');
    await assertFails(getDoc(theirs));
    await assertFails(updateDoc(theirs, { weaknesses: [] }));
    await assertFails(updateDoc(theirs, { userId: BEN.uid }));
    await assertFails(setDoc(theirs, { ...entry, userId: BEN.uid }));
    await assertFails(deleteDoc(theirs));
    await assertFails(getDocs(collection(dbOf(BEN), 'study_history')));
  });

  test('cannot be written in another name or given away', async () => {
    const all = collection(dbOf(BEN), 'study_history');
    await assertFails(addDoc(all, entry));
    await given('study_history/one', { ...entry, userId: BEN.uid });
    await assertFails(updateDoc(doc(all, 'one'), { userId: ADA.uid }));
  });

  test('takes only known fields of a sensible size', async () => {
    const all = collection(dbOf(ADA), 'study_history');
    await assertFails(addDoc(all, { ...entry, note: 'x' }));
    await assertFails(addDoc(all, { ...entry, topic: 'x'.repeat(5000) }));
    await assertFails(
      addDoc(all, { ...entry, weaknesses: Array(500).fill('x') }),
    );
  });
});

describe('invitations', () => {
  const invitation = {
    senderEmail: ADA.email,
    senderUid: ADA.uid,
    senderName: 'Ada',
    receiverEmail: BEN.email,
    status: 'pending',
    createdAt: Date.now(),
    expiresAt: Timestamp.fromMillis(Date.now() + 3_600_000),
  };
  const path = 'invitations/one';
  const of = (person, options) => doc(dbOf(person, options), path);

  test('are only created by the server', async () => {
    const all = collection(dbOf(ADA), 'invitations');
    await assertFails(addDoc(all, invitation));
    await assertFails(setDoc(of(ADA), invitation));
  });

  test('can be read by the two people in them and nobody else', async () => {
    await given(path, invitation);
    await assertSucceeds(getDoc(of(ADA)));
    await assertSucceeds(getDoc(of(BEN)));
    await assertFails(getDoc(of(EVE)));
    await assertFails(
      getDoc(doc(env.unauthenticatedContext().firestore(), path)),
    );
  });

  test('are not shown to someone who only claims the address', async () => {
    await given(path, invitation);
    const claims = { uid: 'other', email: BEN.email };
    await assertFails(getDoc(of(claims, { isConfirmed: false })));
    await assertFails(
      updateDoc(of(claims, { isConfirmed: false }), { status: 'accepted' }),
    );
  });

  test('are found by the search of the new and the old app', async () => {
    await given(path, invitation);
    await given('invitations/old', { ...invitation, receiverUid: BEN.uid });
    const all = collection(dbOf(BEN), 'invitations');
    const pending = where('status', '==', 'pending');
    const listen = (search) =>
      new Promise((resolve, reject) => {
        const stop = onSnapshot(
          search,
          (found) => {
            stop();
            resolve(found.size);
          },
          reject,
        );
      });
    const byEmail = query(
      all,
      where('receiverEmail', '==', BEN.email),
      pending,
    );
    const byUid = query(all, where('receiverUid', '==', BEN.uid), pending);
    if ((await listen(byEmail)) !== 2) throw new Error('not found by email');
    if ((await listen(byUid)) !== 1) throw new Error('not found by uid');
    await assertFails(getDocs(all));
    await assertFails(
      getDocs(query(all, where('receiverEmail', '==', ADA.email), pending)),
    );
  });

  test('go through a whole session, with every write the app makes', async () => {
    await given(path, invitation);
    const now = Date.now();
    const steps = [
      [BEN, { status: 'accepted', receiverName: 'Ben' }],
      [
        ADA,
        {
          status: 'started',
          startTime: now,
          chosenLength: 25,
          syncedTimeLeft: 1_505_000,
          syncTimestamp: now,
        },
      ],
      [ADA, { syncedTimeLeft: 1_500_000, syncTimestamp: now }],
      // Versions after 1.0.4 also say which phase they mean.
      [
        ADA,
        {
          syncedTimeLeft: 300_000,
          syncTimestamp: now,
          phase: 'break',
          points: 1,
        },
      ],
      [
        BEN,
        { isPaused: true, pausedBy: BEN.email, pausedAt: now, resumedBy: null },
      ],
      [
        BEN,
        {
          isPaused: false,
          pausedBy: null,
          pausedAt: null,
          resumedBy: BEN.email,
          syncedTimeLeft: 1_400_000,
          syncTimestamp: now,
        },
      ],
      [ADA, { status: 'paused', pausedBy: ADA.email }],
      [ADA, { status: 'started' }],
      [BEN, { status: 'finished' }],
      // Both apps say so, and one last time signal may still be on its way.
      [ADA, { status: 'finished' }],
      [ADA, { syncedTimeLeft: 1_390_000, syncTimestamp: now }],
    ];
    for (const [who, change] of steps)
      await assertSucceeds(updateDoc(of(who), change));
  });

  test('can be declined, withdrawn and left', async () => {
    await given(path, invitation);
    await assertSucceeds(updateDoc(of(BEN), { status: 'rejected' }));
    await given(path, invitation);
    await assertSucceeds(updateDoc(of(ADA), { status: 'finished' }));
    await given(path, { ...invitation, status: 'paused' });
    await assertSucceeds(updateDoc(of(BEN), { status: 'left' }));
  });

  test('cannot be accepted by the person who sent them', async () => {
    await given(path, invitation);
    await assertFails(updateDoc(of(ADA), { status: 'accepted' }));
    await assertFails(updateDoc(of(ADA), { status: 'started' }));
    await assertFails(updateDoc(of(ADA), { receiverName: 'Ben' }));
  });

  test('cannot be accepted after they ran out, or revived after the end', async () => {
    const past = Timestamp.fromMillis(Date.now() - 1000);
    await given(path, { ...invitation, expiresAt: past });
    await assertFails(updateDoc(of(BEN), { status: 'accepted' }));
    for (const status of ['rejected', 'left', 'finished']) {
      await given(path, { ...invitation, status });
      await assertFails(updateDoc(of(BEN), { status: 'accepted' }));
      await assertFails(updateDoc(of(ADA), { status: 'started' }));
    }
  });

  test('from an old version without an end date still work', async () => {
    const { expiresAt, ...old } = invitation;
    await given(path, { ...old, receiverUid: BEN.uid });
    await assertSucceeds(updateDoc(of(BEN), { status: 'accepted' }));
  });

  test('keep who they are from and to, and take nothing unknown', async () => {
    await given(path, { ...invitation, status: 'started' });
    for (const change of [
      { senderEmail: EVE.email },
      { senderUid: BEN.uid },
      { senderName: 'Your bank' },
      { receiverEmail: EVE.email },
      { receiverUid: EVE.uid },
      { createdAt: 1 },
      { expiresAt: Timestamp.fromMillis(Date.now() * 2) },
      { message: 'hello' },
      { status: 'whatever' },
      { pausedBy: ADA.email },
      { syncedTimeLeft: 'soon' },
      { phase: 'holiday' },
      { points: 4 },
      { startTime: Date.now() },
    ])
      await assertFails(updateDoc(of(BEN), change));
  });

  test('cannot be deleted or touched by a third person', async () => {
    await given(path, invitation);
    await assertFails(deleteDoc(of(ADA)));
    await assertFails(deleteDoc(of(BEN)));
    await assertFails(updateDoc(of(EVE), { status: 'finished' }));
  });
});

describe('everything else', () => {
  test('is closed, also with your own name on it', async () => {
    const db = dbOf(ADA);
    const data = { userId: ADA.uid, count: 0 };
    for (const place of [
      '_rate_limits/one',
      '_deleted_accounts/ada',
      '_push_receipts/ada',
      '_ai_reports/one',
      'timers/one',
      'users/ada/notes/one',
    ]) {
      await given(place, data);
      await assertFails(getDoc(doc(db, place)));
      await assertFails(setDoc(doc(db, place), data));
      await assertFails(updateDoc(doc(db, place), data));
      await assertFails(deleteDoc(doc(db, place)));
    }
  });
});
