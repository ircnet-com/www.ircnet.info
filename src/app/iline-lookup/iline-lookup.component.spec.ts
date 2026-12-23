import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideRouter} from '@angular/router';

import {AppSettings} from '../app.settings';
import {IlineLookupComponent} from './iline-lookup.component';

describe('IlineLookupComponent', () => {
  let component: IlineLookupComponent;
  let fixture: ComponentFixture<IlineLookupComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IlineLookupComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(IlineLookupComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(AppSettings.INFOBOT_API_URL + '/ipaddress').flush({address: '192.0.2.1'});
  });

  afterEach(() => {
    http.verify();
  });

  it('creates the component', () => {
    expect(component).toBeTruthy();
  });
});
