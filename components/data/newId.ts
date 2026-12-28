/** Begins with the time, so that ids sort in the order they were made. */
export const newId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
