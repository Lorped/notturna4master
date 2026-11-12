import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { DadiPage } from './dadi.page';

describe('DadiPage', () => {
  let component: DadiPage;
  let fixture: ComponentFixture<DadiPage>;
  let http: HttpTestingController;

  const items = (start: number, count: number) => Array.from({ length: count }, (_, index) => ({
    id: start - index,
    pg: 'Narratore',
    data: '01/01/2026',
    ora: '12:00',
    testo: `Messaggio ${start - index}`,
  }));

  function expectPage(before?: number) {
    return http.expectOne((request) =>
      request.url === 'https://www.roma-by-night.it/ionicPHP/dadi.php'
      && request.params.get('userid') === '-1'
      && request.params.get('limit') === '50'
      && request.params.get('before') === (before === undefined ? null : String(before)),
    );
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideIonicAngular(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DadiPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  it('loads older entries by cursor and stops at the last page', () => {
    expectPage().flush(items(100, 50));
    expect(component.altriDisponibili()).toBe(true);

    component.caricaAltri();
    component.caricaAltri();
    const request = expectPage(51);
    request.flush(items(50, 2));
    expect(component.tiridado()).toHaveLength(52);
    expect(component.tiridado().at(-1)?.id).toBe(49);
    expect(component.altriDisponibili()).toBe(false);
  });

  it('completes refresh only after the response and cancels an older page request', () => {
    expectPage().flush(items(100, 50));
    component.caricaAltri();
    const older = expectPage(51);
    const complete = vi.fn().mockResolvedValue(undefined);
    fixture.debugElement.query(By.css('ion-refresher'))
      .triggerEventHandler('ionRefresh', { target: { complete } });

    expect(older.cancelled).toBe(true);
    expect(complete).not.toHaveBeenCalled();
    expectPage().flush(items(102, 2));
    expect(complete).toHaveBeenCalledOnce();
    expect(component.tiridado().map((item) => item.id)).toEqual([102, 101]);
  });

  it('completes refresh and reports errors without losing the existing log', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expectPage().flush(items(5, 1));
    const complete = vi.fn().mockResolvedValue(undefined);
    fixture.debugElement.query(By.css('ion-refresher'))
      .triggerEventHandler('ionRefresh', { target: { complete } });
    expectPage().flush('Errore', { status: 500, statusText: 'Server Error' });

    expect(complete).toHaveBeenCalledOnce();
    expect(component.caricamento()).toBe(false);
    expect(component.errore()).toContain('Impossibile caricare');
    expect(component.tiridado()).toHaveLength(1);
  });

  it('rejects a response without pagination IDs', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expectPage().flush([{ pg: 'Narratore', data: '01/01/2026', ora: '12:00', testo: 'Messaggio' }]);

    expect(component.errore()).toContain('Impossibile caricare');
    expect(component.tiridado()).toEqual([]);
  });

  it('refreshes after a dice roll and prevents duplicate rolls', () => {
    expectPage().flush([]);
    component.tiraildado();
    component.tiraildado();
    http.expectOne('https://www.roma-by-night.it/ionicPHP/lanciadado.php?userid=0').flush({ tiro: 3 });
    expectPage().flush(items(1, 1));
    expect(component.tiroInCorso()).toBe(false);
    expect(component.tiridado()).toHaveLength(1);
  });
});
