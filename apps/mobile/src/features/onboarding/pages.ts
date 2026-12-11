import { BookOpen, Headphones, Library, Sunrise, type LucideIcon } from 'lucide-react-native';

export const WELCOME_PAGES: readonly {
  key: 'read' | 'understand' | 'devotionals' | 'listen';
  icon: LucideIcon;
}[] = [
  { key: 'read', icon: BookOpen },
  { key: 'understand', icon: Library },
  { key: 'devotionals', icon: Sunrise },
  { key: 'listen', icon: Headphones },
];
