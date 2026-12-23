import {ComponentFixture, fakeAsync, TestBed, tick} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';

import {AppSettings} from '../app.settings';
import {ChannelListComponent} from './channel-list.component';

describe('ChannelListComponent', () => {
  let fixture: ComponentFixture<ChannelListComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChannelListComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(ChannelListComponent);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('creates the table and loads the first page', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    const request = http.expectOne(AppSettings.CLIS_URL);
    expect(request.request.method).toBe('POST');
    request.flush({draw: 1, recordsTotal: 0, recordsFiltered: 0, data: []});
    tick();
    expect(fixture.componentInstance).toBeTruthy();
    fixture.destroy();
    tick();
  }));
});
