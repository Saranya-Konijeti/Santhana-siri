import {
  Body,
  BadRequestException,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Put,
  Query,
  Req,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthPrincipal } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DocumentsService } from './documents.service';
import { PatientPortalService } from './patient-portal.service';

const maximumDocumentBytes = 15 * 1024 * 1024;
type UploadedFileData = {
  buffer: Buffer;
  originalname: string;
  size: number;
};

function principalFrom(request: Request): AuthPrincipal {
  return (request as Request & { user: AuthPrincipal }).user;
}

@ApiTags('medical-documents')
@Controller('couples/:coupleId/documents')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CoupleDocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  list(@Req() request: Request, @Param('coupleId') coupleId: string) {
    return this.documents.listForStaff(principalFrom(request), coupleId);
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: maximumDocumentBytes, files: 1 },
    }),
  )
  upload(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @UploadedFile() file: UploadedFileData | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('Choose a document to upload.');
    }
    return this.documents.upload(
      principalFrom(request),
      coupleId,
      request.body,
      file,
    );
  }
}

@ApiTags('medical-documents')
@Controller('documents')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DocumentAccessController {
  constructor(private readonly documents: DocumentsService) {}

  @Get(':reportId/download-url')
  createDownloadUrl(
    @Req() request: Request,
    @Param('reportId') reportId: string,
  ) {
    return this.documents.createDownloadUrl(principalFrom(request), reportId);
  }

  @Put(':reportId/status')
  updateStatus(
    @Req() request: Request,
    @Param('reportId') reportId: string,
    @Body() body: unknown,
  ) {
    return this.documents.updateStatus(principalFrom(request), reportId, body);
  }
}

@ApiTags('patient-portal')
@Controller('patient')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PatientPortalController {
  constructor(
    private readonly portal: PatientPortalService,
    private readonly documents: DocumentsService,
  ) {}

  @Get('portal')
  getPortal(@Req() request: Request) {
    return this.portal.getPortal(principalFrom(request));
  }

  @Put('notifications/:notificationId/read')
  markNotificationRead(
    @Req() request: Request,
    @Param('notificationId') notificationId: string,
  ) {
    return this.portal.markNotificationRead(
      principalFrom(request),
      notificationId,
    );
  }

  @Put('reports/:reportId/sharing-consent')
  updateSharingConsent(
    @Req() request: Request,
    @Param('reportId') reportId: string,
    @Body() body: unknown,
  ) {
    return this.documents.updatePartnerSharingConsent(
      principalFrom(request),
      reportId,
      body,
    );
  }
}

@ApiTags('medical-documents')
@Controller('documents')
export class SignedDocumentController {
  constructor(private readonly documents: DocumentsService) {}

  @Get(':reportId/file')
  @Header('Cache-Control', 'private, no-store, max-age=0')
  @Header('X-Content-Type-Options', 'nosniff')
  async download(
    @Param('reportId') reportId: string,
    @Query('token') token: string | undefined,
    @Query('view') view: string | undefined,
  ) {
    const file = await this.documents.readSignedDocument(reportId, token);
    const safeName = file.fileName.replace(/[^a-zA-Z0-9._ -]/g, '_');
    return new StreamableFile(file.buffer, {
      type: file.mimeType,
      disposition: `${view === 'true' ? 'inline' : 'attachment'}; filename="${safeName}"`,
    });
  }
}
