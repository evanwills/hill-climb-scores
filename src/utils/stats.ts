import type {
  ComboRow,
  FailureReason,
  GlobalStats,
  ImprovementLikelihood,
  ImprovementTarget,
  RunEvent,
  Stage,
  SummaryStats,
  Vehicle,
} from '../types/models';

interface ComboAggregate {
  longestDistance: number;
  latestTimestamp: string;
  latestLikelihood: ImprovementLikelihood;
  bestRunDriverError: boolean;
  bestRunFailureReason: FailureReason;
  runCount: number;
}

function buildComboMap(events: RunEvent[]): Map<string, ComboAggregate> {
  const map = new Map<string, ComboAggregate>();

  for (const evt of events) {
    const key = `${evt.vehicleId}::${evt.stageId}`;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        longestDistance: evt.distance,
        latestTimestamp: evt.timestamp,
        latestLikelihood: evt.improvementLikelihood,
        bestRunDriverError: evt.driverError,
        bestRunFailureReason: evt.failureReason,
        runCount: 1,
      });
    } else {
      existing.runCount += 1;
      if (evt.distance > existing.longestDistance) {
        existing.longestDistance = evt.distance;
        existing.bestRunDriverError = evt.driverError;
        existing.bestRunFailureReason = evt.failureReason;
      }
      if (evt.timestamp >= existing.latestTimestamp) {
        existing.latestTimestamp = evt.timestamp;
        existing.latestLikelihood = evt.improvementLikelihood;
      }
    }
  }

  return map;
}

export function computeVehicleStats(vehicleId: string, events: RunEvent[]): SummaryStats {
  const vEvents = events.filter((e) => e.vehicleId === vehicleId);
  if (vEvents.length === 0) {
    return {
      totalDistance: 0,
      maxLongestDistance: null,
      minLongestDistance: null,
      avgLongestDistance: null,
      runCount: 0,
      comboCount: 0,
    };
  }

  let totalDistance = 0;
  const bestByStage = new Map<string, number>();

  for (const evt of vEvents) {
    totalDistance += evt.distance;
    const prev = bestByStage.get(evt.stageId);
    if (prev === undefined || evt.distance > prev) {
      bestByStage.set(evt.stageId, evt.distance);
    }
  }

  const longestValues = Array.from(bestByStage.values());
  const sumLongest = longestValues.reduce((acc, v) => acc + v, 0);

  return {
    totalDistance,
    maxLongestDistance: Math.max(...longestValues),
    minLongestDistance: Math.min(...longestValues),
    avgLongestDistance: Math.round(sumLongest / longestValues.length),
    runCount: vEvents.length,
    comboCount: longestValues.length,
  };
}

export function computeStageStats(stageId: string, events: RunEvent[]): SummaryStats {
  const sEvents = events.filter((e) => e.stageId === stageId);
  if (sEvents.length === 0) {
    return {
      totalDistance: 0,
      maxLongestDistance: null,
      minLongestDistance: null,
      avgLongestDistance: null,
      runCount: 0,
      comboCount: 0,
    };
  }

  let totalDistance = 0;
  const bestByVehicle = new Map<string, number>();

  for (const evt of sEvents) {
    totalDistance += evt.distance;
    const prev = bestByVehicle.get(evt.vehicleId);
    if (prev === undefined || evt.distance > prev) {
      bestByVehicle.set(evt.vehicleId, evt.distance);
    }
  }

  const longestValues = Array.from(bestByVehicle.values());
  const sumLongest = longestValues.reduce((acc, v) => acc + v, 0);

  return {
    totalDistance,
    maxLongestDistance: Math.max(...longestValues),
    minLongestDistance: Math.min(...longestValues),
    avgLongestDistance: Math.round(sumLongest / longestValues.length),
    runCount: sEvents.length,
    comboCount: longestValues.length,
  };
}

