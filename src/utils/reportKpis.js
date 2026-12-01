const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const firstFinite = (...values) => {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }
  return 0;
};

const sumBy = (rows, key) =>
  rows.reduce((total, row) => total + toNumber(row?.[key]), 0);

const sumPaddyDeduction = (outwards) => {
  const fromPaddyEquivalent = sumBy(outwards, "paddyEquivalentWeight");
  if (fromPaddyEquivalent > 0) return fromPaddyEquivalent;

  const fromOutwardWeight = sumBy(outwards, "outwardWeight");
  return fromOutwardWeight > 0 ? fromOutwardWeight : 0;
};

/**
 * Derives the 4 overall stock KPI values from the monthly report response.
 * Raw transaction/breakdown rows are preferred over the summary block so the
 * cards keep showing backend data even if summary totals are stale or missing.
 */
export function getStockKpis(report) {
  const transactions = Array.isArray(report?.transactions)
    ? report.transactions
    : [];
  const breakdown = Array.isArray(report?.breakdown) ? report.breakdown : [];
  const summary = report?.summary || {};

  const inwards = transactions.filter((tx) => tx?.type === "INWARD");
  const outwards = transactions.filter((tx) => tx?.type === "OUTWARD");

  const openingWeightFromBreakdown = sumBy(breakdown, "openingWeight");
  const openingBagsFromBreakdown = sumBy(breakdown, "openingBags");
  const openingWeightRaw = Number(report?.opening?.weight);
  const openingBagsRaw = Number(report?.opening?.bags);

  const openingWeight =
    openingWeightRaw > 0
      ? openingWeightRaw
      : firstFinite(
          summary.openingWeight,
          openingWeightFromBreakdown,
          openingWeightRaw
        );
  const openingBags =
    openingBagsRaw > 0
      ? openingBagsRaw
      : firstFinite(
          summary.openingBags,
          openingBagsFromBreakdown,
          openingBagsRaw
        );

  const inwardWeight = firstFinite(
    inwards.length ? sumBy(inwards, "inwardWeight") : null,
    summary.totalInwardWeight,
    summary.inwardWeight,
    report?.totalInwardWeight,
    sumBy(breakdown, "inwardWeight")
  );
  const inwardBags = firstFinite(
    inwards.length ? sumBy(inwards, "inwardBags") : null,
    summary.totalInwardBags,
    summary.inwardBags,
    report?.totalInwardBags,
    sumBy(breakdown, "inwardBags")
  );
  const inwardCount = firstFinite(
    inwards.length ? inwards.length : null,
    summary.totalInwardCount,
    summary.inwardCount,
    report?.totalInwardCount,
    sumBy(breakdown, "inwardCount")
  );

  const outwardWeight = firstFinite(
    outwards.length ? sumBy(outwards, "outwardWeight") : null,
    summary.totalOutwardWeight,
    sumBy(breakdown, "outwardWeight")
  );
  const outwardBags = firstFinite(
    outwards.length ? sumBy(outwards, "outwardBags") : null,
    summary.totalOutwardBags,
    sumBy(breakdown, "outwardBags")
  );
  const outwardCount = firstFinite(
    outwards.length ? outwards.length : null,
    summary.totalOutwardCount,
    sumBy(breakdown, "outwardCount")
  );

  const paddyFromTransactions = outwards.length
    ? sumPaddyDeduction(outwards)
    : 0;
  const paddyFromBreakdown = sumBy(breakdown, "paddyEquivalent");
  const paddyDeduction = firstFinite(
    paddyFromTransactions > 0 ? paddyFromTransactions : null,
    paddyFromBreakdown > 0 ? paddyFromBreakdown : null,
    summary.totalPaddyDeduction,
    0
  );

  const hasRawData = transactions.length > 0 || breakdown.length > 0;

  const closingWeight = hasRawData
    ? Number((openingWeight + inwardWeight - paddyDeduction).toFixed(2))
    : firstFinite(summary.closingWeight, sumBy(breakdown, "closingWeight"));
  const closingBags = hasRawData
    ? Number((openingBags + inwardBags - outwardBags).toFixed(2))
    : firstFinite(summary.closingBags, sumBy(breakdown, "closingBags"));

  return {
    openingWeight,
    openingBags,
    inwardWeight,
    inwardBags,
    inwardCount,
    outwardWeight,
    outwardBags,
    outwardCount,
    paddyDeduction,
    closingWeight,
    closingBags,
  };
}
