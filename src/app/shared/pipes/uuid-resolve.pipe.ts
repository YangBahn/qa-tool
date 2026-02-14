import { Pipe, PipeTransform } from '@angular/core';
import {
  CONTRACT_LEVEL_MAP,
  DIVISION_MAP,
  CUSTOMER_STATUS_MAP,
  resolveUuid,
} from '../../core/services/config.service';

const MAP_REGISTRY: Record<string, Record<string, string>> = {
  contractLevel: CONTRACT_LEVEL_MAP,
  division: DIVISION_MAP,
  customerStatus: CUSTOMER_STATUS_MAP,
};

@Pipe({ name: 'uuidResolve', standalone: true })
export class UuidResolvePipe implements PipeTransform {
  transform(value: string | undefined | null, mapName: string): string {
    const map = MAP_REGISTRY[mapName];
    if (!map) return value || '';
    return resolveUuid(map, value);
  }
}
