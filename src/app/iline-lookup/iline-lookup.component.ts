import {Component, OnDestroy, OnInit} from '@angular/core';
import {AppSettings} from "../app.settings";
import {FormsModule, NgForm} from "@angular/forms";
import {IlineForm} from "./iline-form";
import {IlineLookupResponse} from "./iline-lookup-response";
import {IlineLookupService} from "./iline-lookup.service";
import {HttpClient} from "@angular/common/http";
import {CorrectServerDescriptionEncodingPipe} from "../correct-server-description-encoding.pipe";
import {OrderBySIDPipe} from "../order-by-sid.pipe";
import {NgForOf, NgIf} from "@angular/common";
import {ActivatedRoute} from '@angular/router';
import {Subscription, timeout} from 'rxjs';

@Component({
  selector: 'app-iline-lookup',
  standalone: true,
  imports: [
    CorrectServerDescriptionEncodingPipe,
    OrderBySIDPipe,
    FormsModule,
    NgIf,
    NgForOf
  ],
  templateUrl: './iline-lookup.component.html',
  styleUrl: './iline-lookup.component.scss'
})
export class IlineLookupComponent implements OnInit, OnDestroy {
  ilineForm: IlineForm;
  response: IlineLookupResponse | undefined;
  errorMessage: string | undefined;
  loading: boolean = false;
  embed: boolean = false;

  private routeSubscription?: Subscription;
  private ipSubscription?: Subscription;
  private lookupSubscription?: Subscription;

  constructor(private ilineLookupService: IlineLookupService, private http: HttpClient, private route: ActivatedRoute) {
    this.ilineForm = {
      address: ''
    };
  }

  ngOnInit() {
    this.routeSubscription = this.route.queryParams.subscribe(params => {
      this.embed = params["embed"] === 'true';
    });

    this.getIpAddress();
  }

  onSubmit(form: NgForm) {
    if (this.loading) {
      return;
    }
    this.errorMessage = undefined;
    this.response = undefined;
    this.cancelIpLookup();

    if (!form.valid) {
      return;
    }
    const address = this.ilineForm.address.trim();
    if (!address) {
      this.errorMessage = 'Enter a valid IPv4 or IPv6 address.';
      return;
    }

    this.loading = true;
    this.lookupSubscription = this.ilineLookupService.getServerList({address}).pipe(timeout(20000)).subscribe({
      next: data => {
        this.response = data;
        this.loading = false;
      },
      error: err => {
        this.errorMessage = typeof err === 'string' ? err : 'Connection error. Please try again.';
        this.loading = false;
      }
    });
  }

  getIpAddress() {
    this.ipSubscription = this.http.get<{address: string}>(AppSettings.INFOBOT_API_URL + '/ipaddress')
      .pipe(timeout(5000))
      .subscribe({
        next: data => {
          if (!this.ilineForm.address) {
            this.ilineForm.address = data.address;
          }
        },
        // Automatic IP detection is optional; the input remains usable.
        error: () => {}
      });
  }

  cancelIpLookup(): void {
    this.ipSubscription?.unsubscribe();
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
    this.cancelIpLookup();
    this.lookupSubscription?.unsubscribe();
  }
}
