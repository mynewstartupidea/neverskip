import { Purchases, LOG_LEVEL } from "@revenuecat/purchases-capacitor";
import { Capacitor } from "@capacitor/core";

export interface OfferingPrices {
  monthly: string;
  yearly: string;
}

const RC_API_KEY_IOS = "appl_rmuEFDDHTBzeucjuvcVZtWicWkK";

export async function initBilling(userId: string | null): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Purchases.setLogLevel({ level: LOG_LEVEL.ERROR });
    await Purchases.configure({ apiKey: RC_API_KEY_IOS });
    if (userId) {
      await Purchases.logIn({ appUserID: userId });
    }
  } catch (e) {
    console.error("Billing init failed:", e);
  }
}

export async function getOfferingPrices(): Promise<OfferingPrices | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current) return null;
    return {
      monthly: current.monthly?.product.priceString ?? "$8.99",
      yearly:  current.annual?.product.priceString  ?? "$48.99",
    };
  } catch {
    return null;
  }
}

export async function checkPremiumStatus(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const { customerInfo } = await Purchases.getCustomerInfo();
    return customerInfo.activeSubscriptions.length > 0;
  } catch {
    return false;
  }
}

export async function purchaseSubscription(plan: "monthly" | "yearly"): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current) throw new Error("No offerings available");

    const pkg = plan === "yearly"
      ? current.annual
      : current.monthly;

    if (!pkg) throw new Error(`No ${plan} package found`);

    const { customerInfo } = await Purchases.purchasePackage({ aPackage: pkg });
    return customerInfo.activeSubscriptions.length > 0;
  } catch (e: unknown) {
    // User cancelled — not an error
    if (e instanceof Error && /cancel/i.test(e.message)) return false;
    console.error("Purchase failed:", e);
    return false;
  }
}

export async function restorePurchases(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const { customerInfo } = await Purchases.restorePurchases();
    return customerInfo.activeSubscriptions.length > 0;
  } catch {
    return false;
  }
}
