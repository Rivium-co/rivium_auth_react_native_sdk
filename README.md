<p align="center">
  <a href="https://rivium.co">
    <img src="https://rivium.co/icon.svg" alt="Rivium" width="120" />
  </a>
</p>

<h3 align="center">Rivium Auth React Native SDK</h3>

<p align="center">
  Hosted sign-in for your React Native app's users. The SDK keeps the session fresh and gives the other Rivium SDKs a user token.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_Native-0.70+-61DAFB?logo=react&logoColor=black" alt="React Native 0.70+" />
  <img src="https://img.shields.io/badge/Expo-supported-000020?logo=expo&logoColor=white" alt="Expo supported" />
  <img src="https://img.shields.io/badge/TypeScript-5+-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5+" />
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" />
</p>

---

## Features

- **Six sign-in methods**: anonymous, Apple, Google, e-mail + password, magic link and Telegram
- **Upgrade guests**: `linkApple`, `linkGoogle` and `linkPassword` keep the user id
- **Secure storage**: the refresh token stays on this device (Keychain / Keystore); the access token lives in memory
- **Expo or bare**: `react-native-keychain` or `expo-secure-store`
- **Fresh tokens**: the access token is renewed before it expires; concurrent calls share one renewal
- **One user for every Rivium product**: hand the token to Rivium Sync, Chat, Push and A/B Testing
- **Ready-made sign-in screen**, like FirebaseUI
- **Same API as the web SDK**, pure TypeScript, no native code of its own

## Installation

```bash
npm install @rivium/auth-react-native react-native-keychain
# or, with Expo
npx expo install @rivium/auth-react-native expo-secure-store
```

For Apple / Google sign-in nonces you also need `crypto.getRandomValues`:

```bash
npm install react-native-get-random-values
```

```typescript
// index.js, before anything else
import 'react-native-get-random-values';
```

## Quick start

