import { Component, inject } from '@angular/core';
import { LookupTableComponent } from '../shared/lookup-table.component';
import { DestinationService } from '../../services/entity.services';

@Component({
  selector: 'app-destinations',
  standalone: true,
  imports: [LookupTableComponent],
  templateUrl: './destinations.component.html',
  styleUrls: ['./destinations.component.css']
})
export class DestinationsComponent {
  svc = inject(DestinationService);
}
