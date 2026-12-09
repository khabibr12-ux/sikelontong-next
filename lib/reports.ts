import { prisma } from "@/lib/prisma";

export type ReportRange = { start: string; end: string };
export type ReportSummary = { sales: number; transactions: number; costOfGoods: number; grossProfit: number; incomes: number; expenses: number; netProfit: number; purchases: number; cashFlow: number };

export function validateRange(start: string | undefined, end: string | undefined): ReportRange {
  const today = new Date().toISOString().slice(0, 10);
  const normalizedStart = start || today.slice(0, 8) + "01";
  const normalizedEnd = end || today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedStart) || !/^\d{4}-\d{2}-\d{2}$/.test(normalizedEnd) || normalizedStart > normalizedEnd) throw new Error("Periode tanggal tidak valid.");
  return { start: normalizedStart, end: normalizedEnd };
}

function bounds(range: ReportRange) { return { gte: `${range.start}T00:00:00`, lte: `${range.end}T23:59:59.999` }; }

export async function getReport(range: ReportRange) {
  const date = bounds(range);
  const [sales, saleItems, purchases, incomes, expenses] = await Promise.all([
    prisma.sale.findMany({ where: { createdAt: date }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    prisma.saleItem.findMany({ where: { sale: { createdAt: date } } }),
    prisma.purchase.findMany({ where: { createdAt: date }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    prisma.income.findMany({ where: { createdAt: date }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    prisma.expense.findMany({ where: { createdAt: date }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
  ]);
  const salesTotal = sales.reduce((sum, item) => sum + item.subtotal, 0);
  const costOfGoods = saleItems.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
  const incomesTotal = incomes.reduce((sum, item) => sum + item.amount, 0);
  const expensesTotal = expenses.reduce((sum, item) => sum + item.amount, 0);
  const purchasesTotal = purchases.reduce((sum, item) => sum + item.total, 0);
  const summary: ReportSummary = { sales: salesTotal, transactions: sales.length, costOfGoods, grossProfit: salesTotal - costOfGoods, incomes: incomesTotal, expenses: expensesTotal, netProfit: salesTotal - costOfGoods + incomesTotal - expensesTotal, purchases: purchasesTotal, cashFlow: salesTotal + incomesTotal - purchasesTotal - expensesTotal };
  const transactions = [
    ...sales.map((item) => ({ type: "Penjualan", createdAt: item.createdAt, reference: item.saleNumber, description: `Transaksi penjualan (${item.paymentMethod})`, amount: item.subtotal, direction: 1 })),
    ...purchases.map((item) => ({ type: "Pembelian", createdAt: item.createdAt, reference: item.purchaseNumber, description: item.supplierName || "Tanpa supplier", amount: item.total, direction: -1 })),
    ...incomes.map((item) => ({ type: "Pemasukan", createdAt: item.createdAt, reference: `IN-${item.id}`, description: `${item.category} - ${item.description}`, amount: item.amount, direction: 1 })),
    ...expenses.map((item) => ({ type: "Pengeluaran", createdAt: item.createdAt, reference: `OUT-${item.id}`, description: `${item.category} - ${item.description}`, amount: item.amount, direction: -1 })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { summary, transactions, incomes, expenses };
}
