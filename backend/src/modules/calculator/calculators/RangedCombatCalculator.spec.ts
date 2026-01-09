import { describe, it, expect } from "vitest";
import { RangedCombatCalculator, getTwistedBowMultipliers } from "./RangedCombatCalculator";
import type { Monster } from "../../monsters/Monster";
import type { CalculateLoadoutInput } from "../dto/CalculateLoadoutInput";
import type { LoadoutRecommendation } from "../dto/CalculateLoadoutResult";
import type { EquipmentBonuses, SetMultipliers } from "./types";

describe("getTwistedBowMultipliers", () => {
  it("should return base multipliers for 0 magic", () => {
    const result = getTwistedBowMultipliers(0);
    expect(result.accuracy).toBeCloseTo(0.39, 2);
    expect(result.damage).toBeCloseTo(0.526, 2);
  });

  it("should return increased multipliers for magic level 100", () => {
    const result = getTwistedBowMultipliers(100);
    expect(result.accuracy).toBeCloseTo(0.93, 2);
    expect(result.damage).toBeCloseTo(1.306, 2);
  });

  it("should return max accuracy (140%) at magic 250", () => {
    const result = getTwistedBowMultipliers(250);
    expect(result.accuracy).toBe(1.4);
    expect(result.damage).toBeCloseTo(2.1385, 2);
  });

  it("should return higher damage with CoX cap at magic 350", () => {
    const result = getTwistedBowMultipliers(350, 350);
    expect(result.accuracy).toBe(1.4);
    expect(result.damage).toBeCloseTo(2.4685, 2);
  });

  it("should cap magic at 250 by default (outside CoX)", () => {
    const result = getTwistedBowMultipliers(350);
    const resultAtCap = getTwistedBowMultipliers(250);
    expect(result.accuracy).toEqual(resultAtCap.accuracy);
    expect(result.damage).toEqual(resultAtCap.damage);
  });

  it("should use magic level 180 for typical high-magic boss", () => {
    const result = getTwistedBowMultipliers(180);
    expect(result.accuracy).toBeCloseTo(1.2324, 2);
    expect(result.damage).toBeCloseTo(1.8004, 2);
  });
});

