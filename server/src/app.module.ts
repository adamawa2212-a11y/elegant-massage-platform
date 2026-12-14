import { Module } from '@nestjs/common';
import { IdentityModule } from './modules/identity';
import { CatalogModule } from './modules/catalog';
import { TherapistModule } from './modules/therapist';
import { BookingModule } from './modules/booking';
import { FinanceModule } from './modules/finance';
import { ReportModule } from './modules/report';

@Module({
  imports: [IdentityModule, CatalogModule, TherapistModule, BookingModule, FinanceModule, ReportModule],
})
export class AppModule {}
