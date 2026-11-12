import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { HomePage } from './home.page';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.spyOn(HomePage.prototype, 'initialstuff').mockResolvedValue();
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
    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    http.expectOne('https://www.roma-by-night.it/ionicPHP/utenti.php').flush([]);
    http.expectOne('https://www.roma-by-night.it/Notturna2/wsPHP/getregistra.php').flush({ clan: [] });
    http.expectOne('https://www.roma-by-night.it/Notturna2/wsPHP/getlistcronache.php').flush([]);
    component.pgscelto.set(1);
    component.fdv.set(2);
    component.fdvmax.set(5);
    component.pscorrenti.set(3);
    component.maxps.set(5);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  it('blocks both PS and FDV changes until the request succeeds', () => {
    component.changefdv(1);
    const request = http.expectOne('https://www.roma-by-night.it/ionicPHP/changefdv-master.php?id=1&change=1');
    component.changefdv(1);
    component.changeps(-1);
    http.expectNone('https://www.roma-by-night.it/ionicPHP/changeps-master.php?id=1&change=-1');
    fixture.detectChanges();

    const buttons = Array.from(fixture.nativeElement.querySelectorAll('ion-button') as NodeListOf<HTMLIonButtonElement>)
      .filter((button) => /^(FDV|PS) [+-]1$/.test(button.textContent?.trim() ?? ''));
    expect(buttons).toHaveLength(4);
    expect(buttons.every((button) => button.disabled)).toBe(true);
    expect(component.fdv()).toBe(2);

    request.flush('OK');
    fixture.detectChanges();
    expect(component.fdv()).toBe(3);
    expect(component.modificaInCorso()).toBe(false);
    expect(buttons.every((button) => !button.disabled)).toBe(true);

    component.changeps(-1);
    http.expectOne('https://www.roma-by-night.it/ionicPHP/changeps-master.php?id=1&change=-1').flush('OK');
    expect(component.pscorrenti()).toBe(2);
  });

  it('unblocks changes without updating the value when a request fails', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    component.changeps(1);
    http.expectOne('https://www.roma-by-night.it/ionicPHP/changeps-master.php?id=1&change=1')
      .flush('Errore', { status: 500, statusText: 'Server Error' });

    expect(component.modificaInCorso()).toBe(false);
    expect(component.pscorrenti()).toBe(3);
    expect(log).toHaveBeenCalled();
    component.changefdv(-1);
    http.expectOne('https://www.roma-by-night.it/ionicPHP/changefdv-master.php?id=1&change=-1').flush('OK');
  });

  it('does not apply an old character response to the new selection', () => {
    component.checkfdv_ps();
    const previousRead = http.expectOne('https://www.roma-by-night.it/ionicPHP/getfdv.php?id=1');
    component.changefdv(1);
    const previousChange = http.expectOne('https://www.roma-by-night.it/ionicPHP/changefdv-master.php?id=1&change=1');

    component.pgscelto.set(2);
    component.checkfdv_ps();
    http.expectOne('https://www.roma-by-night.it/ionicPHP/getfdv.php?id=2')
      .flush({ fdv: 4, fdvmax: 6, PScorrenti: 1, maxps: 5 });
    previousRead.flush({ fdv: 2, fdvmax: 5, PScorrenti: 3, maxps: 5 });
    previousChange.flush('OK');

    expect(component.fdv()).toBe(4);
    expect(component.pscorrenti()).toBe(1);
    expect(component.modificaInCorso()).toBe(false);
  });
});
