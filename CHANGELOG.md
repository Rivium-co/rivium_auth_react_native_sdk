## [0.5.0] - 2026-11-16

- `resendVerification({ email, password, redirectUrl?, continueUrl? })`: for projects that require a confirmed e-mail.
  When signing in fails with `EMAIL_NOT_VERIFIED`, this sends the confirmation link again. The e-mail and password
  prove the account (a wrong pair fails with `INVALID_CREDENTIALS`, like signing in). It does not sign the user in,
  and nothing is sent to an account that is already confirmed.
- `continueUrl` on `signUpWithEmail`, `sendEmailVerification` and `sendPasswordReset` (and `resendVerification`): when
  the link opens Rivium's own page, the page shows a "Continue" button to this address once the e-mail is confirmed or
  the new password is saved. It must be one of your project's link addresses; `http://localhost:<port>` works for
  development.
- `sendEmailVerification`: `redirectUrl` is optional; without it the link opens Rivium's own confirm page.
- When the project requires a confirmed e-mail, `signUpWithEmail` now always sends the confirmation e-mail (to Rivium's
  own confirm page when there is no `redirectUrl`), so `verificationSent` is true.
- Ready-made sign-in screen: after "Confirm your e-mail first", a "Send again" button sends a new confirmation link to
  the address typed ("We sent a new link to …"). New option `continueUrl`, used for the confirm and reset links.

## [0.2.0] - 2026-11-05

- `getTokenResult({ forceRefresh })`: the access token with its decoded fields, like Firebase's
  `getIdTokenResult()`. `claims` holds the custom claims your server set with `setCustomUserClaims`, at the top level
  (for example `plan`, `role`), plus `sub`, `iat`, `exp`, `auth_time` and `amr`; also `expirationTime`,
  `issuedAtTime`, `authTime` and `signInProvider`. For showing things in the app; access is still decided on the
  server. Pass `{ forceRefresh: true }` right after your server changed the claims.
- `decodeTokenPayload(token)` helper.

## [0.1.1] - 2026-10-20

- Sends `X-Rivium-SDK: auth-react-native/0.1.1` with every request so Rivium can show which SDK versions are in use.
  No behaviour change.

## [0.1.0] - 2026-10-16

- Initial release: anonymous, Apple, Google, e-mail + password, magic link and Telegram sign-in; linking a method to
  the signed-in user; `getMe`, `signOut`, `signOutEverywhere`, `deleteAccount`.
- Sessions refresh themselves (one request for concurrent callers); rotated refresh tokens are saved.
- Works with the other Rivium SDKs: `() => auth.getToken()` for Rivium Sync, Push and A/B Testing (null while signed
  out), `auth.tokenProvider` for Rivium Chat (rejects while signed out).
- Refresh token in the Keychain / Keystore with `keychainStorage` (react-native-keychain) or `secureStoreStorage` (expo-secure-store); the access token stays in memory.
- Example app in `example-app/` (iOS and Android).
