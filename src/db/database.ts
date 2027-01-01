import { SEED_EVENTS, SEED_STAGES, SEED_VEHICLES } from '../data/seed-data';
import type { ExportPayload, RunEvent, Stage, Vehicle } from '../types/models';

const DB_NAME = 'hill-climb-scores-db';
const DB_VERSION = 1;

const STORES = {
  VEHICLES: 'vehicles',
  STAGES: 'stages',
  EVENTS: 'events',
  META: 'meta',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORES.VEHICLES)) {
        const vehicleStore = db.createObjectStore(STORES.VEHICLES, { keyPath: 'id' });
        vehicleStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.STAGES)) {
        const stageStore = db.createObjectStore(STORES.STAGES, { keyPath: 'id' });
        stageStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.EVENTS)) {
        const eventStore = db.createObjectStore(STORES.EVENTS, { keyPath: 'id' });
        eventStore.createIndex('vehicleId', 'vehicleId', { unique: false });
        eventStore.createIndex('stageId', 'stageId', { unique: false });
        eventStore.createIndex('timestamp', 'timestamp', { unique: false });
        eventStore.createIndex('vehicle_stage', ['vehicleId', 'stageId'], { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.META)) {
        db.createObjectStore(STORES.META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });

  return dbPromise;
}

function txPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function completeTx(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export async function initializeDatabase(): Promise<{
  vehicles: Vehicle[];
  stages: Stage[];
  events: RunEvent[];
}> {
  const db = await openDatabase();
  const metaTx = db.transaction(STORES.META, 'readonly');
  const seeded = await txPromise(metaTx.objectStore(STORES.META).get('seeded'));

  if (!seeded) {
    const seedTx = db.transaction(
      [STORES.VEHICLES, STORES.STAGES, STORES.EVENTS, STORES.META],
      'readwrite',
    );
    const vStore = seedTx.objectStore(STORES.VEHICLES);
    const sStore = seedTx.objectStore(STORES.STAGES);
    const eStore = seedTx.objectStore(STORES.EVENTS);
    const mStore = seedTx.objectStore(STORES.META);

    for (const v of SEED_VEHICLES) vStore.put(v);
    for (const s of SEED_STAGES) sStore.put(s);
    for (const e of SEED_EVENTS) eStore.put(e);
    mStore.put({ key: 'seeded', value: true, at: new Date().toISOString() });

    await completeTx(seedTx);
  }

  return loadAllData();
}

export async function loadAllData(): Promise<{
  vehicles: Vehicle[];
  stages: Stage[];
  events: RunEvent[];
}> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.VEHICLES, STORES.STAGES, STORES.EVENTS], 'readonly');

  const [vehicles, stages, events] = await Promise.all([
    txPromise<Vehicle[]>(tx.objectStore(STORES.VEHICLES).getAll()),
    txPromise<Stage[]>(tx.objectStore(STORES.STAGES).getAll()),
    txPromise<RunEvent[]>(tx.objectStore(STORES.EVENTS).getAll()),
  ]);

  vehicles.sort((a, b) => a.name.localeCompare(b.name));
  stages.sort((a, b) => a.name.localeCompare(b.name));
  events.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return { vehicles, stages, events };
}

export async function saveVehicle(vehicle: Vehicle): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.VEHICLES, 'readwrite');
  tx.objectStore(STORES.VEHICLES).put(vehicle);
  await completeTx(tx);
}

export async function deleteVehicle(vehicleId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.VEHICLES, STORES.EVENTS], 'readwrite');
  tx.objectStore(STORES.VEHICLES).delete(vehicleId);
  const eventStore = tx.objectStore(STORES.EVENTS);
  const matchingEvents = await txPromise<RunEvent[]>(
    eventStore.index('vehicleId').getAll(vehicleId),
  );
  for (const evt of matchingEvents) {
    eventStore.delete(evt.id);
  }
  await completeTx(tx);
}

export async function saveStage(stage: Stage): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.STAGES, 'readwrite');
  tx.objectStore(STORES.STAGES).put(stage);
  await completeTx(tx);
}

