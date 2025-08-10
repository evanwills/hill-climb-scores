import { nanoid } from "nanoid";
import type { Vehicle, Stage, NewVehicle, NewStage } from "../../types/cars";

export const populateStore = (data: Vehicle[]|Stage[], storeName: string, db: IDBDatabase) => {
  const transaction = db.transaction(storeName, 'readwrite');
  const store = transaction.objectStore(storeName);

  for (const item of data) {
    store.put(item);
  }

  transaction.oncomplete = () => {
    console.log(`${storeName} populated successfully`);
  };

  transaction.onerror = (event) => {
    console.error(`Error populating ${storeName}:`, (event.target as IDBRequest).error);
  };
};

export const fullVehicle = (vehicle: NewVehicle): Vehicle => {
  return {
    id: nanoid(),
    name: vehicle.name,
    owned: false,
    fullyUpgraded: false,
    price: vehicle.price,
    fullUpgradeCost: vehicle.fullUpgradeCost,
    image: '',
    ownedFrom: null,
    upgradedFrom: null,
  };
};

export const fullStage = (stage: NewStage): Stage => {
  return {
    id: nanoid(),
    name: stage.name,
    owned: false,
    price: stage.price,
    ownedFrom: null,
    image: '',
  };
};
