import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit/audit.service';
import { CryptoService } from './crypto.service';
import { ApiKeyGuard } from './guards/api-key.guard';
import { OrgGuard } from './guards/org.guard';
import { RolesGuard } from './guards/roles.guard';

/** Cross-cutting providers shared by all feature modules. */
@Global()
@Module({
  providers: [CryptoService, AuditService, OrgGuard, RolesGuard, ApiKeyGuard],
  exports: [CryptoService, AuditService, OrgGuard, RolesGuard, ApiKeyGuard],
})
export class CommonModule {}
