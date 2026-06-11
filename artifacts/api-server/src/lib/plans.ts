export type PlanId = "free" | "pro" | "business" | "enterprise";

export const PLANS: Record<PlanId, {
  id: PlanId;
  name: string;
  priceMonthly: number;
  hostLimit: number;
  features: string[];
  isPopular?: boolean;
}> = {
  free: {
    id: "free",
    name: "Free",
    priceMonthly: 0,
    hostLimit: 10,
    features: ["Up to 10 hosts", "1-minute checks", "Email alerts", "7-day history"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthly: 500,
    hostLimit: 50,
    features: ["Up to 50 hosts", "30-second checks", "Email alerts", "30-day history", "SSL monitoring", "Port monitoring"],
    isPopular: true,
  },
  business: {
    id: "business",
    name: "Business",
    priceMonthly: 1000,
    hostLimit: 100,
    features: ["Up to 100 hosts", "15-second checks", "Email alerts", "90-day history", "SSL monitoring", "Port monitoring", "API monitoring", "Priority support"],
  },
  enterprise: {
    id: "enterprise",
    name: "Enterprise",
    priceMonthly: 0,
    hostLimit: 9999,
    features: ["Unlimited hosts", "Custom check intervals", "Email + webhook alerts", "Unlimited history", "All monitor types", "Dedicated support", "Custom SLA"],
  },
};

export function getPlan(planId: string) {
  return PLANS[planId as PlanId] ?? PLANS.free;
}
