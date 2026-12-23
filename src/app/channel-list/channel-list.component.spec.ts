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
  it('renders IRC text literally, including markup and a missing topic', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    const name = '#<b data-irc="name">channel</b>&';
    const topic = '<b data-irc="topic">topic</b> &lt;';
    http.expectOne(AppSettings.CLIS_URL).flush({
      draw: 1, recordsTotal: 2, recordsFiltered: 2,
      data: [
        {name, userCount: 10, topic},
        {name: '#empty', userCount: 2, topic: null}
      ]
    });
    tick();

    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows[0].cells[0].textContent).toBe(name);
    expect(rows[0].cells[2].textContent).toBe(topic);
    expect(rows[1].cells[2].textContent).toBe('');
    expect(fixture.nativeElement.querySelector('[data-irc]')).toBeNull();

    fixture.destroy();
    tick();
  }));

});
