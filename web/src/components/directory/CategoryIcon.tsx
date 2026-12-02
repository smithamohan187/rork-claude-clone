import {
  Car,
  Dumbbell,
  Drama,
  GraduationCap,
  House,
  Plane,
  Scissors,
  ShoppingBag,
  Stethoscope,
  Tag,
  Utensils,
  type LucideIcon,
} from "lucide-react";

// The app stores category icons as MaterialCommunityIcons names. The website uses Lucide, so
// the known names are matched to the closest Lucide icon; anything else gets a plain tag.
const ICONS: Record<string, LucideIcon> = {
  "food-fork-drink": Utensils,
  dumbbell: Dumbbell,
  shopping: ShoppingBag,
  "scissors-cutting": Scissors,
  theater: Drama,
  school: GraduationCap,
  airplane: Plane,
  "hospital-box": Stethoscope,
  car: Car,
  home: House,
};

// Small icon for a category chip or pill.
export function CategoryIcon({ name, size = 16 }: { name: string | null; size?: number }) {
  const Icon = (name && ICONS[name]) || Tag;
  return <Icon aria-hidden size={size} />;
}
