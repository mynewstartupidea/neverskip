import type { Metadata } from "next";
import NetGuardExperience from "./NetGuardExperience";

export const metadata: Metadata = {
  title: "NetGuard — Invisible Bird Netting for Balconies & Windows",
  description:
    "NetGuard keeps pigeons and birds off your balcony and windows with nearly-invisible, weatherproof netting. Professionally fitted, guaranteed to work.",
};

export default function NetGuardPage() {
  return <NetGuardExperience />;
}
