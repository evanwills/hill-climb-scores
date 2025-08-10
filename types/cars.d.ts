import { ID, ISO8601, Name } from "./data";

export interface SimpleVehicle {
  id: ID;
  name: Name;
  owned: boolean;
}
export interface Vehicle extends SimpleVehicle {
  id: ID;
  name: Name;
  owned: boolean;
  fullyUpgraded: boolean;
  price: number;
  fullUpgradeCost: number;
  image: string;
  ownedFrom: ISO8601|null,
  upgradedFrom: ISO8601|null,
};
export interface NewVehicle {
  name: Name;
  price: number;
  fullUpgradeCost: number;
};

export type Stats = {
  id: ID;
  name: Name;
  distance: number,
  coins: number,
  gems: number,
  flips: number,
  backFlips: number,
};

export type CarStats = {
  id: ID;
  name: Name;
  stages: Stats[],
};

export type Stage = {
  id: ID;
  name: Name;
  owned: boolean;
  price: number;
  ownedFrom: ISO8601|null,
  image: string;
};

export type NewStage = {
  name: Name;
  price: number;
};

export type StageStats = {
  id: ID;
  name: Name;
  cars: Stats[],
};

export interface NewRunData {
  vehicleID: ID,
  stageID: ID,
  dateTime: ISO8601,
  distance: number,
  coins: number,
  gems: number,
  flips: number,
  backFlips: number,
}

export interface RunData extends newRunData {
  id: ID,
  vehicleID: ID,
  stageID: ID,
  dateTime: ISO8601,
  distance: number,
  coins: number,
  gems: number,
  flips: number,
  backFlips: number,
};
