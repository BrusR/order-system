import { OrderStatus, STATUS_SEQUENCE } from '../types';

export function getNextStatus(current: OrderStatus): OrderStatus | null {
  const currentIndex = STATUS_SEQUENCE.indexOf(current);
  if (currentIndex === -1 || currentIndex === STATUS_SEQUENCE.length - 1) {
    return null;
  }
  return STATUS_SEQUENCE[currentIndex + 1];
}

export function canAdvance(current: OrderStatus): boolean {
  return getNextStatus(current) !== null;
}
