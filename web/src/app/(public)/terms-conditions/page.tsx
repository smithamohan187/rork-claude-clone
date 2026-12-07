import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/public/LegalPage";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "The terms of service for using TouchPoint.",
  robots: { index: true, follow: true },
};

// Wording copied word for word from the mobile app (app/terms-conditions.tsx).
const SECTIONS: LegalSection[] = [
  { heading: "1. Acceptance of Terms", body: "By downloading, installing, or using the TouchPoint mobile application (\"App\"), you agree to be bound by these Terms and Conditions (\"Terms\"). If you do not agree to these Terms, do not use the App." },
  { heading: "2. Description of Service", body: "TouchPoint is a loyalty and rewards platform that connects consumers with local businesses. Users can subscribe to businesses, earn points through purchases and referrals, and redeem rewards in the form of time-limited coupons." },
  { heading: "3. User Accounts", body: "You must register for an account to use certain features of the App. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You must provide accurate and complete information during registration and keep your account information up to date." },
  { heading: "4. Points and Rewards", body: "Points are earned through eligible activities as defined by each participating business. Points have no cash value and cannot be transferred, sold, or exchanged for currency. TouchPoint reserves the right to modify point values, expiration policies, and redemption rules at any time. Coupons generated upon redemption are valid for 30 minutes from the time of confirmation." },
  { heading: "5. Referral Programme", body: "Users may invite friends to join TouchPoint through the referral system. Referral points are credited only after the referred user completes their first qualifying purchase at the referring business. Abuse of the referral system, including creating multiple accounts, may result in account suspension." },
  { heading: "6. User Conduct", body: "You agree not to: (a) use the App for any unlawful purpose; (b) attempt to gain unauthorised access to other user accounts or our systems; (c) interfere with or disrupt the App's functionality; (d) submit false or misleading information; (e) use automated means to access or interact with the App." },
  { heading: "7. Business Listings", body: "TouchPoint does not guarantee the accuracy of business listings, promotions, or offers displayed in the App. Businesses are solely responsible for the content of their promotions and the fulfilment of their reward programmes." },
  { heading: "8. Intellectual Property", body: "All content, features, and functionality of the App, including but not limited to text, graphics, logos, and software, are owned by TouchPoint and are protected by intellectual property laws. You may not reproduce, distribute, or create derivative works without our prior written consent." },
  { heading: "9. Limitation of Liability", body: "TouchPoint is provided \"as is\" without warranties of any kind. We shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the App, including but not limited to loss of points, failed redemptions, or business closures." },
  { heading: "10. Termination", body: "We may suspend or terminate your account at any time for violation of these Terms or for any other reason at our sole discretion. Upon termination, all accumulated points and unused rewards will be forfeited." },
  { heading: "11. Changes to Terms", body: "We reserve the right to modify these Terms at any time. Changes will be effective upon posting to the App. Your continued use of the App after changes constitutes acceptance of the updated Terms." },
  { heading: "12. Contact", body: "If you have questions about these Terms, please contact us at legal@touchpoint.app or through the Help & Support section of the App." },
];

// Public terms & conditions page, no sign-in needed.
export default function TermsConditionsPage() {
  return <LegalPage title="Terms & Conditions" lastUpdated="January 1, 2025" sections={SECTIONS} />;
}
