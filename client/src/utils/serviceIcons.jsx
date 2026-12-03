import {
  Globe, Palette, Smartphone, Megaphone, Search, Code, Wrench, BarChart3, Shield, Cloud,
} from "lucide-react";

// The "icon" saved on a service (see seed.js) -> the picture shown on the cards
const ICONS = {
  globe: Globe,
  palette: Palette,
  smartphone: Smartphone,
  megaphone: Megaphone,
  search: Search,
  code: Code,
  wrench: Wrench,
  chart: BarChart3,
  shield: Shield,
  cloud: Cloud,
};

export function ServiceIcon({ name, size = 25 }) {
  const Icon = ICONS[name] || Wrench;
  return <Icon size={size} />;
}

// Where "Request This Service" goes. Logged-out visitors are sent to login by the route guard
// and returned here afterwards, with the service already selected.
export const requestPath = (service) =>
  `/requests?service=${encodeURIComponent(service.slug || service.name)}`;
