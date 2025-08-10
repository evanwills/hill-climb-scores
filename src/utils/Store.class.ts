import { nanoid } from 'nanoid';
import type { NewRunData, SimpleVehicle } from '../../types/cars.d.ts';
import stages from '../data/stages.json';
import vehicles from '../data/vehicles.json';
import { fullStage, fullVehicle, populateStore } from './store.utils.ts';

let store : HCstore|null = null;

class HCstore {
  _db: IDBDatabase|null = null;
  _noDbMsg = 'Database not initialized';

  constructor() {
    this._db = null;
    let setStages : boolean = true;
    let setVehicles : boolean = true;

    const request = window.indexedDB.open('HillClimbRacingDB', 1);

    request.onupgradeneeded = (event) => {
      this._db = (event.target as IDBOpenDBRequest).result;

      if (!this._db.objectStoreNames.contains('vehicles')) {
        this._db.createObjectStore('vehicles', { keyPath: 'id' });
        setVehicles = false;
      }

      if (!this._db.objectStoreNames.contains('stages')) {
        this._db.createObjectStore('stages', { keyPath: 'id' });
        setStages = false;
      }

      if (!this._db.objectStoreNames.contains('runData')) {
        this._db.createObjectStore('runData', { keyPath: 'id' });
      }
    };

    request.onsuccess = (event) => {
      this._db = (event.target as IDBOpenDBRequest).result;

      if (setVehicles === false) {
        populateStore(vehicles.map(fullVehicle), 'vehciles', this._db);
      }

      if (setStages === false) {
        populateStore(stages.map(fullStage), 'stages', this._db);
      }
      console.log('Database initialized successfully');
    };

    request.onerror = (event) => {
      console.error('Database error:', (event.target as IDBOpenDBRequest).error);
    };
  }

  getCarsList(owned : boolean|null) : Promise<SimpleVehicle[]> {
    return new Promise((resolve, reject) => {
      if (this._db === null) {
        reject(new Error(this._noDbMsg));
        return;
      }

      const transaction = this._db.transaction('cars', 'readonly');
      const store = transaction.objectStore('cars');
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  getStagesList() : Promise<string[]> {
    return new Promise((resolve, reject) => {
      if (this._db === null) {
        reject(new Error(this._noDbMsg));
        return;
      }

      const transaction = this._db.transaction('stages', 'readonly');
      const store = transaction.objectStore('stages');
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  getStageMaxDistance(stageId: string) : Promise<number> {
    return new Promise((resolve, reject) => {
      if (this._db === null) {
        reject(new Error(this._noDbMsg));
        return;
      }
    })
  }

  saveRun({
    vehicleID,
    stageID,
    distance,
    coins,
    gems,
    flips,
    backFlips,
  } : NewRunData) : Promise<void> {
    return new Promise((resolve, reject) => {
      if (this._db === null) {
        reject(new Error(this._noDbMsg));
        return;
      }

      const transaction = this._db.transaction('carStageDistance', 'readwrite');
      const store = transaction.objectStore('carStageDistance');
      const request = store.put({
        id: nanoid(),
        vehicleID,
        stageID,
        distance,
        coins,
        gems,
        flips,
        backFlips,
       });

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  }
}

/**
 * Singleton class to manage the store.
 */
export default () : HCstore => {
  if (store === null) {
    store = new HCstore();
  }

  return store;
};
