import React from 'react';

const subscribe = () => () => {};

// The server snapshot also runs during hydration; subsequent renders use the client.
export function useClientOnlyValue<S, C>(server: S, client: C): S | C {
  return React.useSyncExternalStore<S | C>(subscribe, () => client, () => server);
}
