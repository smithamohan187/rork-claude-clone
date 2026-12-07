import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/public/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How TouchPoint collects, uses and protects your personal data.",
  robots: { index: true, follow: true },
};

// Wording copied word for word from the mobile app (app/privacy-policy.tsx).
const SECTIONS: LegalSection[] = [
  { heading: "1. Introduction", body: "TouchPoint (\"we\", \"our\", \"us\") respects your privacy and is committed to protecting your personal data. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application." },
  { heading: "2. Information We Collect", body: "We collect information you provide directly, including: name, email address, phone number, date of birth, gender, profile photo, and interest preferences. We also collect usage data such as points earned, businesses subscribed to, redemption history, referral activity, and app interaction patterns." },
  { heading: "3. How We Use Your Information", body: "We use your information to: (a) provide and maintain the App's features; (b) process point earning, redemptions, and rewards; (c) facilitate referral programmes; (d) personalise your experience and recommend businesses; (e) communicate with you about your account and offers; (f) improve and optimise the App; (g) detect and prevent fraud or abuse." },
  { heading: "4. Sharing Your Information", body: "We may share your information with: participating businesses (limited profile data for loyalty and reward purposes), service providers who assist in operating the App, and as required by law. We do not sell your personal data to third parties." },
  { heading: "5. Data Retention", body: "We retain your personal data for as long as your account is active or as needed to provide services. If you delete your account, we will remove your personal data within 30 days, except where retention is required by law." },
  { heading: "6. Data Security", body: "We implement appropriate technical and organisational measures to protect your personal data against unauthorised access, alteration, disclosure, or destruction. However, no method of electronic transmission or storage is 100% secure." },
  { heading: "7. Your Rights", body: "You have the right to: access your personal data, correct inaccurate data, request deletion of your data, restrict or object to processing, request data portability, and withdraw consent at any time. You can exercise these rights through the Privacy & Security settings in the App or by contacting us directly." },
  { heading: "8. Cookies and Tracking", body: "The App may use analytics tools to collect usage data for the purpose of improving performance and user experience. You can control tracking preferences through the Personalised Recommendations toggle in your Privacy settings." },
  { heading: "9. Children's Privacy", body: "The App is not intended for use by individuals under the age of 16. We do not knowingly collect personal data from children. If we become aware that we have collected data from a child, we will take steps to delete it promptly." },
  { heading: "10. Changes to This Policy", body: "We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the updated policy in the App. Your continued use of the App after changes constitutes acceptance of the updated policy." },
  { heading: "11. Contact Us", body: "If you have questions or concerns about this Privacy Policy, please contact our Data Protection Officer at privacy@touchpoint.app or through the Help & Support section of the App." },
];

// Public privacy policy page, no sign-in needed.
export default function PrivacyPolicyPage() {
  return <LegalPage title="Privacy Policy" lastUpdated="January 1, 2025" sections={SECTIONS} />;
}
