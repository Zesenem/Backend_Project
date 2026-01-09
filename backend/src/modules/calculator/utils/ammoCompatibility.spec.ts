import { describe, it, expect } from "vitest";
import {
  getAmmoTypeForWeapon,
  getCrossbowBoltTier,
  getBoltTierLevel,
  isAmmoCompatible,
  pickBestAmmoForWeapon,
  getBestAmmoScore,
} from "./ammoCompatibility";
import type { Item } from "../../items/Item";

function makeWeapon(name: string): Item {
  return {
    id: Math.floor(Math.random() * 100000),
    name,
    slot: "weapon",
    isMembers: true,
    tradeable: true,
    stats: { attack_ranged: 50 },
  };
}

function makeAmmo(name: string, rangedStrength = 50): Item {
  return {
    id: Math.floor(Math.random() * 100000),
    name,
    slot: "ammo",
    isMembers: true,
    tradeable: true,
    stats: { ranged_strength: rangedStrength },
  };
}

describe("ammoCompatibility", () => {
  describe("getAmmoTypeForWeapon", () => {
    it("returns arrows for bows", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Magic shortbow"))).toBe("arrows");
      expect(getAmmoTypeForWeapon(makeWeapon("Dark bow"))).toBe("arrows");
      expect(getAmmoTypeForWeapon(makeWeapon("Twisted bow"))).toBe("arrows");
    });

    it("returns bolts for crossbows", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Rune crossbow"))).toBe("bolts");
      expect(getAmmoTypeForWeapon(makeWeapon("Armadyl crossbow"))).toBe("bolts");
      expect(getAmmoTypeForWeapon(makeWeapon("Zaryte crossbow"))).toBe("bolts");
      expect(getAmmoTypeForWeapon(makeWeapon("Dragon hunter crossbow"))).toBe("bolts");
    });

    it("returns javelins for ballistas", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Heavy ballista"))).toBe("javelins");
      expect(getAmmoTypeForWeapon(makeWeapon("Light ballista"))).toBe("javelins");
    });

    it("returns darts for blowpipe", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Toxic blowpipe"))).toBe("darts");
    });

    it("returns bolt_racks for Karil's crossbow", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Karil's crossbow"))).toBe("bolt_racks");
    });

    it("returns antler_bolts for Hunter crossbow", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Hunter's crossbow"))).toBe("antler_bolts");
    });

    it("returns none for crystal weapons", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Crystal bow"))).toBe("none");
      expect(getAmmoTypeForWeapon(makeWeapon("Bow of faerdhinen"))).toBe("none");
    });

    it("returns none for craw's bow and webweaver", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Craw's bow"))).toBe("none");
      expect(getAmmoTypeForWeapon(makeWeapon("Webweaver bow"))).toBe("none");
    });

    it("returns none for chinchompas", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Black chinchompa"))).toBe("none");
      expect(getAmmoTypeForWeapon(makeWeapon("Red chinchompa"))).toBe("none");
    });

    it("returns none for throwing knives", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Rune knife"))).toBe("none");
      expect(getAmmoTypeForWeapon(makeWeapon("Dragon knife"))).toBe("none");
    });

    it("returns none for thrown weapons", () => {
      expect(getAmmoTypeForWeapon(makeWeapon("Rune thrown axe"))).toBe("none");
    });
  });

  describe("getCrossbowBoltTier", () => {
    it("returns undefined for dragon crossbow and above", () => {
      expect(getCrossbowBoltTier(makeWeapon("Dragon crossbow"))).toBeUndefined();
      expect(getCrossbowBoltTier(makeWeapon("Armadyl crossbow"))).toBeUndefined();
      expect(getCrossbowBoltTier(makeWeapon("Zaryte crossbow"))).toBeUndefined();
      expect(getCrossbowBoltTier(makeWeapon("Dragon hunter crossbow"))).toBeUndefined();
    });

    it("returns 61 for rune crossbow", () => {
      expect(getCrossbowBoltTier(makeWeapon("Rune crossbow"))).toBe(61);
    });

    it("returns 46 for adamant crossbow", () => {
      expect(getCrossbowBoltTier(makeWeapon("Adamant crossbow"))).toBe(46);
    });

    it("returns 36 for mithril crossbow", () => {
      expect(getCrossbowBoltTier(makeWeapon("Mithril crossbow"))).toBe(36);
    });

    it("returns 31 for steel crossbow", () => {
      expect(getCrossbowBoltTier(makeWeapon("Steel crossbow"))).toBe(31);
    });

    it("returns 26 for iron crossbow", () => {
      expect(getCrossbowBoltTier(makeWeapon("Iron crossbow"))).toBe(26);
    });

    it("returns 16 for bronze crossbow", () => {
      expect(getCrossbowBoltTier(makeWeapon("Bronze crossbow"))).toBe(16);
    });

    it("returns 28 for dorgeshuun crossbow", () => {
      expect(getCrossbowBoltTier(makeWeapon("Dorgeshuun crossbow"))).toBe(28);
    });
  });

  describe("getBoltTierLevel", () => {
    it("returns 64 for dragon bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Dragon bolts"))).toBe(64);
      expect(getBoltTierLevel(makeAmmo("Dragonstone bolts (e)"))).toBe(64);
    });

    it("returns 64 for onyx bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Onyx bolts (e)"))).toBe(64);
    });

    it("returns 61 for diamond and runite bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Diamond bolts (e)"))).toBe(61);
      expect(getBoltTierLevel(makeAmmo("Runite bolts"))).toBe(61);
    });

    it("returns 46 for ruby and adamant bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Ruby bolts (e)"))).toBe(46);
      expect(getBoltTierLevel(makeAmmo("Adamant bolts"))).toBe(46);
    });

    it("returns 36 for emerald and mithril bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Emerald bolts (e)"))).toBe(36);
      expect(getBoltTierLevel(makeAmmo("Sapphire bolts (e)"))).toBe(36);
      expect(getBoltTierLevel(makeAmmo("Mithril bolts"))).toBe(36);
    });

    it("returns 31 for steel and topaz bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Steel bolts"))).toBe(31);
      expect(getBoltTierLevel(makeAmmo("Topaz bolts (e)"))).toBe(31);
      expect(getBoltTierLevel(makeAmmo("Pearl bolts (e)"))).toBe(31);
      expect(getBoltTierLevel(makeAmmo("Jade bolts (e)"))).toBe(31);
    });

    it("returns 26 for iron bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Iron bolts"))).toBe(26);
    });

    it("returns 16 for bronze and opal bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Bronze bolts"))).toBe(16);
      expect(getBoltTierLevel(makeAmmo("Opal bolts (e)"))).toBe(16);
    });

    it("returns 55 for broad bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Broad bolts"))).toBe(55);
    });

    it("returns 55 for amethyst broad bolts (broad tier)", () => {
      expect(getBoltTierLevel(makeAmmo("Amethyst broad bolts"))).toBe(55);
    });

    it("returns 61 for amethyst bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Amethyst bolts"))).toBe(61);
    });

    it("returns 28 for bone bolts", () => {
      expect(getBoltTierLevel(makeAmmo("Bone bolts"))).toBe(28);
    });

    it("returns 1 for unknown ammo", () => {
      expect(getBoltTierLevel(makeAmmo("Unknown ammo"))).toBe(1);
    });
  });

  describe("isAmmoCompatible", () => {
    it("matches arrows with arrow ammo", () => {
      expect(isAmmoCompatible(makeAmmo("Rune arrow"), "arrows")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Dragon arrow"), "arrows")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Runite bolts"), "arrows")).toBe(false);
    });

    it("matches bolts with bolt ammo", () => {
      expect(isAmmoCompatible(makeAmmo("Runite bolts"), "bolts")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Diamond bolts (e)"), "bolts")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Rune arrow"), "bolts")).toBe(false);
    });

    it("matches javelins with javelin ammo", () => {
      expect(isAmmoCompatible(makeAmmo("Rune javelin"), "javelins")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Dragon javelin"), "javelins")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Runite bolts"), "javelins")).toBe(false);
    });

    it("matches darts with dart ammo", () => {
      expect(isAmmoCompatible(makeAmmo("Dragon dart"), "darts")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Rune dart"), "darts")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Rune arrow"), "darts")).toBe(false);
    });

    it("matches bolt_racks only for bolt rack ammo", () => {
      expect(isAmmoCompatible(makeAmmo("Bolt rack"), "bolt_racks")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Runite bolts"), "bolt_racks")).toBe(false);
    });

    it("matches antler_bolts only for antler bolt ammo", () => {
      expect(isAmmoCompatible(makeAmmo("Antler bolts"), "antler_bolts")).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Runite bolts"), "antler_bolts")).toBe(false);
    });

    it("excludes bolt racks and antler bolts from regular bolts", () => {
      expect(isAmmoCompatible(makeAmmo("Bolt rack"), "bolts")).toBe(false);
      expect(isAmmoCompatible(makeAmmo("Antler bolts"), "bolts")).toBe(false);
    });

    it("enforces crossbow bolt tier restrictions", () => {
      const runeCrossbow = makeWeapon("Rune crossbow"); 
      const adamantCrossbow = makeWeapon("Adamant crossbow"); 

      expect(isAmmoCompatible(makeAmmo("Runite bolts"), "bolts", runeCrossbow)).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Dragon bolts"), "bolts", runeCrossbow)).toBe(false);

      expect(isAmmoCompatible(makeAmmo("Adamant bolts"), "bolts", adamantCrossbow)).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Runite bolts"), "bolts", adamantCrossbow)).toBe(false);
    });

    it("dragon crossbow can use all bolt tiers", () => {
      const dragonCrossbow = makeWeapon("Dragon crossbow");
      expect(isAmmoCompatible(makeAmmo("Dragon bolts"), "bolts", dragonCrossbow)).toBe(true);
      expect(isAmmoCompatible(makeAmmo("Onyx bolts (e)"), "bolts", dragonCrossbow)).toBe(true);
    });

    it("returns false for none ammo type", () => {
      expect(isAmmoCompatible(makeAmmo("Rune arrow"), "none")).toBe(false);
    });
  });

  describe("pickBestAmmoForWeapon", () => {
    const scoreItem = (item: Item) => item.stats?.ranged_strength ?? 0;

    it("returns null for null weapon", () => {
      const ammoPool = [makeAmmo("Rune arrow", 49)];
      expect(pickBestAmmoForWeapon(null, ammoPool, scoreItem)).toBeNull();
    });

    it("returns null for weapons that don't use ammo", () => {
      const weapon = makeWeapon("Crystal bow");
      const ammoPool = [makeAmmo("Rune arrow", 49)];
      expect(pickBestAmmoForWeapon(weapon, ammoPool, scoreItem)).toBeNull();
    });

    it("returns null when no compatible ammo exists", () => {
      const weapon = makeWeapon("Magic shortbow");
      const ammoPool = [makeAmmo("Runite bolts", 100)];
      expect(pickBestAmmoForWeapon(weapon, ammoPool, scoreItem)).toBeNull();
    });

    it("picks the highest scoring compatible ammo", () => {
      const weapon = makeWeapon("Magic shortbow");
      const ammoPool = [
        makeAmmo("Bronze arrow", 7),
        makeAmmo("Rune arrow", 49),
        makeAmmo("Dragon arrow", 60),
      ];

      const result = pickBestAmmoForWeapon(weapon, ammoPool, scoreItem);
      expect(result?.name).toBe("Dragon arrow");
    });

    it("respects crossbow bolt tier restrictions", () => {
      const weapon = makeWeapon("Rune crossbow"); 
      const ammoPool = [
        makeAmmo("Dragon bolts", 122),
        makeAmmo("Runite bolts", 115), 
        makeAmmo("Adamant bolts", 100),
      ];

      const result = pickBestAmmoForWeapon(weapon, ammoPool, scoreItem);
      expect(result?.name).toBe("Runite bolts");
    });
  });

  describe("getBestAmmoScore", () => {
    const scoreItem = (item: Item) => item.stats?.ranged_strength ?? 0;

    it("returns 0 when no compatible ammo exists", () => {
      const weapon = makeWeapon("Magic shortbow");
      const ammoPool = [makeAmmo("Runite bolts", 100)];
      expect(getBestAmmoScore(weapon, ammoPool, scoreItem)).toBe(0);
    });

    it("returns the score of the best compatible ammo", () => {
      const weapon = makeWeapon("Magic shortbow");
      const ammoPool = [makeAmmo("Rune arrow", 49), makeAmmo("Dragon arrow", 60)];

      expect(getBestAmmoScore(weapon, ammoPool, scoreItem)).toBe(60);
    });
  });
});
