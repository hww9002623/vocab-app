// Shared localforage instance for all repos. Kept in its own file so that
// circular imports between repos and the index barrel are impossible.

import localforage from "localforage";

localforage.config({
  name: "lexicon",
  storeName: "lexicon_kv",
  description: "A quiet study of English words.",
});

export { localforage };
