import {
  Wrench, Zap, Hammer, Paintbrush, ChefHat, Car, Sparkles, Leaf,
  Wind, Plug, Building2, Flame, Shield, Package, Baby, HeartHandshake,
  Scissors, Bug, Truck,
} from 'lucide-react';

const MAP = {
  Wrench, Zap, Hammer, Paintbrush, ChefHat, Car, Sparkles, Leaf,
  Wind, Plug, Building2, Flame, Shield, Package, Baby, HeartHandshake,
  Scissors, Bug, Truck,
};

export default function SkillIcon({ name, size = 20, className = '' }) {
  const Icon = MAP[name] || Wrench;
  return <Icon size={size} className={className} />;
}
