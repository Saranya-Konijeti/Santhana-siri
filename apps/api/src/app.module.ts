import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { environmentSchema } from '@santhana/validation';
import { PrismaService } from './prisma/prisma.service';
import { HealthController } from './health/health.controller';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { Reflector } from '@nestjs/core';
import { RateLimitGuard } from './common/rate-limit.guard';
import { OrganisationController } from './organisation/organisation.controller';
import { OrganisationService } from './organisation/organisation.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { JwtStrategy } from './auth/jwt.strategy';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { RecordAccessService } from './auth/record-access.service';
import { AuditService } from './audit/audit.service';
import { AuditInterceptor } from './audit/audit.interceptor';
import { CouplesController } from './couples/couples.controller';
import { CouplesService } from './couples/couples.service';
import { CaseSheetsController } from './case-sheets/case-sheets.controller';
import { CaseSheetsService } from './case-sheets/case-sheets.service';
import { ClinicalWorkflowController } from './case-sheets/clinical-workflow.controller';
import { ClinicalWorkflowService } from './case-sheets/clinical-workflow.service';
import { DoctorReviewQueueController } from './case-sheets/doctor-review-queue.controller';
import {
  CareNotificationsController,
  CareWorkflowController,
} from './counselling/care-workflow.controller';
import { CareWorkflowService } from './counselling/care-workflow.service';
import {
  CoupleDocumentsController,
  DocumentAccessController,
  PatientPortalController,
  SignedDocumentController,
} from './documents/documents.controller';
import { DocumentsService } from './documents/documents.service';
import { PatientPortalService } from './documents/patient-portal.service';
import {
  createDocumentStorage,
  DOCUMENT_STORAGE_DRIVER,
} from './documents/document-storage';
import { VirusScanService } from './documents/virus-scan.service';
import {
  AnalyticsController,
  VisitorAnalyticsController,
} from './analytics/analytics.controller';
import { AnalyticsService } from './analytics/analytics.service';
import { AnalyticsExportService } from './analytics/analytics-export.service';
import { VisitorAnalyticsService } from './analytics/visitor-analytics.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
      validate: (config) => environmentSchema.parse(config),
    }),
    PassportModule,
    JwtModule.register({}),
  ],
  controllers: [
    AppController,
    HealthController,
    AuthController,
    OrganisationController,
    CouplesController,
    CaseSheetsController,
    ClinicalWorkflowController,
    DoctorReviewQueueController,
    CareWorkflowController,
    CareNotificationsController,
    CoupleDocumentsController,
    DocumentAccessController,
    PatientPortalController,
    SignedDocumentController,
    AnalyticsController,
    VisitorAnalyticsController,
  ],
  providers: [
    AppService,
    PrismaService,
    Reflector,
    RateLimitGuard,
    AuthService,
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,
    RecordAccessService,
    AuditService,
    OrganisationService,
    CouplesService,
    CaseSheetsService,
    ClinicalWorkflowService,
    CareWorkflowService,
    DocumentsService,
    PatientPortalService,
    VirusScanService,
    AnalyticsService,
    AnalyticsExportService,
    VisitorAnalyticsService,
    {
      provide: DOCUMENT_STORAGE_DRIVER,
      useFactory: createDocumentStorage,
      inject: [ConfigService],
    },
    { provide: APP_GUARD, useClass: RateLimitGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
