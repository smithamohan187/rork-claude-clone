import type { Metadata } from "next";
import { CreateBusinessView } from "@/components/business/CreateBusinessView";

export const metadata: Metadata = {
  title: "Create Business Profile",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Adds a business to the signed-in account (web version of app/create-business-profile.tsx).
export default function CreateBusinessProfilePage() {
  return <CreateBusinessView />;
}
