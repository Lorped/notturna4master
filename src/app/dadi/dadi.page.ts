import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FeedService, FeedItem } from '../feed.service';
import { HttpClient } from '@angular/common/http';
import { Subscription, finalize } from 'rxjs';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCol,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonRefresher,
  IonRefresherContent,
  IonRow,
  IonText,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular';

@Component({
  selector: 'app-dadi',
  templateUrl: './dadi.page.html',
  styleUrls: ['./dadi.page.scss'],
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonCol,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonRefresher,
    IonRefresherContent,
    IonRow,
    IonText,
    IonTitle,
    IonToolbar,
  ],
})
export class DadiPage implements OnInit {
  private readonly pageSize = 50;
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;

  tiridado = signal<FeedItem[]>([]);
  caricamento = signal(false);
  altriDisponibili = signal(false);
  tiroInCorso = signal(false);
  errore = signal('');

  feed = inject(FeedService);
  http = inject(HttpClient);


  ngOnInit() {
    this.loadDadi();
  }

  loadDadi(event?: RefresherCustomEvent) {
    this.request?.unsubscribe();
    this.loadPage(undefined, event);
  }

  handleRefresh(event: RefresherCustomEvent) {
    this.loadDadi(event);
  }

  caricaAltri() {
    const last = this.tiridado().at(-1);
    if (!last || !this.altriDisponibili() || this.caricamento()) {
      return;
    }
    this.loadPage(last.id);
  }

  private loadPage(before?: number, event?: RefresherCustomEvent) {
    this.caricamento.set(true);
    this.errore.set('');
    this.request = this.feed.getDadi(-1, this.pageSize, before).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.caricamento.set(false);
        if (event) {
          void event.target.complete();
        }
      }),
    ).subscribe({
      next: (items) => {
        this.tiridado.update((current) => before === undefined ? items : [...current, ...items]);
        this.altriDisponibili.set(items.length === this.pageSize);
      },
      error: (error: unknown) => {
        console.error('Errore nel caricamento del log:', error);
        this.errore.set('Impossibile caricare il log. Riprova.');
      },
    });
  }

  tiraildado() {
    if (this.tiroInCorso()) {
      return;
    }
    this.tiroInCorso.set(true);
    this.errore.set('');
    this.http
      .get('https://www.roma-by-night.it/ionicPHP/lanciadado.php?userid=0')
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.tiroInCorso.set(false)),
      )
      .subscribe({
        next: () => this.loadDadi(),
        error: (error: unknown) => {
          console.error('Errore nel lancio del dado:', error);
          this.errore.set('Impossibile lanciare il dado. Riprova.');
        },
      });
  }
}
