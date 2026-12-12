// Scenario A (Commission Model) — percentage commission per unit.
// The FPO keeps `commission %` of the buyer selling price; the supplier receives the rest:
//   Agreed Supplier Price (per unit) = Selling Price × (100 − commission %) / 100
//   FPO Commission (per unit)        = Selling Price − Agreed Supplier Price
// e.g. ₹480/KG at 10% → supplier ₹432/KG, FPO ₹48/KG.
// The % is set once in FPO Profile (fpo.scenarioACommissionPercent, default 10).

export const DEFAULT_SCENARIO_A_COMMISSION_PERCENT = 10;

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

export const getScenarioACommissionPercent = (fpo) => {
  const n = Number(fpo?.scenarioACommissionPercent);
  return fpo?.scenarioACommissionPercent !== undefined && fpo?.scenarioACommissionPercent !== null &&
    fpo?.scenarioACommissionPercent !== '' && Number.isFinite(n) && n > 0 && n < 100
    ? n
    : DEFAULT_SCENARIO_A_COMMISSION_PERCENT;
};

export const scenarioASupplierRate = (sellingPrice, percent = DEFAULT_SCENARIO_A_COMMISSION_PERCENT) =>
  round2((Number(sellingPrice) || 0) * (100 - (Number(percent) || 0)) / 100);

export const scenarioACommissionPerUnit = (sellingPrice, percent = DEFAULT_SCENARIO_A_COMMISSION_PERCENT) =>
  round2((Number(sellingPrice) || 0) - scenarioASupplierRate(sellingPrice, percent));

export const isScenarioAValue = (scenario) => scenario === 'Scenario A' || scenario === 'A';
