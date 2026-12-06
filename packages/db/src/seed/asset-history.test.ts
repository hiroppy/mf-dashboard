import { describe, expect, it } from "vitest";
import { fitCategoriesToTotal, scaleMonthlyAssetsToFloor } from "./asset-history";

describe("scaleMonthlyAssetsToFloor", () => {
  it("keeps values unchanged when all months are already above minFloor", () => {
    const monthly = {
      "2025-02": 500_000,
      "2025-03": 600_000,
      "2025-04": 700_000,
    };
    const result = scaleMonthlyAssetsToFloor(
      monthly,
      ["2025-02", "2025-03", "2025-04"],
      700_000,
      200_000,
    );

    expect(result).toEqual(monthly);
  });

  it("scales negative historical values up to minFloor while keeping latestMonth fixed", () => {
    const monthly = {
      "2025-02": -100_000,
      "2025-03": 300_000,
      "2025-04": 700_000,
    };
    const result = scaleMonthlyAssetsToFloor(
      monthly,
      ["2025-02", "2025-03", "2025-04"],
      700_000,
      140_000,
    );

    expect(result["2025-02"]).toBe(140_000);
    expect(result["2025-03"]).toBeGreaterThan(140_000);
    expect(result["2025-03"]).toBeLessThan(700_000);
    expect(result["2025-04"]).toBe(700_000);
  });

  it("handles empty monthKeys", () => {
    expect(scaleMonthlyAssetsToFloor({}, [], 500_000, 100_000)).toEqual({});
  });
});

describe("fitCategoriesToTotal", () => {
  it("assigns remaining amount to residual category when non-residual sum fits in total", () => {
    const entries = fitCategoriesToTotal(
      1_000_000,
      [
        { categoryName: "株式(現物)", amount: 300_000 },
        { categoryName: "暗号資産", amount: 100_000 },
      ],
      "投資信託",
      false,
    );

    const sum = entries.reduce((acc, e) => acc + e.amount, 0);
    expect(sum).toBe(1_000_000);
    expect(entries.find((e) => e.categoryName === "投資信託")?.amount).toBe(600_000);
  });

  it("scales down non-residual entries proportionally when they exceed total", () => {
    const entries = fitCategoriesToTotal(
      100,
      [
        { categoryName: "電子マネー・プリペイド", amount: 80 },
        { categoryName: "ポイント", amount: 70 },
      ],
      "預金・現金",
      true,
    );

    const sum = entries.reduce((acc, e) => acc + e.amount, 0);
    expect(sum).toBe(100);
    expect(entries.find((e) => e.categoryName === "預金・現金")?.amount).toBe(0);
  });

  it("omits zero residual when alwaysIncludeResidual is false", () => {
    const entries = fitCategoriesToTotal(
      500_000,
      [{ categoryName: "株式(現物)", amount: 600_000 }],
      "投資信託",
      false,
    );

    expect(entries).toEqual([{ categoryName: "株式(現物)", amount: 500_000 }]);
  });

  it("produces zero total when total is zero", () => {
    const entries = fitCategoriesToTotal(
      0,
      [{ categoryName: "ポイント", amount: 1_000 }],
      "預金・現金",
      true,
    );

    expect(entries).toEqual([{ categoryName: "預金・現金", amount: 0 }]);
  });
});
