import {ComponentFixture, fakeAsync, TestBed, tick} from '@angular/core/testing';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';

import {AppSettings} from '../app.settings';
import {ChannelListComponent} from './channel-list.component';

describe('ChannelListComponent', () => {
  let fixture: ComponentFixture<ChannelListComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChannelListComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()]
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

  it('distinguishes a 503 from an empty list and supports manual recovery', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    const first = http.expectOne(AppSettings.CLIS_URL);
    first.flush({}, {status: 503, statusText: 'Service Unavailable'});
    tick(10000);
    http.expectNone(AppSettings.CLIS_URL);
    fixture.detectChanges();
    const alert = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('temporarily unavailable');
    expect(fixture.nativeElement.querySelector('.table-responsive').hidden).toBeTrue();

    alert.querySelector('button').click();
    tick();
    const retry = http.expectOne(AppSettings.CLIS_URL);
    retry.flush({
      draw: retry.request.body.draw, recordsTotal: 0, recordsFiltered: 0, data: []
    });
    tick();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('.table-responsive').hidden).toBeFalse();
    fixture.destroy();
    tick();
  }));

  it('debounces pasted input, cancels obsolete draws and keeps backend counts and topics', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    const first = http.expectOne(AppSettings.CLIS_URL);
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.value = 'first';
    input.dispatchEvent(new Event('input'));
    tick(150);
    input.value = 'second';
    input.dispatchEvent(new Event('input'));
    tick(299);
    http.expectNone(AppSettings.CLIS_URL);
    tick(1);
    expect(first.cancelled).toBeTrue();

    const next = http.expectOne(AppSettings.CLIS_URL);
    expect(next.request.body.search.value).toBe('second');
    expect(next.request.body.start).toBe(0);
    next.flush({
      draw: next.request.body.draw, recordsTotal: 100, recordsFiltered: 1,
      data: [{name: '#second', userCount: 1, topic: 'Restored topic'}]
    });
    tick();
    fixture.detectChanges();
    const page = fixture.nativeElement.querySelector('.dt-info').textContent;
    expect(page).toContain('100');
    expect(fixture.nativeElement.querySelector('tbody tr').textContent).toContain('Restored topic');

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    select.value = 'Topic';
    select.dispatchEvent(new Event('change'));
    tick(300);
    const topicRequest = http.expectOne(AppSettings.CLIS_URL);
    expect(topicRequest.request.body.search.value).toBe('');
    expect(topicRequest.request.body.columns[0].search.value).toBe('');
    expect(topicRequest.request.body.columns[2].search.value).toBe('second');

    fixture.destroy();
    tick();
    expect(topicRequest.cancelled).toBeTrue();
  }));

  it('times out a stalled request without starting an endless retry loop', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    const stalled = http.expectOne(AppSettings.CLIS_URL);
    tick(5000);
    expect(stalled.cancelled).toBeTrue();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Connection error');
    tick(10000);
    http.expectNone(AppSettings.CLIS_URL);
    fixture.destroy();
    tick();
  }));

});
