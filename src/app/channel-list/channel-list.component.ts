import {AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, ChangeDetectionStrategy} from '@angular/core';
import {HttpClient, HttpErrorResponse} from "@angular/common/http";
import {AppSettings} from "../app.settings";
import {debounceTime, map, Subject, Subscription, timeout} from "rxjs";
import {FormsModule} from "@angular/forms";
import DataTable, {AjaxData, Api} from "datatables.net-bs5";
import {Channel} from "./channel";
import {RemoveColorsService} from "../remove-colors.service";

interface DataTablesResponse {
  data: Channel[];
  draw: number;
  recordsFiltered: number;
  recordsTotal: number;
}

// DataTables writes display values into cells as HTML, outside Angular's
// template escaping. IRC channel names and topics must be treated as text.
function renderText(value: unknown, type: string): unknown {
  if (type !== 'display' && type !== 'filter') {
    return value ?? '';
  }
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Component({
  selector: 'app-channel-list',
  imports: [
    FormsModule
  ],
  templateUrl: './channel-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './channel-list.component.scss'
})
export class ChannelListComponent implements AfterViewInit, OnDestroy {
  @ViewChild("channelTable")
  channelTable!: ElementRef<HTMLTableElement>;

  private table?: Api<Channel>;
  filterTypes = ['Channel or topic', 'Channel', 'Topic'];
  filterType = this.filterTypes[0];
  pageSizes = [25, 50, 100];
  pageSize = this.pageSizes[0];
  searchTerm = '';
  errorMessage: string | undefined;

  private readonly filterChanges = new Subject<void>();
  private filterSubscription?: Subscription;
  private requestSubscription?: Subscription;
  private destroyed = false;

  constructor(private http: HttpClient, private removeColorsService: RemoveColorsService) {}

  ngAfterViewInit(): void {
    this.filterSubscription = this.filterChanges.pipe(debounceTime(300))
      .subscribe(() => this.redraw());

    this.table = new DataTable<Channel>(this.channelTable.nativeElement, {
      pagingType: 'full_numbers',
      pageLength: this.pageSize,
      lengthChange: false,
      searching: false,
      serverSide: true,
      processing: true,
      order: [[ 1, 'desc' ]],
      columns: [
        {
          title: 'Channel',
          data: 'name',
          render: renderText,
          orderable: true,
        },
        {
          title: 'Users',
          data: 'userCount',
          searchable: false,
          render: renderText,
          orderable: true,
        },
        {
          title: 'Topic',
          data: 'topic',
          render: renderText,
          orderable: false,
        }
      ],
      ajax: (parameters, callback) => {
        if (this.destroyed) {
          return;
        }

        // A newer draw supersedes an in-flight search or page request.
        this.requestSubscription?.unsubscribe();
        this.errorMessage = undefined;
        const request = parameters as AjaxData;

        request.search.value = this.filterType === this.filterTypes[0] ? this.searchTerm : '';
        request.columns[0].search.value = this.filterType === this.filterTypes[1] ? this.searchTerm : '';
        request.columns[2].search.value = this.filterType === this.filterTypes[2] ? this.searchTerm : '';

        this.requestSubscription = this.http.post<DataTablesResponse>(AppSettings.CLIS_URL, request)
          .pipe(
            timeout(5000),
            map(response => {
              if (response.draw !== request.draw) {
                throw new Error('Unexpected DataTables draw');
              }
              return {
                draw: response.draw,
                recordsTotal: response.recordsTotal,
                recordsFiltered: response.recordsFiltered,
                data: response.data.map(channel => ({
                  name: channel.name,
                  userCount: channel.userCount,
                  topic: this.removeColorsService.transform(channel.topic)
                }))
              };
            })
          )
          .subscribe({
            next: response => callback(response),
            error: error => {
              this.errorMessage = error instanceof HttpErrorResponse && error.status === 503
                ? 'Channel list temporarily unavailable. Please try again shortly.'
                : 'Connection error. Please try again.';
              // End the processing state without presenting an outage as a valid empty list.
              callback({draw: request.draw, recordsTotal: 0, recordsFiltered: 0, data: []});
            }
          });
      },
    });
  }

  filterChanged(): void {
    this.filterChanges.next();
  }

  redraw(): void {
    if (!this.destroyed) {
      this.table?.draw();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.filterSubscription?.unsubscribe();
    this.requestSubscription?.unsubscribe();
    this.filterChanges.complete();
    this.table?.destroy();
  }
}
