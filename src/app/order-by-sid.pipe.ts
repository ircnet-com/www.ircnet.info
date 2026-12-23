import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'orderBySID',
  standalone: true
})
export class OrderBySIDPipe implements PipeTransform {
  transform<T extends {sid?: string | null}>(items: readonly T[] | null | undefined): T[] {
    return [...(items ?? [])].sort((a, b) => {
      const first = a.sid || '';
      const second = b.sid || '';
      // Keep entries without a SID in backend order, after identified servers.
      if (!first || !second) {
        return Number(!first) - Number(!second);
      }
      const specialOrder = Number(first.startsWith('0PN')) - Number(second.startsWith('0PN'));
      return specialOrder || first.localeCompare(second);
    });
  }
}
