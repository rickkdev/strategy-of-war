// Structured cloning preserves shared country references, neighboring Maps and capture Sets.
let database, opening;
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("strategy-of-war", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("campaign");
    request.onerror = () => {
      opening = null;
      reject(request.error);
    };
    request.onsuccess = () => {
      database = request.result;
      database.onversionchange = database.onclose = () => {
        database.close();
        database = opening = null;
      };
      resolve(database);
    };
  });
}
async function campaignSlot(mode, operation) {
  // After the title read, pagehide can enqueue a write before yielding.
  const db = database ?? (await (opening ??= openDatabase()));
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("campaign", mode);
    const result = operation(transaction.objectStore("campaign"));
    transaction.oncomplete = () => resolve(result.result);
    transaction.onabort = () => reject(transaction.error);
    if (mode === "readwrite") transaction.commit?.();
  });
}
export async function readCampaign(slot = "current") {
  const save = await campaignSlot("readonly", (store) => store.get(slot));
  if (
    save &&
    (save.version !== 1 ||
      (save.game?.ends !== null && save.game?.ends !== true) ||
      !save.game.lands?.length ||
      !save.game.factions?.[1])
  )
    throw Error("Incompatible campaign");
  return save;
}
export function writeCampaign(snapshot, slot = "current") {
  return campaignSlot("readwrite", (store) =>
    snapshot
      ? store.put({ version: 1, ...snapshot }, slot)
      : store.delete(slot),
  );
}
