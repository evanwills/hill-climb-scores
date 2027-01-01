export type FailureReason =
  | 'Driver down'
  | 'Out of fuel'
  | 'Both driver down and out of fuel';

export const FAILURE_REASONS: readonly FailureReason[] = [
  'Driver down',
  'Out of fuel',
  'Both driver down and out of fuel',
] as const;

export type ImprovementLikelihood = 0 | 1 | 2 | 3 | 4 | 5;

export const LIKELIHOOD_VALUES: readonly ImprovementLikelihood[] = [
  0, 1, 2, 3, 4, 5,
] as const;

export interface Vehicle {
  id: string;
  name: string;
  purchasedAt: string | null;
  fullyUpgradedAt: string | null;
}

export interface Stage {
  id: string;
  name: string;
  purchasedAt: string | null;
}

export interface RunEvent {
  id: string;
  timestamp: string;
  stageId: string;
  vehicleId: string;
  distance: number;
  failureReason: FailureReason;
  driverError: boolean;
  improvementLikelihood: ImprovementLikelihood;
  coinsCollected: number | null;
  diamondsCollected: number | null;
  fuelCollected: number | null;
  backFlips: number | null;
  frontFlips: number | null;
}

export interface SummaryStats {
  totalDistance: number;
  maxLongestDistance: number | null;
  minLongestDistance: number | null;
  avgLongestDistance: number | null;
  runCount: number;
  comboCount: number;
}

export interface ComboRow {
  vehicleId: string;
  vehicleName: string;
  stageId: string;
  stageName: string;
  longestDistance: number | null;
  improvementLikelihood: ImprovementLikelihood | null;
  runCount: number;
  latestTimestamp: string | null;
  bestRunFailureReason: FailureReason | null;
  bestRunDriverError: boolean;
  upgradedAfterLastRun: boolean;
}

export interface ImprovementTarget extends ComboRow {
  priorityScore: number;
  stageAvgDistance: number | null;
  stageMaxDistance: number | null;
  gapToStageMax: number | null;
  reasons: string[];
}

export interface GlobalStats {
  totalDistance: number;
  totalRecordDistance: number;
  totalRuns: number;
  combosAttempted: number;
  totalPossibleCombos: number;
  overallLongestRun: {
    distance: number;
    vehicleId: string;
    vehicleName: string;
    stageId: string;
    stageName: string;
    timestamp: string;
  } | null;
  avgPersonalBest: number | null;
  vehiclesOwned: number;
  vehiclesFullyUpgraded: number;
  totalVehicles: number;
  stagesOwned: number;
  totalStages: number;
  failureBreakdown: Record<FailureReason, number>;
  driverErrorCount: number;
  totalCoins: number;
  totalDiamonds: number;
  totalFuel: number;
  totalBackFlips: number;
  totalFrontFlips: number;
  highOpportunityCount: number;
}

export interface ExportPayload {
  schemaVersion: 1;
  exportedAt: string;
  vehicles: Vehicle[];
  stages: Stage[];
  events: RunEvent[];
}

export type AppRoute =
  | { view: 'overview' }
  | { view: 'vehicles' }
  | { view: 'vehicle-detail'; id: string }
  | { view: 'stages' }
  | { view: 'stage-detail'; id: string }
  | { view: 'targets' }
  | { view: 'runs' };
