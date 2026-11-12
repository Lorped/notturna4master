import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';




export class FeedItem {
  id = 0;
  pg = '';
  data = '';
  ora = '';
  testo = '';
}

function isFeedItem(value: unknown): value is FeedItem {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'number' && Number.isSafeInteger(value.id) && value.id > 0
    && 'pg' in value && typeof value.pg === 'string'
    && 'data' in value && typeof value.data === 'string'
    && 'ora' in value && typeof value.ora === 'string'
    && 'testo' in value && typeof value.testo === 'string';
}


@Injectable({
  providedIn: 'root'
})
export class FeedService {
  private readonly http = inject(HttpClient);

  public getDadi(userid: number, limit: number, before?: number) {
    const params: Record<string, number> = { userid, limit };
    if (before !== undefined) {
      params['before'] = before;
    }
    return this.http.get<unknown>('https://www.roma-by-night.it/ionicPHP/dadi.php', { params }).pipe(
      map((response) => {
        if (!Array.isArray(response) || response.length > limit || !response.every(isFeedItem)
          || response.some((item, index) =>
            (before !== undefined && item.id >= before)
            || (index > 0 && item.id >= response[index - 1].id))) {
          throw new Error('Risposta del log non valida');
        }
        return response;
      }),
    );
  }
}
