# A timer that is right, and a signal on time

Read on 2026-12-28 for Target 5.

## Counting

A phone stops the code of an app that nobody looks at, on iOS within seconds and
on Android soon after. A timer that counts ticks is therefore wrong as soon as
somebody leaves the app. So a phase only knows **when it ends**, and everything
else is worked out from that and the clock. The rules are in
`components/timer/clock.ts`, without anything of the phone in them.

## The signal at the end

- Without a permission, Android only promises that an alarm rings **about** on
  time, and later when the phone sleeps. We saw up to two minutes in Target 3.
- Since Android 14 an app that asks for `SCHEDULE_EXACT_ALARM` does not have it
  until the person allows it in the settings of the phone.
  [Android 14 changes](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms)
- `USE_EXACT_ALARM` is there from the start, on Android 13 and newer. Google Play
  allows it only for apps whose main purpose needs it, and names alarm and timer
  apps, and calendars that remind of events. It has to be **declared in the Play
  Console**, and Google decides.
  [Policy](https://support.google.com/googleplay/android-developer/answer/16558241),
  [declaration](https://support.google.com/googleplay/android-developer/answer/9888170)

**What we did.** `plugins/withExactAlarms.js` asks for `USE_EXACT_ALARM`, and for
the older permission only on Android 12. The timer uses the kind of alarm that
alarm clocks use, which saving the battery never delays. The reminders of the
calendar become exact with it as well.

**If Google says no:** take the plugin out. Everything still works, only the
signals are late again when the phone sleeps.

Nothing has to be done for iOS, where planned notifications are on time.
