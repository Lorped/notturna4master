import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { PersonaggioPage, User } from './personaggio.page';

describe('PersonaggioPage', () => {
  let component: PersonaggioPage;
  let fixture: ComponentFixture<PersonaggioPage>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideIonicAngular(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: '42' } } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PersonaggioPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    http.expectOne('https://www.roma-by-night.it/ionicPHP/getlegami.php?id=42')
      .flush({ target: [], domitor: [] });
    http.expectOne('https://www.roma-by-night.it/ionicPHP/getuser.php?id=42')
      .flush({
        utente: { ...new User(), idutente: 42 },
        skill: [],
        otherskill: [],
        discipline: [],
        background: [],
        alleati: [],
        contatti: [],
      });
  });

  afterEach(() => {
    http.verify();
  });

  it('loads and displays taumaturgie, necromanzie and rituali from the response object', () => {
    const data = {
      taum: [{ idtaum: 1, nometaum: 'Via del sangue', livello: 2, focus: 0, poteri: [] }],
      necro: [{ idnecro: 2, nomenecro: 'Via delle ossa', livello: 1, focus: 0, poteri: [] }],
      rituali: [{ idrituale: 3, nomerituale: 'Rituale', livello: 1 }],
    };

    http.expectOne('https://www.roma-by-night.it/ionicPHP/listtaum.php?id=42').flush(data);
    fixture.detectChanges();

    expect(component.userskill().taum).toEqual(data.taum);
    expect(component.userskill().necro).toEqual(data.necro);
    expect(component.userskill().rituali).toEqual(data.rituali);
    expect(fixture.nativeElement.textContent).toContain('Via del sangue');
    expect(fixture.nativeElement.textContent).toContain('Via delle ossa');
    expect(fixture.nativeElement.textContent).toContain('Rituale');
  });

  it('reports an error when the powers request fails', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    http.expectOne('https://www.roma-by-night.it/ionicPHP/listtaum.php?id=42')
      .flush('Errore', { status: 500, statusText: 'Server Error' });

    expect(log).toHaveBeenCalledWith(
      'Errore nel caricamento di taumaturgie e necromanzie:',
      expect.objectContaining({ status: 500 }),
    );
    expect(component.userskill().taum).toEqual([]);
    log.mockRestore();
  });
});
