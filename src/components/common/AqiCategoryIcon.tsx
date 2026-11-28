import {
  AlertCircle,
  AlertTriangle,
  Flame,
  Info,
  OctagonAlert,
  ShieldCheck,
} from 'lucide-react';
import type { AqiCategoryMeta } from '../../shared/aqi';

export function AqiCategoryIcon({
  iconKey,
  className = 'h-4 w-4',
}: {
  iconKey: AqiCategoryMeta['iconKey'];
  className?: string;
}) {
  switch (iconKey) {
    case 'shield-check':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'info':
      return <Info className={className} aria-hidden="true" />;
    case 'alert-circle':
      return <AlertCircle className={className} aria-hidden="true" />;
    case 'alert-triangle':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'octagon-alert':
      return <OctagonAlert className={className} aria-hidden="true" />;
  }
}
