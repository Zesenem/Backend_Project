import type { CalculateLoadoutInput, CombatStyle } from "../dto/CalculateLoadoutInput";
import type { LoadoutRecommendation } from "../dto/CalculateLoadoutResult";
import type { SetMultipliers } from "../calculators/types";


export function computeSetMultipliers(
  loadout: LoadoutRecommendation[],
  input: CalculateLoadoutInput
): SetMultipliers {
  let accuracyMultiplier = 1;
  let strengthMultiplier = 1;
  let magicDamageMultiplier = 1;

  const names = loadout.map((l) => l.item.name.toLowerCase());
  const style = input.combatStyle;

  const voidMultipliers = computeVoidBonus(names, style);
  accuracyMultiplier *= voidMultipliers.accuracyMultiplier;
  strengthMultiplier *= voidMultipliers.strengthMultiplier;
  magicDamageMultiplier *= voidMultipliers.magicDamageMultiplier;

  const crystalMultipliers = computeCrystalBonus(names, style);
  accuracyMultiplier *= crystalMultipliers.accuracyMultiplier;
  strengthMultiplier *= crystalMultipliers.strengthMultiplier;

  const slayerMultipliers = computeSlayerBonus(names, input.context?.onSlayerTask);
  accuracyMultiplier *= slayerMultipliers.accuracyMultiplier;
  strengthMultiplier *= slayerMultipliers.strengthMultiplier;

  const salveMultipliers = computeSalveBonus(names, input.context?.targetIsUndead);
  accuracyMultiplier *= salveMultipliers.accuracyMultiplier;
  strengthMultiplier *= salveMultipliers.strengthMultiplier;

  return { accuracyMultiplier, strengthMultiplier, magicDamageMultiplier };
}

function computeVoidBonus(names: string[], style: CombatStyle): SetMultipliers {
  let accuracyMultiplier = 1;
  let strengthMultiplier = 1;
  let magicDamageMultiplier = 1;

  const hasVoidTop = names.some(
    (n) => n.includes("void knight top") || n.includes("elite void top")
  );
  const hasVoidRobe = names.some(
    (n) => n.includes("void knight robe") || n.includes("elite void robe")
  );
  const hasVoidGloves = names.some((n) => n.includes("void knight gloves"));
  const hasVoidHelmMelee = names.some((n) => n.includes("void melee helm"));
  const hasVoidHelmRange = names.some((n) => n.includes("void ranger helm"));
  const hasVoidHelmMage = names.some((n) => n.includes("void mage helm"));
  const hasEliteVoid = names.some((n) => n.includes("elite void"));

  const voidCore = hasVoidTop && hasVoidRobe && hasVoidGloves;
  if (!voidCore) return { accuracyMultiplier, strengthMultiplier, magicDamageMultiplier };

  const isMelee = style === "STAB" || style === "SLASH" || style === "CRUSH";

  if (hasVoidHelmMelee && isMelee) {
    accuracyMultiplier = 1.1;
    strengthMultiplier = 1.1;
  }
  if (hasVoidHelmRange && style === "RANGED") {
    accuracyMultiplier = 1.1;
    strengthMultiplier = hasEliteVoid ? 1.125 : 1.1;
  }
  if (hasVoidHelmMage && style === "MAGIC") {
    accuracyMultiplier = 1.45;
    if (hasEliteVoid) {
      magicDamageMultiplier = 1.025;
    }
  }

  return { accuracyMultiplier, strengthMultiplier, magicDamageMultiplier };
}

function computeCrystalBonus(
  names: string[],
  style: CombatStyle
): { accuracyMultiplier: number; strengthMultiplier: number } {
  if (style !== "RANGED") return { accuracyMultiplier: 1, strengthMultiplier: 1 };

  const hasCrystalBow = names.some(
    (n) => n.includes("bow of faerdhinen") || n.includes("crystal bow")
  );
  if (!hasCrystalBow) return { accuracyMultiplier: 1, strengthMultiplier: 1 };

  const hasCrystalHelm = names.some((n) => n.includes("crystal helm"));
  const hasCrystalBody = names.some((n) => n.includes("crystal body"));
  const hasCrystalLegs = names.some((n) => n.includes("crystal legs"));

  let crystalPieces = 0;
  if (hasCrystalHelm) crystalPieces++;
  if (hasCrystalBody) crystalPieces++;
  if (hasCrystalLegs) crystalPieces++;

  if (crystalPieces === 0) return { accuracyMultiplier: 1, strengthMultiplier: 1 };

  return {
    accuracyMultiplier: 1 + 0.06 * crystalPieces,
    strengthMultiplier: 1 + 0.03 * crystalPieces,
  };
}

function computeSlayerBonus(
  names: string[],
  onSlayerTask?: boolean
): { accuracyMultiplier: number; strengthMultiplier: number } {
  if (!onSlayerTask) return { accuracyMultiplier: 1, strengthMultiplier: 1 };

  const hasSlayerHelm = names.some(
    (n) => n.includes("slayer helm") || n.includes("slayer helmet") || n.includes("black mask")
  );

  if (!hasSlayerHelm) return { accuracyMultiplier: 1, strengthMultiplier: 1 };

  return { accuracyMultiplier: 1.15, strengthMultiplier: 1.15 };
}

function computeSalveBonus(
  names: string[],
  targetIsUndead?: boolean
): { accuracyMultiplier: number; strengthMultiplier: number } {
  if (!targetIsUndead) return { accuracyMultiplier: 1, strengthMultiplier: 1 };

  const hasSalve = names.some((n) => n.includes("salve amulet"));
  if (!hasSalve) return { accuracyMultiplier: 1, strengthMultiplier: 1 };

  return { accuracyMultiplier: 1.2, strengthMultiplier: 1.2 };
}
