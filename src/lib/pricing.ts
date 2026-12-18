import type { ProfitMode } from '../types/models';

export interface PricingInputs {
  materialsCost: number;
  hoursSpent: number;
  hourlyRate: number;
  profitMode: ProfitMode;
  profitTarget: number; // % markup on base cost when 'percent', or flat USD when 'flat'
  marketplaceBuffer: number;
  boothOverhead: number;
  shippingSuppliesCost: number;
  shippingFeePct: number;
  bundleQuantity: number;
  bundleDiscountPct: number;
}

export interface ChannelBreakdown {
  materialsCost: number;
  laborCost: number;
  baseCost: number;
  desiredProfit: number;
  targetNetSale: number;
  profitMarginPct: number;
  marketplacePrice: number;
  marketplaceFloor: number;
  craftFairPrice: number;
  craftFairPairSuggestion: number;
  shippedPrice: number;
  shippedFeeReserve: number;
  bundleQuantity: number;
  bundleUnitPrice: number;
  bundlePrice: number;
  bundleTotalCost: number;
  bundleTotalProfit: number;
  bundleMarginPct: number;
  healthStatus: 'Healthy' | 'Tight' | 'Below Cost';
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

/**
 * Rounds to a clean buyer-friendly whole dollar (nearest $5 for pieces >= $35, nearest $1 below $35).
 */
export function roundFriendlyPrice(value: number): number {
  if (value <= 0) return 0;
  if (value < 35) return Math.ceil(value);
  return Math.ceil(value / 5) * 5;
}

export function calculateChannelPricing(raw: PricingInputs): ChannelBreakdown {
  const materialsCost = clampNum(raw.materialsCost, 0, 100000);
  const hoursSpent = clampNum(raw.hoursSpent, 0, 1000);
  const hourlyRate = clampNum(raw.hourlyRate, 0, 500);
  const profitTarget = clampNum(raw.profitTarget, 0, 100000);
  const marketplaceBuffer = clampNum(raw.marketplaceBuffer, 0, 5000);
  const boothOverhead = clampNum(raw.boothOverhead, 0, 5000);
  const shippingSuppliesCost = clampNum(raw.shippingSuppliesCost, 0, 5000);
  const shippingFeePct = clampNum(raw.shippingFeePct, 0, 45);
  const bundleQuantity = Math.max(1, Math.round(clampNum(raw.bundleQuantity, 1, 100)));
  const bundleDiscountPct = clampNum(raw.bundleDiscountPct, 0, 60);

  const laborCost = round2(hoursSpent * hourlyRate);
  const baseCost = round2(materialsCost + laborCost);

  const desiredProfit =
    raw.profitMode === 'percent'
      ? round2(baseCost * (profitTarget / 100))
      : round2(profitTarget);

  const targetNetSale = round2(baseCost + desiredProfit);
  const profitMarginPct =
    targetNetSale > 0 ? round1((desiredProfit / targetNetSale) * 100) : 0;

  // 1. Local / Online Marketplace (Facebook Marketplace): includes haggle buffer
  const marketplaceFloor = Math.ceil(targetNetSale);
  const marketplacePrice = roundFriendlyPrice(targetNetSale + marketplaceBuffer);

  // 2. Craft Fair / Craft Show: includes booth overhead per item + clean cash/card tag
  const craftFairPrice = roundFriendlyPrice(targetNetSale + boothOverhead);
  const craftFairPairSuggestion = roundFriendlyPrice(craftFairPrice * 2 * 0.92);

  // 3. Shipped Small Items: covers packing supplies + platform/payment fees without eating profit
  const feeDivisor = Math.max(0.5, 1 - shippingFeePct / 100);
  const shippedRaw = (targetNetSale + shippingSuppliesCost) / feeDivisor;
  const shippedPrice = Math.ceil(shippedRaw);
  const shippedFeeReserve = round2(shippedPrice * (shippingFeePct / 100));

  // 4. Multi-Piece Bundle Helper
  const singleReference = craftFairPrice > 0 ? craftFairPrice : marketplaceFloor;
  const bundleRaw = singleReference * bundleQuantity * (1 - bundleDiscountPct / 100);
  const bundlePrice = roundFriendlyPrice(bundleRaw);
  const bundleUnitPrice = round2(bundlePrice / bundleQuantity);
  const bundleTotalCost = round2(baseCost * bundleQuantity);
  const bundleTotalProfit = round2(bundlePrice - bundleTotalCost);
  const bundleMarginPct =
    bundlePrice > 0 ? round1((bundleTotalProfit / bundlePrice) * 100) : 0;

  let healthStatus: 'Healthy' | 'Tight' | 'Below Cost' = 'Healthy';
  if (targetNetSale <= baseCost || bundleTotalProfit < 0) {
    healthStatus = 'Below Cost';
  } else if (profitMarginPct < 20 || bundleMarginPct < 15) {
    healthStatus = 'Tight';
  }

  return {
    materialsCost,
    laborCost,
    baseCost,
    desiredProfit,
    targetNetSale,
    profitMarginPct,
    marketplacePrice,
    marketplaceFloor,
    craftFairPrice,
    craftFairPairSuggestion,
    shippedPrice,
    shippedFeeReserve,
    bundleQuantity,
    bundleUnitPrice,
    bundlePrice,
    bundleTotalCost,
    bundleTotalProfit,
    bundleMarginPct,
    healthStatus,
  };
}

/**
 * Given a target market comp price (e.g. from the AI Photo Estimator),
 * back-calculates the profitTarget needed in either 'percent' or 'flat' mode.
 */
export function solveProfitTargetForPrice(
  desiredPrice: number,
  baseCost: number,
  profitMode: ProfitMode
): number {
  const netProfit = Math.max(0, desiredPrice - baseCost);
  if (profitMode === 'flat') {
    return Math.round(netProfit);
  }
  if (baseCost <= 0) return 35;
  return Math.min(500, Math.max(0, Math.round((netProfit / baseCost) * 100)));
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: Math.abs(safe % 1) < 0.01 ? 0 : 2,
  }).format(safe);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
