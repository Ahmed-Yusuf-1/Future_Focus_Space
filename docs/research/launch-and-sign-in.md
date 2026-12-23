# Opening the app and getting in

Researched 2026-12-22 for Target 1. What was learned, and what we did with it.

## Starting up

| Finding | Source | What we did |
| --- | --- | --- |
| Android calls a cold start of 5 seconds or more excessive | [App startup time](https://developer.android.com/topic/performance/vitals/launch-time) | Our own limit is 2 seconds, measured on a release build with `scripts/launch-check.mjs` |
| The system splash should lead straight into the first screen, without a second splash of our own | [Splash screens](https://developer.android.com/develop/ui/views/launch/splash-screen), [expo-splash-screen](https://docs.expo.dev/versions/latest/sdk/splash-screen/) | It stays until the right screen has been drawn, then fades. Same colours as that screen, light and dark |
| Icons are cut to a circle, a square or anything between, so the drawing belongs in the middle | [Adaptive icons](https://developer.android.com/develop/ui/views/launch/icon_design_adaptive) | Separate foreground, background and one-colour layer |
| Screens can be guarded by a condition instead of being redirected afterwards | [Protected routes](https://docs.expo.dev/router/advanced/protected/) | `components/session/stage.ts` decides, `app/_layout.tsx` guards |

Read in the Firebase source: it asks its server about the saved user before it
reports one, so a slow connection means a slow start. We read the same saved
user from the phone and let Firebase correct it. No connection never signs
anyone out. A deleted or closed account does.

## Signing in and signing up

| Finding | Source | What we did |
| --- | --- | --- |
| Ask for little, use real labels, let the keyboard and password manager help, show the rules while typing | [Sign-up forms](https://web.dev/articles/sign-up-form-best-practices), [sign-in forms](https://web.dev/articles/sign-in-form-best-practices) | Labels above the fields, autofill, a checklist for the password, no "repeat your password" |
| Firebase can hide whether an email has an account, and new projects do | [Email enumeration protection](https://docs.cloud.google.com/identity-platform/docs/admin/email-enumeration-protection) | One message for a wrong email and a wrong password. Reset gives the same answer to everyone. Addresses change through a confirmed link |
| Firebase Dynamic Links stops, and email links must not depend on it | [Dynamic Links FAQ](https://firebase.google.com/support/dynamic-links-faq) | Plain confirmation emails that open a web page, so any device works. The app notices by itself |

## The first minute

| Finding | Source | What we did |
| --- | --- | --- |
| People skip tutorials, and those who read them do not do better | [Mobile tutorials](https://www.nngroup.com/articles/mobile-tutorials/), [App onboarding](https://www.nngroup.com/articles/mobile-app-onboarding/) | The tour is gone. One question instead, and the answer opens that thing |
| Ask for notifications when someone can see what they are for | [Notification permission](https://developer.android.com/develop/ui/views/notifications/notification-permission) | Asked when the first timer starts or the first reminder is set |

The timer can be tried without an account. Minutes and a running timer move
into the account that is made later.

## The moving lines

A dozen thin rings lie exactly on top of each other and read as one sharp
circle: focus. They open into a slowly turning flower: space. Holding the name
gathers them, letting go lets them bloom, with a light tap from the phone.

They hold still for people who asked for less motion, and while a screen reader
is on, because Android reports every moving frame to it.
