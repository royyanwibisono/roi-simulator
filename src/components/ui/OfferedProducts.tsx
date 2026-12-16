import { useStore } from '../../store/useStore';
import { PRODUCT_SEGMENTS } from '../../utils/constants';
import { offeredCounts } from '../../utils/calculations';

const TONE: Record<string, string> = {
  vehicle: 'chip-blue',
  heavy: 'chip-gold',
  person: 'chip-teal'
};

interface OfferedProductsProps {
  label?: string;
  className?: string;
}

/** Read-only summary of the GPS products selected as the current offer. */
export function OfferedProducts({ label = 'Produk yang ditawarkan', className = '' }: OfferedProductsProps) {
  const store = useStore();
  const oc = offeredCounts(store);
  const qtyFor = (id: string): number => (id === 'vehicle' ? oc.vehicle : id === 'heavy' ? oc.heavy : oc.person);

  const items = PRODUCT_SEGMENTS.filter((seg) => store.offer[seg.id].enabled);

  return (
    <div className={`flex flex-wrap items-center gap-1.5 text-2xs text-ink-muted ${className}`}>
      <span className="font-semibold">{label}:</span>
      {items.length === 0 ? (
        <span className="chip chip-gray">Belum ada produk dipilih</span>
      ) : (
        items.map((seg) => (
          <span key={seg.id} className={`chip ${TONE[seg.id] ?? 'chip-gray'}`}>
            {seg.l} · {qtyFor(seg.id)} {seg.unitLabel}
          </span>
        ))
      )}
    </div>
  );
}
