import React from 'react';
import {
  BookOpen,
  Briefcase,
  Compass,
  Heart,
  Home,
  Moon,
  Sparkles,
  Star,
  Target,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';

export const CATEGORY_ICON_KEYS = [
  'heart',
  'briefcase',
  'moon',
  'users',
  'wallet',
  'book',
  'compass',
  'home',
  'star',
  'target',
  'zap',
  'sparkles',
] as const;

export function CategoryIcon({
  name,
  className = 'w-4 h-4',
  style,
}: {
  name: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  switch (name) {
    case 'heart':
      return <Heart className={className} style={style} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={className} style={style} aria-hidden="true" />;
    case 'moon':
      return <Moon className={className} style={style} aria-hidden="true" />;
    case 'users':
      return <Users className={className} style={style} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={className} style={style} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={className} style={style} aria-hidden="true" />;
    case 'home':
      return <Home className={className} style={style} aria-hidden="true" />;
    case 'star':
      return <Star className={className} style={style} aria-hidden="true" />;
    case 'target':
      return <Target className={className} style={style} aria-hidden="true" />;
    case 'zap':
      return <Zap className={className} style={style} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} style={style} aria-hidden="true" />;
    default:
      return <Compass className={className} style={style} aria-hidden="true" />;
  }
}
