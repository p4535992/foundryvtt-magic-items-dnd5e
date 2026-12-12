/**
 * Declare the domain option sets shared by the Magic Items sheets and API.
 * @module
 */

import { translationKey } from "./constants.js";

export const MAGICITEMS = {};

MAGICITEMS.actors = [];

MAGICITEMS.rechargeUnits = {
  r1: translationKey("RechargeUnitDaily"),
  r2: translationKey("RechargeUnitDawn"),
  r3: translationKey("RechargeUnitSunset"),
  r4: translationKey("RechargeUnitShortRest"),
  r5: translationKey("RechargeUnitLongRest"),
};

MAGICITEMS.DAILY = "r1";
MAGICITEMS.DAWN = "r2";
MAGICITEMS.SUNSET = "r3";
MAGICITEMS.SHORT_REST = "r4";
MAGICITEMS.LONG_REST = "r5";

MAGICITEMS.rechargeTypes = {
  t1: translationKey("RechargeTypeNumeric"),
  t2: translationKey("RechargeTypeFormula"),
  t3: translationKey("RechargeTypeFull"),
};

MAGICITEMS.destroyChecks = {
  d1: translationKey("DestroyCheckAlways"),
  d2: translationKey("DestroyCheck1D20"),
  d3: translationKey("DestroyCheckCustomDC"),
};

MAGICITEMS.destroyTypes = {
  dt1: translationKey("JusDestroyType"),
  dt2: translationKey("LoosePowersType"),
};

MAGICITEMS.chargeTypes = {
  c1: translationKey("ChargeTypeWholeItem"),
  c2: translationKey("ChargeTypePerSpells"),
};

MAGICITEMS.effects = {
  e1: translationKey("EffectTypeConsume"),
  e2: translationKey("EffectTypeDestroy"),
};

MAGICITEMS.CHARGE_TYPE_WHOLE_ITEM = "c1";
MAGICITEMS.CHARGE_TYPE_PER_SPELL = "c2";

MAGICITEMS.NUMERIC_RECHARGE = "t1";
MAGICITEMS.FORMULA_RECHARGE = "t2";
MAGICITEMS.FORMULA_FULL = "t3";

MAGICITEMS.tableUsages = {
  u1: translationKey("TableUsageAsSpell"),
  u2: translationKey("TableUsageAsFeat"),
  u3: translationKey("TableUsageTriggerOnUsage"),
};

MAGICITEMS.TABLE_USAGE_AS_SPELL = "u1";
MAGICITEMS.TABLE_USAGE_AS_FEAT = "u2";
MAGICITEMS.TABLE_USAGE_TRIGGER = "u3";

MAGICITEMS.DESTROY_JUST_DESTROY = "dt1";
MAGICITEMS.DESTROY_LOSE_CHARGES = "dt2";

MAGICITEMS.RECHARGE_TRANSLATION = {
  sr: MAGICITEMS.SHORT_REST,
  lr: MAGICITEMS.LONG_REST,
  day: MAGICITEMS.DAILY,
  dawn: MAGICITEMS.DAWN,
  charges: MAGICITEMS.DAILY,
  dusk: MAGICITEMS.SUNSET,
};