Turn on Rivium Auth and the sign-in methods you want in [Rivium Console](https://console.rivium.co), then:

```typescript
import * as Keychain from 'react-native-keychain';
import { createRiviumAuth, keychainStorage } from '@rivium/auth-react-native';

export const auth = createRiviumAuth({
  apiKey: 'rv_live_YOUR_PUBLIC_KEY',
  storage: keychainStorage(Keychain),
});

auth.onAuthStateChanged((userId) => {
  console.log(userId ? `signed in as ${userId}` : 'signed out');
});

await auth.signInAnonymously();
```

With Expo:

```typescript
import * as SecureStore from 'expo-secure-store';
import { createRiviumAuth, secureStoreStorage } from '@rivium/auth-react-native';

export const auth = createRiviumAuth({ apiKey: 'rv_live_YOUR_PUBLIC_KEY', storage: secureStoreStorage(SecureStore) });
```

Only the refresh token is stored (Keychain on iOS, Keystore-backed storage on Android, this device only). The access
token stays in memory. Without a `storage`, nothing survives an app restart.

Show only the methods your project has turned on:

```typescript
const { methods } = await auth.getMethods(); // e.g. ['anonymous', 'apple', 'google']
```

## Use with other Rivium products

The signed-in user's access token is the standard Rivium user token, so the other Rivium SDKs act as that user and
Sync security rules see it as `auth.uid`. No backend needed.

- **Rivium Sync, Push and A/B Testing** accept a provider that returns `null` while nobody is signed in: pass
  `() => auth.getToken()`.
- **Rivium Chat** needs a provider that always returns a token: pass `auth.tokenProvider`, which rejects with
  `UNAUTHENTICATED` while signed out, and create the Chat client after sign-in.

```typescript
import RiviumSync from '@rivium/sync-react-native';
import RiviumPush from 'rivium-push-react-native';
import RiviumAbTesting from 'rivium-ab-testing-react-native';
import { RiviumChatClient } from '@rivium/react-native-chat';

// Rivium Sync, Push and A/B Testing: null while signed out
await RiviumSync.init({ apiKey: 'rv_live_YOUR_PUBLIC_KEY', tokenProvider: () => auth.getToken() });
await RiviumPush.init({ apiKey: 'rv_live_YOUR_PUBLIC_KEY', tokenProvider: () => auth.getToken() });
await RiviumAbTesting.init({ apiKey: 'rv_live_YOUR_PUBLIC_KEY', tokenProvider: () => auth.getToken() });

// Rivium Chat: create the client after sign-in
const chat = new RiviumChatClient({
  apiKey: 'rv_live_YOUR_PUBLIC_KEY',
  userId: auth.currentUserId!,
  tokenProvider: auth.tokenProvider,
});
```

When the user signs in or out, ask the other SDKs to fetch a new token (for example
`RiviumSync.refreshUserToken()` and `RiviumAbTesting.refreshUserToken()`), ideally from `onAuthStateChanged`. More:
[Use with other Rivium products](https://rivium.co/cloud/rivium-auth/docs/other-products).

## Ready-made sign-in screen

Like FirebaseUI: Rivium's sign-in screen, with no forms to build. It shows only the methods turned on in the Console
and answers once the user signed in, or `null` when they closed it.

```tsx
import { useRiviumSignIn } from '@rivium/auth-react-native/ui';

function Account() {
  const signIn = useRiviumSignIn(auth, { appName: 'My Shop' });
  return (
    <>
      <Button
        title="Sign in"
        onPress={async () => {
          const result = await signIn.open();
          if (result) console.log('signed in', result.userId);
        }}
      />
      {signIn.element}
    </>
  );
}
```

It is the whole screen on phones and a centred card on tablets (600dp and wider), and it cannot be closed while a
sign-in runs. To put the form on a screen of your own: `<RiviumSignInScreen auth={auth} options={...}
onSignedIn={(r) => ...} />`; the modal as a component: `<RiviumSignInModal auth={auth} visible={...} onClose={...}
onSignedIn={...} />`.

| Option | What it does |
|---|---|
| `appName`, `logo` | The title ("Sign in to My Shop") and an image above it (`require('./icon.png')` or `{ uri }`) |
| `languageCode` | The language of the e-mails sent from the screen (the screen itself is in English). Default: the phone's language. Ignored when you set `auth.languageCode` yourself |
| `color` | The button colour, for example `#1f6feb`. Dark mode follows the system |
| `allowGuest` | Shows "Continue as guest" when anonymous sign-in is on. Off by default: every guest is a new user and counts toward your plan |
| `google`, `apple` | A function that gets an ID token for the hashed nonce it is given (your Google / Apple sign-in library). The button shows only when you pass it |
| `magicLinkRedirectUrl` | A link that opens your app; shows the magic link button. Your app finishes it with `signInWithMagicLink` |
| `verifyRedirectUrl`, `resetRedirectUrl` | Your own pages for the confirm and reset links. Default: Rivium's pages |
| `continueUrl` | One of your project's link addresses. Rivium's confirm and reset pages show a "Continue" button to it when they are done |
| `openUrl` | Opens the Telegram bot link (only an `https://t.me` link). Default: `Linking.openURL`; `null` shows the link as text |

When the project requires a confirmed e-mail and someone signs in before confirming, the screen says so and offers
"Send again": it sends a new confirmation link to the address they typed.

It uses only React Native's own components: nothing more to install.

## Sign-in methods

```typescript
// E-mail + password
await auth.signUpWithEmail({ email, password, redirectUrl: 'myapp://verify' });
await auth.signInWithEmail({ email, password });
await auth.sendPasswordReset({ email, redirectUrl: 'myapp://reset' }); // no redirectUrl: Rivium's reset page
await auth.resetPassword({ token, password });          // token from the link's ?token=
await auth.verifyEmail({ token });
await auth.sendEmailVerification({ redirectUrl: 'myapp://verify' }); // the signed-in user

// Not confirmed yet (signing in failed with EMAIL_NOT_VERIFIED): send the confirmation link again
await auth.resendVerification({ email, password });

// Magic link
await auth.sendMagicLink({ email, redirectUrl: 'myapp://magic' });
await auth.signInWithMagicLink({ token });

// Telegram
const { sent, botUrl } = await auth.requestTelegramCode({ phone: '+37491234567' });
await auth.verifyTelegramCode({ phone: '+37491234567', code: '123456' });
```

`redirectUrl` must start with one of the redirect URLs allowed in your project's Rivium Auth settings.

`resendVerification` is for projects that require a confirmed e-mail: the e-mail and password prove the account (a
wrong pair fails with `INVALID_CREDENTIALS`, like signing in). It does not sign the user in, and nothing is sent to an
account that is already confirmed. It takes the same optional `redirectUrl` as `signUpWithEmail`.

```typescript
try {
  await auth.signInWithEmail({ email, password });
} catch (e) {
  if (isRiviumAuthError(e) && e.code === 'EMAIL_NOT_VERIFIED') {
    await auth.resendVerification({ email, password });
  }
}
```

**`continueUrl`**: when a confirm or reset link opens Rivium's own page (no `redirectUrl`), the page shows a
"Continue" button to this address once the e-mail is confirmed or the new password is saved, so people get back to
your app or site. `signUpWithEmail`, `sendEmailVerification`, `sendPasswordReset` and `resendVerification` take it. It
must be one of your project's link addresses (Console › Auth › Settings); `http://localhost:<port>` works for
development.

```typescript
await auth.sendPasswordReset({ email, continueUrl: 'https://myshop.example/' });
```

### Apple and Google

Run the native sign-in with a nonce from the SDK, then hand its ID token to Rivium:

```typescript
const { rawNonce, hashedNonce } = await auth.createNonce();
// Give hashedNonce to your Apple / Google sign-in library as the `nonce`.
await auth.signInWithApple({ idToken, rawNonce, authorizationCode });
await auth.signInWithGoogle({ idToken, rawNonce });
```

### Upgrading an anonymous user

Linking keeps the user id, so the user's data stays theirs:

```typescript
await auth.linkApple({ idToken, rawNonce });
await auth.linkGoogle({ idToken, rawNonce });
await auth.linkPassword({ email, password });
```

If that Apple or Google account already belongs to another user, the call fails with `PROVIDER_ALREADY_LINKED`.

## Account

```typescript
const me = await auth.getMe();     // { id, anonymous, emailVerified, createdAt, providers }
await auth.signOut();              // this device
await auth.signOutEverywhere();    // every device
await auth.deleteAccount();        // deletes the user, then signs out (required by the App Store)
```

## Custom claims

Your server sets custom claims for a user with the server secret (`setCustomUserClaims`, see
[Custom claims](https://rivium.co/docs/auth/custom-claims)), for example `{ "plan": "pro" }`. Every token of the
user carries them, and Rivium Sync rules read them as `auth.token.plan`. In the app, read them to show things
(a "Pro" badge): access is still decided on the server.

```ts
const result = await auth.getTokenResult();
if (result?.claims.plan === 'pro') showProBadge();

// Right after your server changed the claims ("Check my purchase"):
await auth.getTokenResult({ forceRefresh: true });
```

## E-mail language

Confirm e-mail, password reset and magic-link e-mails go out in the language you set, like Firebase's `languageCode`.
Unset, the project's template language from the Console applies. Edit the texts in **Console › Rivium Auth › Email
templates**.

```ts
auth.languageCode = 'de'; // or auth.useDeviceLanguage()
```

See [Email templates](https://rivium.co/docs/auth/email-templates).

## Errors

Every failure is a `RiviumAuthError` with a `code`:

```typescript
import { isRiviumAuthError } from '@rivium/auth-react-native';

try {
  await auth.signInWithEmail({ email, password });
} catch (e) {
  if (isRiviumAuthError(e) && e.code === 'INVALID_CREDENTIALS') showError('Wrong e-mail or password');
  if (isRiviumAuthError(e) && e.code === 'RATE_LIMITED') retryIn(e.retryAfterSec);
}
```

Common codes: `INVALID_CREDENTIALS`, `EMAIL_TAKEN`, `WEAK_PASSWORD`, `EMAIL_NOT_VERIFIED`, `PROVIDER_ALREADY_LINKED`,
`METHOD_DISABLED`, `RATE_LIMITED`, `MAU_LIMIT`, `PRODUCT_DISABLED`, `NETWORK_ERROR`.

## Sessions

- The access token is refreshed 2 minutes before it expires. Calls made at the same time share one refresh.
- A revoked or expired session signs the user out (`onAuthStateChanged(null)`). A network error does not.

## Example app

[`example-app/`](example-app) is a React Native app (iOS and Android) with the ready-made sign-in screen, anonymous
sign-in, e-mail sign-up and sign-in, sign-out, account deletion and the current user id. It uses this SDK from the repository
(`"@rivium/auth-react-native": "file:.."`). See [example-app/README.md](example-app/README.md) to run it.

## Documentation

- [Rivium Auth Docs](https://rivium.co/cloud/rivium-auth/docs)
- [React Native SDK reference](https://rivium.co/cloud/rivium-auth/docs/sdks-react-native)
- [Use with other Rivium products](https://rivium.co/cloud/rivium-auth/docs/other-products)
- [Rivium Console](https://console.rivium.co)

## Support

- **Documentation**: [Rivium Auth Docs](https://rivium.co/cloud/rivium-auth/docs)
- **Issues**: [GitHub Issues](https://github.com/Rivium-co/rivium_auth_react_native_sdk/issues)
- **Email**: support@rivium.co

## License

MIT License - see [LICENSE](LICENSE) for details.
