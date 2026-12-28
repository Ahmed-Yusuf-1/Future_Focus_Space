# Flashcards that come back at the right time

Read on 2026-12-28 for Target 6.

- **Rate after seeing the answer, with words that fit.** With FSRS, the known
  mistake is pressing "Hard" for a card that was forgotten: it then comes back
  far too late. Users of Anki discuss how to prevent it
  ([forum](https://forums.ankiweb.net/t/how-to-prevent-users-from-misusing-hard-ideas-are-welcome/49092?page=8)).
  Our button was called "Difficult", which invites the opposite mistake. It is
  called "Forgot" now.
- **Cards that are due again within minutes belong to the same sitting.** Anki
  shows them up to 20 minutes early when nothing else is left
  ([manual](https://docs.ankiweb.net/manual/deck-options)). We do the same.
- **People stop too early.** Dropping a card after one success made learning a
  little worse in the experiments of
  [Kornell and Bjork, 2008](https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/07/Kornell_Bjork_2008_Memory.pdf).
  So a new card has to be known twice before it leaves for days, and "Skip" only
  puts a card off until the end.

## Two mistakes in how we used the scheduler

- It moves dates a little, so that cards do not pile up, and rolls the dice from
  the exact millisecond. We asked once for the buttons and again when saving, so
  a button could say 9 days and the card came back after 8. Now both use the same
  result.
- It counts days in UTC. In America an evening and the next morning can be the
  same UTC day, so a card counted as reviewed twice on one day. It gets times now
  that are moved to the person's own day, which ends at four in the morning.

Cards that wait for days are due when the day begins, and not at the hour of the
last review. Otherwise somebody who studied in the evening finds nothing in the
morning.
