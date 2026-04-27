import type { StatusKey } from '../lib/types';
import { useTranslation } from '../hooks/useTranslation';
import { cn } from '../lib/utils';

interface StatusButtonProps {
  status: StatusKey;
  selectedStatus: StatusKey | '';
  onClick: (status: StatusKey) => void;
}

const STATUS_CONFIG: Record<StatusKey, { color: string; labelKey: string; subKey: string }> = {
  critical:   { color: '#EF4444', labelKey: 'statusCritical',   subKey: 'statusCriticalSub'   },
  damaged:    { color: '#F97316', labelKey: 'statusDamaged',    subKey: 'statusDamagedSub'    },
  acceptable: { color: '#EAB308', labelKey: 'statusAcceptable', subKey: 'statusAcceptableSub' },
  good:       { color: '#22C55E', labelKey: 'statusGood',       subKey: 'statusGoodSub'       },
  excellent:  { color: '#3B82F6', labelKey: 'statusExcellent',  subKey: 'statusExcellentSub'  },
};

export function StatusButton({ status, selectedStatus, onClick }: StatusButtonProps) {
  const { t } = useTranslation();
  const cfg = STATUS_CONFIG[status];
  const isSelected = selectedStatus === status;

  return (
    <button
      type="button"
      className={cn(`status-btn status-${status}`, isSelected && 'selected')}
      onClick={() => onClick(status)}
      style={{ '--clr': cfg.color } as React.CSSProperties}
    >
      <span className="status-indicator"></span>
      <span className="status-label">{t(cfg.labelKey as any)}</span>
      <span className="status-sublabel">{t(cfg.subKey as any)}</span>
    </button>
  );
}
