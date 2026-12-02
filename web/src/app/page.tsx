import { BackgroundScreen } from "@/components/BackgroundScreen";
import { Onboarding } from "@/components/onboarding/Onboarding";

// Public home page — web version of app/index.tsx (role select + intro slides).
export default function Home() {
  return (
    <BackgroundScreen variant="home">
      <Onboarding />
    </BackgroundScreen>
  );
}
