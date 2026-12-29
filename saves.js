// Structured cloning preserves shared country references, neighboring Maps and capture Sets.
function campaignSlot(mode, operation) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("strategy-of-war", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("campaign");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const transaction = db.transaction("campaign", mode);
        const result = operation(transaction.objectStore("campaign"));
        transaction.oncomplete = () => resolve(result.result);
        transaction.onabort = () => reject(transaction.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}
export async function readCampaign(slot = "current") {
  const save = await campaignSlot("readonly", (store) => store.get(slot));
  if (
    save &&
    (save.version !== 1 ||
      save.game?.ends !== null ||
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
