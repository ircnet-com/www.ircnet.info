import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class RemoveColorsService {
  transform(text: string | null): string | null {
    if (text == null) {
      return text;
    }

    return text
      // A decimal IRC color has at most two foreground and two background digits.
      .replace(/\x03(?:[0-9]{1,2}(?:,[0-9]{1,2})?)?/g, '')
      // Keep the existing behavior for hidden spans, including an unclosed span.
      .replace(/\x08[^\x08]*(?:\x08|$)/g, '')
      .replace(/[\x02\x07\x0f\x16\x1d\x1f]/g, '');
  }
}
