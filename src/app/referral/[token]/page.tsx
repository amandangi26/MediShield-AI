import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import ReferralGate from "@/components/ReferralGate";

export const metadata: Metadata = {
  title: "Patient Referral — MediShield AI",
  robots: { index: false, follow: false },
};

/**
 * Public route. The server renders only the consent gate: no patient data is
 * fetched or sent to the browser until /api/referrals/verify accepts the Aadhaar.
 */
export default async function ReferralPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <>
      <Navbar />
      <ReferralGate token={token} />
    </>
  );
}
