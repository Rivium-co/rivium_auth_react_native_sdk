// The sign-in screens' flow against a real Rivium Auth project. Skipped unless the environment gives a project:
// RIVIUM_AUTH_LIVE_KEY, RIVIUM_AUTH_LIVE_BASE_URL, RIVIUM_AUTH_LIVE_EMAIL (a new address), RIVIUM_AUTH_LIVE_PASSWORD
// and RIVIUM_AUTH_LIVE_MAGIC_URL (an allowed redirect URL). The project needs password (no required confirmation),
// magic link and anonymous sign-in on.
import { describe, expect, it } from 'vitest';
import { RiviumAuth } from '../src/client';
import { MemoryStorage } from '../src/storage';
import type { SignInResult } from '../src/types';
import { SignInController } from '../src/ui/controller';
import type { SignInUiOptions } from '../src/ui/options';
import { uiStrings } from '../src/ui/strings';

const env = process.env;
const key = env.RIVIUM_AUTH_LIVE_KEY ?? '';
const baseUrl = env.RIVIUM_AUTH_LIVE_BASE_URL;
const email = env.RIVIUM_AUTH_LIVE_EMAIL ?? '';
const password = env.RIVIUM_AUTH_LIVE_PASSWORD ?? '';
const magicUrl = env.RIVIUM_AUTH_LIVE_MAGIC_URL ?? '';

async function open(auth: RiviumAuth, lang: string) {
  const signedIn: SignInResult[] = [];
  const options: SignInUiOptions = { languageCode: lang, appName: 'Tikashop', allowGuest: true, magicLinkRedirectUrl: magicUrl };
  const c = new SignInController(auth, options, uiStrings(lang), (r) => signedIn.push(r));
  await c.load();
  return { c, signedIn };
}

describe.skipIf(!key)('sign-in screens on a real Rivium Auth project', () => {
  it('sign up, wrong password, sign in, reset, magic link, guest', async () => {
    const auth = new RiviumAuth({ apiKey: key, baseUrl, storage: new MemoryStorage() });
    // The screens' language for the run, and the texts expected in it.
    let lang = 'en';
    let expected = { title: 'Sign in to Tikashop', wrong: 'Wrong e-mail or password.' };

    // Only the methods the project turned on.
    let s = await open(auth, lang);
    expect(s.c.view).toBe('home');
    expect([s.c.showPassword, s.c.showMagicLink, s.c.showGuest, s.c.showTelegram]).toEqual([true, true, true, false]);
    expect(s.c.title).toBe(expected.title);
    expect(auth.languageCode).toBe(lang);

    s.c.go('signUp');
    s.c.email = email;
    s.c.password = password;
    await s.c.signUp();
    expect(s.c.errorText).toBeNull();
    expect(s.signedIn).toHaveLength(1);
    const id = s.signedIn[0].userId;
    console.log(`signed up: ${id}`);
    s.c.close();
    expect(auth.languageCode).toBeNull();
    await auth.signOut();

    s = await open(auth, lang);
    s.c.email = email;
    s.c.password = 'not-the-password-1';
    await s.c.signIn();
    expect(s.c.errorText).toBe(expected.wrong);
    expect(s.signedIn).toEqual([]);
    s.c.password = password;
    await s.c.signIn();
    expect(s.signedIn).toEqual([{ userId: id }]);
    expect(auth.isSignedIn).toBe(true);
    console.log('signed in again: same user');
    s.c.close();
    await auth.signOut();

    s = await open(auth, lang);
    s.c.email = email;
    s.c.go('forgot');
    await s.c.sendReset();
    expect(s.c.errorText).toBeNull();
    expect([s.c.view, s.c.sent]).toEqual(['sent', 'reset']);
    console.log('reset sent');
    s.c.close();

    s = await open(auth, lang);
    s.c.go('magicLink');
    s.c.email = email;
    await s.c.sendMagicLink();
    expect(s.c.errorText).toBeNull();
    expect([s.c.view, s.c.sent]).toEqual(['sent', 'magicLink']);
    console.log('magic link sent');
    s.c.close();

    s = await open(auth, 'en');
    await s.c.continueAsGuest();
    expect(s.c.errorText).toBeNull();
    expect(s.signedIn).toHaveLength(1);
    expect(s.signedIn[0].userId).not.toBe(id);
    expect((await auth.getMe()).anonymous).toBe(true);
    console.log(`guest: ${s.signedIn[0].userId}`);
    s.c.close();
    expect(auth.languageCode).toBeNull();
  }, 60_000);
});
