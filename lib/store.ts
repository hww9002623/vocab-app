// Shim: real implementation lives in `./store`. The composition
// hook is `useLexicon`, and `freshState` is re-exported from the
// new home in `./srs/freshState`. All existing `import` lines in
// the 8 page files keep working unchanged.
export * from "./store/index";
