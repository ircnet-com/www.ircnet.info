import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {NgForm} from '@angular/forms';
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
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(IlineLookupComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  it('creates the component', () => {
    http.expectOne(AppSettings.INFOBOT_API_URL + '/ipaddress').flush({address: '192.0.2.1'});
    expect(component.ilineForm.address).toBe('192.0.2.1');
  });
  it('does not overwrite typed input when automatic IP detection is pending', () => {
    const prefill = http.expectOne(AppSettings.INFOBOT_API_URL + '/ipaddress');
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.value = '2001:db8::1';
    input.dispatchEvent(new Event('input'));
    expect(prefill.cancelled).toBeTrue();
    expect(component.ilineForm.address).toBe('2001:db8::1');
  });

  it('keeps the form usable if automatic IP detection fails', () => {
    http.expectOne(AppSettings.INFOBOT_API_URL + '/ipaddress').flush(null, {
      status: 500, statusText: 'Error'
    });
    expect(component.errorMessage).toBeUndefined();
    expect(component.ilineForm.address).toBe('');
  });

  it('encodes the address as a single parameter and resets errors and stale responses', () => {
    http.expectOne(AppSettings.INFOBOT_API_URL + '/ipaddress').flush({address: '192.0.2.1'});
    const form = {valid: true} as NgForm;
    const url = AppSettings.INFOBOT_API_URL + '/i-line';

    component.onSubmit(form);
    const first = http.expectOne(req => req.url === url);
    first.flush({ipAddress: '192.0.2.1', hostname: 'example.net', response: []});
    expect(component.response?.ipAddress).toBe('192.0.2.1');

    // Encoding must not let pasted ampersands or fragments add query parameters.
    component.ilineForm.address = ' 2001:db8::1&extra=1#fragment ';
    component.onSubmit(form);
    expect(component.response).toBeUndefined();
    const failed = http.expectOne(req => req.url === url);
    expect(failed.request.params.keys()).toEqual(['q']);
    expect(failed.request.params.get('q')).toBe('2001:db8::1&extra=1#fragment');
    expect(failed.request.urlWithParams).toContain('%26extra');
    expect(failed.request.urlWithParams).toContain('%23fragment');
    failed.flush(null, {status: 500, statusText: 'Error'});
    expect(component.errorMessage).toBe('Connection error. Please try again.');
    expect(component.loading).toBeFalse();

    component.ilineForm.address = '2001:db8::1';
    component.onSubmit(form);
    expect(component.errorMessage).toBeUndefined();
    http.expectOne(req => req.url === url && req.params.get('q') === '2001:db8::1')
      .flush({ipAddress: '2001:db8::1', hostname: '2001:db8::1', response: []});
    expect(component.response?.ipAddress).toBe('2001:db8::1');
  });

  it('cancels a lookup when leaving the page', () => {
    const prefill = http.expectOne(AppSettings.INFOBOT_API_URL + '/ipaddress');
    component.ilineForm.address = '192.0.2.1';
    component.onSubmit({valid: true} as NgForm);
    expect(prefill.cancelled).toBeTrue();
    const request = http.expectOne(req => req.url === AppSettings.INFOBOT_API_URL + '/i-line');
    fixture.destroy();
    expect(request.cancelled).toBeTrue();
  });

});