export function computeVehicleStageRows(
  vehicle: Vehicle,
  stages: Stage[],
  events: RunEvent[],
): ComboRow[] {
  const comboMap = buildComboMap(events.filter((e) => e.vehicleId === vehicle.id));

  return stages.map((stage) => {
    const agg = comboMap.get(`${vehicle.id}::${stage.id}`);
    const upgradedAfterLastRun = Boolean(
      vehicle.fullyUpgradedAt &&
        agg &&
        vehicle.fullyUpgradedAt > agg.latestTimestamp,
    );

    return {
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      stageId: stage.id,
      stageName: stage.name,
      longestDistance: agg ? agg.longestDistance : null,
      improvementLikelihood: agg ? agg.latestLikelihood : null,
      runCount: agg ? agg.runCount : 0,
      latestTimestamp: agg ? agg.latestTimestamp : null,
      bestRunFailureReason: agg ? agg.bestRunFailureReason : null,
      bestRunDriverError: agg ? agg.bestRunDriverError : false,
      upgradedAfterLastRun,
    };
  });
}

export function computeStageVehicleRows(
  stage: Stage,
  vehicles: Vehicle[],
  events: RunEvent[],
): ComboRow[] {
  const comboMap = buildComboMap(events.filter((e) => e.stageId === stage.id));

  return vehicles.map((vehicle) => {
    const agg = comboMap.get(`${vehicle.id}::${stage.id}`);
    const upgradedAfterLastRun = Boolean(
      vehicle.fullyUpgradedAt &&
        agg &&
        vehicle.fullyUpgradedAt > agg.latestTimestamp,
    );

    return {
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      stageId: stage.id,
      stageName: stage.name,
      longestDistance: agg ? agg.longestDistance : null,
      improvementLikelihood: agg ? agg.latestLikelihood : null,
      runCount: agg ? agg.runCount : 0,
      latestTimestamp: agg ? agg.latestTimestamp : null,
      bestRunFailureReason: agg ? agg.bestRunFailureReason : null,
      bestRunDriverError: agg ? agg.bestRunDriverError : false,
      upgradedAfterLastRun,
    };
  });
}

export function computeGlobalStats(
  vehicles: Vehicle[],
  stages: Stage[],
  events: RunEvent[],
): GlobalStats {
  const vehicleNames = new Map(vehicles.map((v) => [v.id, v.name]));
  const stageNames = new Map(stages.map((s) => [s.id, s.name]));
  const comboMap = buildComboMap(events);

  let totalDistance = 0;
  let totalCoins = 0;
  let totalDiamonds = 0;
  let totalFuel = 0;
  let totalBackFlips = 0;
  let totalFrontFlips = 0;
  let driverErrorCount = 0;

  const failureBreakdown: Record<FailureReason, number> = {
    'Driver down': 0,
    'Out of fuel': 0,
    'Both driver down and out of fuel': 0,
  };

  let overallLongestRun: GlobalStats['overallLongestRun'] = null;

  for (const evt of events) {
    totalDistance += evt.distance;
    totalCoins += evt.coinsCollected ?? 0;
    totalDiamonds += evt.diamondsCollected ?? 0;
    totalFuel += evt.fuelCollected ?? 0;
    totalBackFlips += evt.backFlips ?? 0;
    totalFrontFlips += evt.frontFlips ?? 0;
    if (evt.driverError) driverErrorCount += 1;
    failureBreakdown[evt.failureReason] = (failureBreakdown[evt.failureReason] ?? 0) + 1;

    if (!overallLongestRun || evt.distance > overallLongestRun.distance) {
      overallLongestRun = {
        distance: evt.distance,
        vehicleId: evt.vehicleId,
        vehicleName: vehicleNames.get(evt.vehicleId) ?? evt.vehicleId,
        stageId: evt.stageId,
        stageName: stageNames.get(evt.stageId) ?? evt.stageId,
        timestamp: evt.timestamp,
      };
    }
  }

  let totalRecordDistance = 0;
  let highOpportunityCount = 0;
  for (const agg of comboMap.values()) {
    totalRecordDistance += agg.longestDistance;
    if (agg.latestLikelihood >= 4) {
      highOpportunityCount += 1;
    }
  }

  const combosAttempted = comboMap.size;

  return {
    totalDistance,
    totalRecordDistance,
    totalRuns: events.length,
    combosAttempted,
    totalPossibleCombos: vehicles.length * stages.length,
    overallLongestRun,
    avgPersonalBest: combosAttempted > 0 ? Math.round(totalRecordDistance / combosAttempted) : null,
    vehiclesOwned: vehicles.filter((v) => v.purchasedAt !== null).length,
    vehiclesFullyUpgraded: vehicles.filter((v) => v.fullyUpgradedAt !== null).length,
    totalVehicles: vehicles.length,
    stagesOwned: stages.filter((s) => s.purchasedAt !== null).length,
    totalStages: stages.length,
    failureBreakdown,
    driverErrorCount,
    totalCoins,
    totalDiamonds,
    totalFuel,
    totalBackFlips,
    totalFrontFlips,
    highOpportunityCount,
  };
}

