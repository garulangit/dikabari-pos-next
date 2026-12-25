type RecordData = {
  iv: Uint8Array<ArrayBuffer>;
  data: ArrayBuffer;
  revision: string;
  expires: number;
};
// One encrypted record per account/session/shift. Only the signed-in terminal
// receives the scope secret. No raw scope, product or payment data is stored.
export class DraftConflict extends Error {}

const utf8 = new TextEncoder();

export async function openDraftStore<T extends { pending?: unknown }>(
  scope: string,
) {
  if (!scope || !crypto.subtle)
    throw new Error("A secure checkout scope is required");
  const id = await crypto.subtle.digest(
    "SHA-256",
    utf8.encode("draft-id:" + scope),
  );
  const material = await crypto.subtle.digest(
    "SHA-256",
    utf8.encode("draft-key:" + scope),
  );
  const key = await crypto.subtle.importKey("raw", material, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("dikabari-pos", 1);
    request.onupgradeneeded = () => {
      request.result
        .createObjectStore("drafts")
        .createIndex("expires", "expires");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Database blocked"));
  });
  db.onversionchange = () => db.close();

  const row = await new Promise<RecordData | null>((resolve, reject) => {
    const tx = db.transaction("drafts", "readwrite");
    const store = tx.objectStore("drafts");
    const now = Date.now();
    const expired = store
      .index("expires")
      .openCursor(IDBKeyRange.upperBound(now));
    expired.onsuccess = () => {
      const cursor = expired.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };
    const record = store.get(id);
    tx.oncomplete = () =>
      resolve(record.result?.expires > now ? record.result : null);
    tx.onabort = () => reject(tx.error);
  });
  let revision = row?.revision ?? null;
  const saved: T | null =
    row &&
    JSON.parse(
      new TextDecoder().decode(
        await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: row.iv },
          key,
          row.data,
        ),
      ),
    );

  // Compare revisions inside one read/write transaction. Stale tabs must
  // neither replace a newer cart nor submit a second payment for it.
  function commit(record: RecordData) {
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction("drafts", "readwrite", {
        durability: "strict",
      });
      const store = tx.objectStore("drafts");
      const request = store.get(id);
      request.onsuccess = () => {
        if ((request.result?.revision ?? null) !== revision) {
          reject(new DraftConflict());
          tx.abort();
          return;
        }
        store.put(record, id);
      };
      tx.oncomplete = () => {
        revision = record.revision;
        resolve();
      };
      tx.onabort = () => reject(tx.error);
    });
  }

  let queue = Promise.resolve();
  return {
    saved,
    close: () => db.close(),
    write(state: T) {
      // Snapshot immediately, and serialize commits even if encryption
      // of a later snapshot would complete first. Fail closed on error.
      const bytes = utf8.encode(JSON.stringify(state));
      const expires = Date.now() + (state.pending ? 30 : 7) * 86400000;
      queue = queue.then(async () => {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const data = await crypto.subtle.encrypt(
          { name: "AES-GCM", iv },
          key,
          bytes,
        );
        return commit({ iv, data, expires, revision: crypto.randomUUID() });
      });
      return queue;
    },
  };
}
