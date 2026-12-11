import {
  Brush,
  Cake,
  Camera,
  ClipboardList,
  Flower2,
  Landmark,
  Music,
  Shirt,
  Sparkles,
  UtensilsCrossed,
  Video,
} from "lucide-react";

// Same category names as LISTING_CATEGORIES in lib/listings.js
const ICONS = {
  Photography: Camera,
  Videography: Video,
  Venue: Landmark,
  Catering: UtensilsCrossed,
  "Florist & Styling": Flower2,
  "Wedding Planner": ClipboardList,
  "Hair & Makeup": Brush,
  "Music & Entertainment": Music,
  Attire: Shirt,
  "Cake & Desserts": Cake,
  Other: Sparkles,
};

function CategoryIcon({ name, size = 16 }) {
  const Icon = ICONS[name] || Sparkles;
  return <Icon size={size} aria-hidden="true" />;
}

export default CategoryIcon;
