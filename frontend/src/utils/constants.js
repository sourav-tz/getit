export const SKILLS = [
  { value: 'plumbing',         label: 'Plumber',          icon: 'Wrench' },
  { value: 'electrical',       label: 'Electrician',      icon: 'Zap' },
  { value: 'carpentry',        label: 'Carpenter',        icon: 'Hammer' },
  { value: 'painting',         label: 'Painter',          icon: 'Paintbrush' },
  { value: 'cooking',          label: 'Cook',             icon: 'ChefHat' },
  { value: 'driving',          label: 'Driver',           icon: 'Car' },
  { value: 'cleaning',         label: 'Cleaner / Maid',   icon: 'Sparkles' },
  { value: 'gardening',        label: 'Gardener',         icon: 'Leaf' },
  { value: 'ac_repair',        label: 'AC Repair',        icon: 'Wind' },
  { value: 'appliance_repair', label: 'Appliance Repair', icon: 'Plug' },
  { value: 'masonry',          label: 'Mason',            icon: 'Building2' },
  { value: 'welding',          label: 'Welder',           icon: 'Flame' },
  { value: 'security',         label: 'Security Guard',   icon: 'Shield' },
  { value: 'delivery',         label: 'Delivery',         icon: 'Package' },
  { value: 'childcare',        label: 'Childcare',        icon: 'Baby' },
  { value: 'eldercare',        label: 'Elder Care',       icon: 'HeartHandshake' },
  { value: 'tailoring',        label: 'Tailor',           icon: 'Scissors' },
  { value: 'beauty',           label: 'Beauty / Salon',   icon: 'Sparkles' },
  { value: 'pest_control',     label: 'Pest Control',     icon: 'Bug' },
  { value: 'moving',           label: 'Moving Help',      icon: 'Truck' },
];

export const AVAILABILITY_LABELS = {
  immediate: { label: 'Available Now', color: 'bg-green-100 text-green-700',  dot: 'bg-green-500' },
  today:     { label: 'Today',         color: 'bg-blue-100 text-blue-700',    dot: 'bg-blue-500' },
  tomorrow:  { label: 'Tomorrow',      color: 'bg-yellow-100 text-yellow-700',dot: 'bg-yellow-500' },
  busy:      { label: 'Busy',          color: 'bg-red-100 text-red-700',      dot: 'bg-red-500' },
};

export const JOB_STATUS_LABELS = {
  pending:     { label: 'Pending',     color: 'bg-yellow-100 text-yellow-700' },
  accepted:    { label: 'Accepted',    color: 'bg-blue-100 text-blue-700' },
  declined:    { label: 'Declined',    color: 'bg-red-100 text-red-700' },
  in_progress: { label: 'In Progress', color: 'bg-purple-100 text-purple-700' },
  completed:   { label: 'Completed',   color: 'bg-green-100 text-green-700' },
  cancelled:   { label: 'Cancelled',   color: 'bg-gray-100 text-gray-600' },
  no_show:     { label: 'No-show',     color: 'bg-red-100 text-red-700' },
};

export const REVIEW_TAGS = [
  { value: 'punctual',     label: 'Punctual' },
  { value: 'skilled',      label: 'Skilled' },
  { value: 'fair_price',   label: 'Fair Price' },
  { value: 'professional', label: 'Professional' },
  { value: 'friendly',     label: 'Friendly' },
  { value: 'clean_work',   label: 'Clean Work' },
  { value: 'responsive',   label: 'Responsive' },
  { value: 'honest',       label: 'Honest' },
  { value: 'experienced',  label: 'Experienced' },
  { value: 'recommended',  label: 'Recommended' },
];

export const getSkill = (value) =>
  SKILLS.find((s) => s.value === value) || { value, label: value, icon: 'Wrench' };
