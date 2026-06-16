import { Component, inject } from '@angular/core';
import { LookupTableComponent } from '../shared/lookup-table.component';
import { FareClassService } from '../../services/entity.services';

@Component({
  selector: 'app-fare-classes',
  standalone: true,
  imports: [LookupTableComponent],
  templateUrl: './fare-classes.component.html',
  styleUrls: ['./fare-classes.component.css']
})
export class FareClassesComponent {
  svc = inject(FareClassService);
}