describe("RangedCombatCalculator", () => {
  const calculator = new RangedCombatCalculator();

  const defaultBonuses: EquipmentBonuses = {
    attack_stab: 0,
    attack_slash: 0,
    attack_crush: 0,
    attack_magic: 0,
    attack_ranged: 100,
    melee_strength: 0,
    ranged_strength: 50,
    magic_damage: 0,
    attack_speed: 5,
  };

  const defaultMultipliers: SetMultipliers = {
    accuracyMultiplier: 1,
    strengthMultiplier: 1,
    magicDamageMultiplier: 1,
  };

  const lowMagicMonster: Monster = {
    id: 1,
    name: "Low Magic Monster",
    combatLvl: 50,
    stats: {
      hitpoints: 100,
      attack: 50,
      strength: 50,
      defence: 50,
      magic: 1,
      magic_def: 0,
      ranged: 0,
      ranged_def: 0,
    },
  };

  const highMagicMonster: Monster = {
    id: 2,
    name: "High Magic Monster",
    combatLvl: 150,
    stats: {
      hitpoints: 200,
      attack: 100,
      strength: 100,
      defence: 100,
      magic: 250,
      magic_def: 0,
      ranged: 0,
      ranged_def: 0,
    },
  };

  const defaultInput: CalculateLoadoutInput = {
    combatStyle: "RANGED",
    stats: { attack: 99, strength: 99, ranged: 99, magic: 99, defence: 99, prayer: 99 },
    monsterId: 1,
    bank: [],
  };

  it("should apply Twisted Bow passive for high-magic monster", () => {
    const twistedBow: LoadoutRecommendation = {
      slot: "weapon",
      item: {
        id: 20997,
        name: "Twisted bow",
        slot: "weapon",
        isMembers: true,
        tradeable: true,
        stats: { attack_ranged: 70, ranged_strength: 20, attack_speed: 5, two_handed: true },
        price: 1500000000,
      },
    };

    const loadout: LoadoutRecommendation[] = [twistedBow];

    const metricsHighMagic = calculator.computeMetrics(
      loadout,
      defaultInput,
      highMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    const metricsLowMagic = calculator.computeMetrics(
      loadout,
      defaultInput,
      lowMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    expect(metricsHighMagic.maxHit).toBeGreaterThan(metricsLowMagic.maxHit);
    expect(metricsHighMagic.hitChance).toBeGreaterThan(metricsLowMagic.hitChance);
    expect(metricsHighMagic.dps).toBeGreaterThan(metricsLowMagic.dps);
  });

  it("should NOT apply Twisted Bow passive for non-twisted-bow weapons", () => {
    const regularBow: LoadoutRecommendation = {
      slot: "weapon",
      item: {
        id: 11235,
        name: "Dark bow",
        slot: "weapon",
        isMembers: true,
        tradeable: true,
        stats: { attack_ranged: 95, ranged_strength: 55, attack_speed: 9, two_handed: true },
        price: 500000,
      },
    };

    const loadout: LoadoutRecommendation[] = [regularBow];

    const metricsHighMagic = calculator.computeMetrics(
      loadout,
      defaultInput,
      highMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    const metricsLowMagic = calculator.computeMetrics(
      loadout,
      defaultInput,
      lowMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    expect(metricsHighMagic.maxHit).toBe(metricsLowMagic.maxHit);
  });

  it("should use higher of magic level or magic_def for Twisted Bow", () => {
    const monsterWithHighMagicDef: Monster = {
      id: 3,
      name: "High Magic Defence Monster",
      combatLvl: 120,
      stats: {
        hitpoints: 100,
        attack: 50,
        strength: 50,
        defence: 50,
        magic: 1,
        magic_def: 200, 
        ranged: 0,
        ranged_def: 0,
      },
    };

    const twistedBow: LoadoutRecommendation = {
      slot: "weapon",
      item: {
        id: 20997,
        name: "Twisted bow",
        slot: "weapon",
        isMembers: true,
        tradeable: true,
        stats: { attack_ranged: 70, ranged_strength: 20, attack_speed: 5, two_handed: true },
        price: 1500000000,
      },
    };

    const loadout: LoadoutRecommendation[] = [twistedBow];

    const metricsHighMagicDef = calculator.computeMetrics(
      loadout,
      defaultInput,
      monsterWithHighMagicDef,
      defaultBonuses,
      defaultMultipliers
    );

    const metricsLowMagic = calculator.computeMetrics(
      loadout,
      defaultInput,
      lowMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    expect(metricsHighMagicDef.maxHit).toBeGreaterThan(metricsLowMagic.maxHit);
  });

  it("should compute basic ranged metrics correctly", () => {
    const regularBow: LoadoutRecommendation = {
      slot: "weapon",
      item: {
        id: 861,
        name: "Magic shortbow",
        slot: "weapon",
        isMembers: true,
        tradeable: true,
        stats: { attack_ranged: 69, ranged_strength: 0, attack_speed: 4, two_handed: true },
        price: 1000,
      },
    };

    const loadout: LoadoutRecommendation[] = [regularBow];

    const metrics = calculator.computeMetrics(
      loadout,
      defaultInput,
      lowMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    expect(metrics.hitChance).toBeGreaterThan(0);
    expect(metrics.hitChance).toBeLessThanOrEqual(1);
    expect(metrics.maxHit).toBeGreaterThan(0);
    expect(metrics.dps).toBeGreaterThan(0);
  });

  it("should apply ACCURATE style bonus to attack level", () => {
    const bow: LoadoutRecommendation = {
      slot: "weapon",
      item: {
        id: 861,
        name: "Magic shortbow",
        slot: "weapon",
        isMembers: true,
        tradeable: true,
        stats: { attack_ranged: 69, ranged_strength: 0, attack_speed: 4, two_handed: true },
        price: 1000,
      },
    };

    const loadout: LoadoutRecommendation[] = [bow];

    const inputRapid = { ...defaultInput, attackStyle: "RAPID" as const };
    const inputAccurate = { ...defaultInput, attackStyle: "ACCURATE" as const };

    const metricsRapid = calculator.computeMetrics(
      loadout,
      inputRapid,
      lowMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    const metricsAccurate = calculator.computeMetrics(
      loadout,
      inputAccurate,
      lowMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    expect(metricsAccurate.hitChance).toBeGreaterThan(metricsRapid.hitChance);
  });

  it("should apply RAPID style -1 tick to attack speed", () => {
    const bow: LoadoutRecommendation = {
      slot: "weapon",
      item: {
        id: 861,
        name: "Magic shortbow",
        slot: "weapon",
        isMembers: true,
        tradeable: true,
        stats: { attack_ranged: 69, ranged_strength: 0, attack_speed: 4, two_handed: true },
        price: 1000,
      },
    };

    const loadout: LoadoutRecommendation[] = [bow];

    const inputRapid = { ...defaultInput, attackStyle: "RAPID" as const };
    const inputAccurate = { ...defaultInput, attackStyle: "ACCURATE" as const };

    const metricsRapid = calculator.computeMetrics(
      loadout,
      inputRapid,
      lowMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    const metricsAccurate = calculator.computeMetrics(
      loadout,
      inputAccurate,
      lowMagicMonster,
      defaultBonuses,
      defaultMultipliers
    );

    expect(metricsRapid.maxHit).toBe(metricsAccurate.maxHit);
  });
});
