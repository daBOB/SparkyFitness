/** The part of a query that tells "nothing recorded" from "not loaded". */
export interface LoadableQuery {
  data: unknown;
  isError: boolean;
  isPaused: boolean;
  refetch: () => unknown;
}

/** Failed or offline, with nothing loaded earlier to show instead. */
export const isUnknown = (query: LoadableQuery) =>
  query.data === undefined && (query.isError || query.isPaused);
