import { getTransactionsByMonth } from "@mf-dashboard/db";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DailySpendingHeatmap } from "./daily-spending-heatmap";

vi.mock("@mf-dashboard/db", () => ({
  getTransactionsByMonth: vi.fn<typeof getTransactionsByMonth>(),
}));

vi.mock("./daily-spending-heatmap.client", () => ({
  DailySpendingHeatmapClient: () => null,
}));

const tx = (
  id: number,
  date: string,
  amount: number,
  overrides: Partial<{
    type: "income" | "expense";
    isTransfer: boolean;
    isExcludedFromCalculation: boolean;
  }> = {},
) => ({
  id,
  mfId: `mf-${id}`,
  date,
  category: "Food",
  subCategory: null,
  description: `Expense ${id}`,
  amount,
  type: "expense" as const,
  isTransfer: false,
  isExcludedFromCalculation: false,
  accountId: 1,
  accountName: "Account A",
  transferTargetAccountId: null,
  ...overrides,
});

async function render(transactions: ReturnType<typeof tx>[]) {
  vi.mocked(getTransactionsByMonth).mockResolvedValue(transactions);
  const element = await DailySpendingHeatmap({ month: "2025-04" });
  return element.props.dailyData as { date: string; amount: number }[];
}

describe("DailySpendingHeatmap", () => {
  beforeEach(() => {
    vi.mocked(getTransactionsByMonth).mockReset();
  });

  it("sums expenses per day", async () => {
    const data = await render([tx(1, "2025-04-05", 1000), tx(2, "2025-04-05", 500)]);
    expect(data).toEqual([{ date: "2025-04-05", amount: 1500 }]);
  });

  it("ignores transfers, income, and transactions excluded from calculation", async () => {
    const data = await render([
      tx(1, "2025-04-05", 1000),
      tx(2, "2025-04-05", 700, { isTransfer: true }),
      tx(3, "2025-04-05", 900, { type: "income" }),
      tx(4, "2025-04-05", 5000, { isExcludedFromCalculation: true }),
      tx(5, "2025-04-06", 3000, { isExcludedFromCalculation: true }),
    ]);
    expect(data).toEqual([{ date: "2025-04-05", amount: 1000 }]);
  });
});
