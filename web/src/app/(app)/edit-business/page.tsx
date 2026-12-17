import type { Metadata } from "next";
import { BusinessProfileForm } from "@/components/business/BusinessProfileForm";

export const metadata: Metadata = {
  title: "Edit Business",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Edit the business's details, photo and opening hours (web version of app/edit-business.tsx).
export default function EditBusinessPage() {
  return <BusinessProfileForm mode="edit" />;
}
