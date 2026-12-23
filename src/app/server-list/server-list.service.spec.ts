import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';

import {AppSettings} from '../app.settings';
import {ServerListService} from './server-list.service';
import {ServerList, ServerEntry} from './server-list';

describe('ServerListService SID filtering', () => {
  const mapTime = '2026-09-12T10:15:03Z';
  const baseServer: ServerEntry = {
    serverName: 'example.net', sid: '001A', lastSeen: mapTime, userCount: 20,
    version: 'test', serverInfo: '', open: false, sasl: true
  };
  const response: ServerList = {
    countriesWithServers: [{
      countryCode: '000', countryName: 'Test', totalUsers: 20,
      serverList: [baseServer, {...baseServer, sid: '002B', userCount: 50, lastSeen: '2026-09-11T00:00:00Z'}]
    }],
    totalUsers: 20, totalServers: 1, lastMapReceived: mapTime, now: mapTime
  };
  let service: ServerListService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(withXhr()), provideHttpClientTesting()]});
    service = TestBed.inject(ServerListService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  for (const [prefix, users, servers, rows] of [
    ['001', 20, 1, 1],
    ['002', 0, 0, 1],
    ['999', 0, 0, 0]
  ] as const) {
    it('uses the original map timestamp for SID ' + prefix, () => {
      let result: ServerList | undefined;
      service.getServerList(prefix).subscribe(data => result = data);
      http.expectOne(AppSettings.INFOBOT_API_URL + '/serversByCountry').flush(response);
      expect(result?.lastMapReceived).toBe(mapTime);
      expect(result?.totalUsers).toBe(users);
      expect(result?.totalServers).toBe(servers);
      expect(result?.countriesWithServers.flatMap(country => country.serverList).length).toBe(rows);
      expect(result?.countriesWithServers.reduce((sum, country) => sum + country.totalUsers, 0)).toBe(users);
    });
  }
});
