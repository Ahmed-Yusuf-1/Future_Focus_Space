# Does our Active Recall actually work?

Researched 2026-12-22. Short answer: the technique is one of the best supported
in learning science, but our version leaves out the parts that make it work.
Today it is closer to "read a summary, then take a test you never see the
answers to".

## What the evidence says

| Finding | Source | What it means for us |
| --- | --- | --- |
| Testing yourself beats rereading | [Practice testing review](https://journals.sagepub.com/doi/full/10.1177/09637214221100484) | Keep the quiz at the centre, not the summary |
| Short answers can beat multiple choice as a first test | [Smith and Karpicke, 2014](https://learninglab.psych.purdue.edu/downloads/2014/2014_Smith_Karpicke_Memory.pdf) | Keep open questions |
| Seeing the right answer afterwards matters | [STEM practice testing study, 2024](https://link.springer.com/article/10.1186/s40594-024-00468-5) | Show the answer after every question |
| Getting an item right once in each of three spaced sessions beat three times in one session: 68% against 26% a week later | Rawson et al. 2018, discussed in [this review](https://link.springer.com/article/10.1007/s10648-023-09809-2) | Bring missed questions back on later days |

## What our version does

1. Shows an AI summary, then quizzes on it straight away. That mostly tests
   what was read a minute ago.
2. Asks at least ten questions in a row with no answer or feedback in between.
3. Grades one spoken recording for the whole set. Without microphone
   permission the last step cannot be completed.
4. Ends with a score and a list of weak areas, and nothing comes back later.
5. If grading fails, the answers are effectively lost.

## Proposed flow

One question at a time, each a small complete loop:

1. **Try first.** Pick a topic or paste your own notes. Questions come before
   any summary. Not knowing yet is fine and the screen says so.
2. **Answer.** Type or speak, per question. "I don't know" is a real button.
3. **How sure are you?** One tap. A confident wrong answer gets the clearest
   correction.
4. **See the answer immediately.** The key points you had, the ones you missed,
   and a short explanation. You can overrule the grade.
5. **Try the missed ones again** before the session ends.
6. **Keep them.** Missed questions become flashcards in Spaced Repetition, due
   tomorrow, then on the normal schedule.

The summary stays, but as something to open after trying.

## Rules for building it

- Five questions by default, not ten. A finished short session is worth more
  than an abandoned long one.
- The server owns the prompts and returns a fixed, validated shape. A bad reply
  asks to retry; it never shows broken text.
- Every answer is saved as it is given, so a closed app or lost connection
  costs nothing.
- Typing always works, so the microphone is optional.
- When notes are pasted, questions come only from those notes, which limits
  invented facts. Otherwise the screen says AI can be wrong, and any question
  can be reported or skipped.
- Works in any language and script.

## How we will know it helps

Record, on the device: the share of missed questions answered correctly when
they return after one day and after seven, and how many sessions are finished.
If the seven-day number does not rise above the first-try number, the design is
not doing its job and changes again.

This comes after Spaced Repetition in the plan, because missed questions need a
safe deck to land in.

## What we built in Target 7 (2026-12-28), and where it differs

- **People compare for themselves.** The server writes the right answer and its
  one to four key points together with each question. After answering, people
  tick what they had. That is there at once, works without a connection and costs
  no AI call for each answer. In experiments with definitions, comparing with
  such points made people less overconfident
  ([Dunlosky and others, 2011](https://www.bohrium.com/paper-details/improving-college-students-evaluation-of-text-learning-using-idea-unit-standards/811757475983261697-5727)).
  For examples that people made up themselves it did not help
  ([Froese and Roelle, 2022](https://link.springer.com/10.1007/s11409-022-09293-z)).
  Read from summaries, not in full.
- **No question about how sure they are.** One more tap for each question, for a
  small effect. Can be added later.
- **The spoken explanation stays**, as something to do afterwards. The AI grades
  only that.
- **Not measured yet:** whether missed questions are known when they come back.
  The numbers are in the flashcards (`reps`, `lapses`), but nothing shows them.
