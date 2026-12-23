export interface IlineLookupResponse {
  ipAddress: string;
  hostname: string;

  response: ({
    serverName: string;
    sid?: string | null;
    serverInfo: string;
  })[];
}
