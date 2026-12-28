import { change, read } from './database';

/** What someone has planned in the calendar. */
export type StudyEvent = {
  id: string;
  title: string;
  /** Such as "2026-12-28". */
  dateKey: string;
  /** Such as "14:30". */
  time: string;
  durationMinutes: number;
  technique: string;
  techniqueSummary: string | null;
  notes: string | null;
};

/** From this day on, in the order in which they happen. */
export const readEvents = (from: string) =>
  read((db) =>
    db.getAllAsync<StudyEvent>(
      `SELECT id, title, date_key AS dateKey, time,
         duration_minutes AS durationMinutes, technique,
         technique_summary AS techniqueSummary, notes
       FROM events WHERE date_key >= ? ORDER BY date_key, time, rowid`,
      from,
    ),
  );

export const addEvent = (event: StudyEvent) =>
  change((db) =>
    db.runAsync(
      `INSERT INTO events (id, title, date_key, time, duration_minutes,
         technique, technique_summary, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      event.id,
      event.title,
      event.dateKey,
      event.time,
      event.durationMinutes,
      event.technique,
      event.techniqueSummary,
      event.notes,
    ),
  );

export const deleteEvent = (id: string) =>
  change((db) => db.runAsync('DELETE FROM events WHERE id = ?', id));
