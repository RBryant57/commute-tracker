import { Component, inject } from '@angular/core';
import { LookupTableComponent } from '../shared/lookup-table.component';
import { RouteTypeService } from '../../services/entity.services';

@Component({
  selector: 'app-route-types',
  standalone: true,
  imports: [LookupTableComponent],
  templateUrl: './route-types.component.html',
  styleUrls: ['./route-types.component.css']
})
export class RouteTypesComponent {
  svc = inject(RouteTypeService);
}