export function computeImprovementTargets(
  vehicles: Vehicle[],
  stages: Stage[],
  events: RunEvent[],
): ImprovementTarget[] {
  const comboMap = buildComboMap(events);
  const stageStatsMap = new Map<string, SummaryStats>();
  for (const stage of stages) {
    stageStatsMap.set(stage.id, computeStageStats(stage.id, events));
  }

  const targets: ImprovementTarget[] = [];

  for (const vehicle of vehicles) {
    for (const stage of stages) {
      const agg = comboMap.get(`${vehicle.id}::${stage.id}`);
      if (!agg) continue;

      const stageStats = stageStatsMap.get(stage.id);
      const stageAvg = stageStats?.avgLongestDistance ?? null;
      const stageMax = stageStats?.maxLongestDistance ?? null;
      const gapToStageMax = stageMax !== null ? Math.max(0, stageMax - agg.longestDistance) : null;

      const upgradedAfterLastRun = Boolean(
        vehicle.fullyUpgradedAt && vehicle.fullyUpgradedAt > agg.latestTimestamp,
      );

      // Compute transparent priority score (0-100) to bubble best improvement opportunities to the top
      let score = agg.latestLikelihood * 14; // 0..70 based on explicit likelihood (0..5)
      const reasons: string[] = [];

      if (agg.latestLikelihood >= 4) {
        reasons.push(
          agg.latestLikelihood === 5
            ? 'Rated 5/5 (Definitely improvable)'
            : 'Rated 4/5 (Likely improvable)',
        );
      }

      if (agg.bestRunDriverError) {
        score += 12;
        reasons.push('Best run ended in driver error');
      }

      if (upgradedAfterLastRun) {
        score += 14;
        reasons.push('Vehicle fully upgraded since last run');
      }

      if (stageAvg !== null && agg.longestDistance < stageAvg) {
        const deficitRatio = (stageAvg - agg.longestDistance) / Math.max(1, stageAvg);
        score += Math.round(Math.min(12, deficitRatio * 18));
        reasons.push('Below stage average distance');
      }

      if (agg.bestRunFailureReason === 'Driver down') {
        score += 4;
      }

      if (reasons.length === 0) {
        reasons.push('Recorded baseline');
      }

      targets.push({
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        stageId: stage.id,
        stageName: stage.name,
        longestDistance: agg.longestDistance,
        improvementLikelihood: agg.latestLikelihood,
        runCount: agg.runCount,
        latestTimestamp: agg.latestTimestamp,
        bestRunFailureReason: agg.bestRunFailureReason,
        bestRunDriverError: agg.bestRunDriverError,
        upgradedAfterLastRun,
        priorityScore: Math.min(100, score),
        stageAvgDistance: stageAvg,
        stageMaxDistance: stageMax,
        gapToStageMax,
        reasons,
      });
    }
  }

  targets.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    if ((b.improvementLikelihood ?? -1) !== (a.improvementLikelihood ?? -1)) {
      return (b.improvementLikelihood ?? -1) - (a.improvementLikelihood ?? -1);
    }
    return (a.longestDistance ?? 0) - (b.longestDistance ?? 0);
  });

  return targets;
}

export function computeUnattemptedOwnedCombos(
  vehicles: Vehicle[],
  stages: Stage[],
  events: RunEvent[],
): Array<{ vehicle: Vehicle; stage: Stage }> {
  const attempted = new Set(events.map((e) => `${e.vehicleId}::${e.stageId}`));
  const ownedVehicles = vehicles.filter((v) => v.purchasedAt !== null);
  const ownedStages = stages.filter((s) => s.purchasedAt !== null);
  const result: Array<{ vehicle: Vehicle; stage: Stage }> = [];

  for (const vehicle of ownedVehicles) {
    for (const stage of ownedStages) {
      if (!attempted.has(`${vehicle.id}::${stage.id}`)) {
        result.push({ vehicle, stage });
      }
    }
  }

  return result;
}
