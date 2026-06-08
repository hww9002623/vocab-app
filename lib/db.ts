// Shim: real implementation lives in `./storage`. The legacy `db`
// object and the new `storage` namespace are both re-exported from
// the barrel. See `lib/storage/index.ts` for the full surface.
export * from "./storage";
