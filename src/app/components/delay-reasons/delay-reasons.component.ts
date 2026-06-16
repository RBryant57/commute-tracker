import { Component, inject } from '@angular/core';
import { LookupTableComponent } from '../shared/lookup-table.component';
import { DelayReasonService } from '../../services/entity.services';

@Component({
  selector: 'app-delay-reasons',
  standalone: true,
  imports: [LookupTableComponent],
  templateUrl: './delay-reasons.component.html',
  styleUrls: ['./delay-reasons.component.css']
})
export class DelayReasonsComponent {
  svc = inject(DelayReasonService);
}