export async function deleteStage(stageId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.STAGES, STORES.EVENTS], 'readwrite');
  tx.objectStore(STORES.STAGES).delete(stageId);
  const eventStore = tx.objectStore(STORES.EVENTS);
  const matchingEvents = await txPromise<RunEvent[]>(
    eventStore.index('stageId').getAll(stageId),
  );
  for (const evt of matchingEvents) {
    eventStore.delete(evt.id);
  }
  await completeTx(tx);
}

export async function saveEvent(event: RunEvent): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.EVENTS, 'readwrite');
  tx.objectStore(STORES.EVENTS).put(event);
  await completeTx(tx);
}

export async function deleteEvent(eventId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.EVENTS, 'readwrite');
  tx.objectStore(STORES.EVENTS).delete(eventId);
  await completeTx(tx);
}

export async function clearAllEvents(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.EVENTS, 'readwrite');
  tx.objectStore(STORES.EVENTS).clear();
  await completeTx(tx);
}

export async function resetToSampleData(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.VEHICLES, STORES.STAGES, STORES.EVENTS, STORES.META], 'readwrite');
  tx.objectStore(STORES.VEHICLES).clear();
  tx.objectStore(STORES.STAGES).clear();
  tx.objectStore(STORES.EVENTS).clear();

  for (const v of SEED_VEHICLES) tx.objectStore(STORES.VEHICLES).put(v);
  for (const s of SEED_STAGES) tx.objectStore(STORES.STAGES).put(s);
  for (const e of SEED_EVENTS) tx.objectStore(STORES.EVENTS).put(e);
  tx.objectStore(STORES.META).put({ key: 'seeded', value: true, at: new Date().toISOString() });

  await completeTx(tx);
}

export async function exportAllData(): Promise<ExportPayload> {
  const { vehicles, stages, events } = await loadAllData();
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    vehicles,
    stages,
    events,
  };
}

export async function importAllData(payload: ExportPayload): Promise<void> {
  if (
    !payload ||
    !Array.isArray(payload.vehicles) ||
    !Array.isArray(payload.stages) ||
    !Array.isArray(payload.events)
  ) {
    throw new Error('Invalid backup file format.');
  }

  const db = await openDatabase();
  const tx = db.transaction([STORES.VEHICLES, STORES.STAGES, STORES.EVENTS, STORES.META], 'readwrite');
  tx.objectStore(STORES.VEHICLES).clear();
  tx.objectStore(STORES.STAGES).clear();
  tx.objectStore(STORES.EVENTS).clear();

  for (const v of payload.vehicles) {
    if (v && typeof v.id === 'string' && typeof v.name === 'string') {
      tx.objectStore(STORES.VEHICLES).put({
        id: v.id,
        name: v.name,
        purchasedAt: v.purchasedAt ?? null,
        fullyUpgradedAt: v.fullyUpgradedAt ?? null,
      });
    }
  }
  for (const s of payload.stages) {
    if (s && typeof s.id === 'string' && typeof s.name === 'string') {
      tx.objectStore(STORES.STAGES).put({
        id: s.id,
        name: s.name,
        purchasedAt: s.purchasedAt ?? null,
      });
    }
  }
  for (const e of payload.events) {
    if (e && typeof e.id === 'string' && typeof e.vehicleId === 'string' && typeof e.stageId === 'string') {
      tx.objectStore(STORES.EVENTS).put({
        id: e.id,
        timestamp: e.timestamp || new Date().toISOString(),
        stageId: e.stageId,
        vehicleId: e.vehicleId,
        distance: Number(e.distance) || 0,
        failureReason: e.failureReason ?? 'Driver down',
        driverError: Boolean(e.driverError),
        improvementLikelihood: Math.max(0, Math.min(5, Number(e.improvementLikelihood ?? 3))) as RunEvent['improvementLikelihood'],
        coinsCollected: e.coinsCollected ?? null,
        diamondsCollected: e.diamondsCollected ?? null,
        fuelCollected: e.fuelCollected ?? null,
        backFlips: e.backFlips ?? null,
        frontFlips: e.frontFlips ?? null,
      });
    }
  }

  tx.objectStore(STORES.META).put({ key: 'seeded', value: true, at: new Date().toISOString() });
  await completeTx(tx);
}

export function slugifyId(name: string, existingIds: Set<string>): string {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item';

  if (!existingIds.has(base)) return base;
  let counter = 2;
  while (existingIds.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

export function createEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
