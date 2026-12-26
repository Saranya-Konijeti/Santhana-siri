import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve, sep } from 'node:path';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const DOCUMENT_STORAGE_DRIVER = Symbol('DOCUMENT_STORAGE_DRIVER');

export interface DocumentStorageDriver {
  save(key: string, buffer: Buffer, mimeType: string): Promise<void>;
  read(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}

function assertStorageKey(key: string): void {
  if (!/^[a-f0-9-]{36}$/i.test(key)) {
    throw new BadRequestException('Document key is invalid.');
  }
}

export class LocalDocumentStorage implements DocumentStorageDriver {
  private readonly root: string;

  constructor(root: string) {
    this.root = resolve(root);
  }

  private getPath(key: string): string {
    assertStorageKey(key);
    const filePath = resolve(this.root, key);
    if (!filePath.startsWith(`${this.root}${sep}`)) {
      throw new BadRequestException('Document key is invalid.');
    }
    return filePath;
  }

  async save(key: string, buffer: Buffer): Promise<void> {
    const filePath = this.getPath(key);
    await mkdir(dirname(filePath), { recursive: true, mode: 0o700 });
    await writeFile(filePath, buffer, { flag: 'wx', mode: 0o600 });
  }

  async read(key: string): Promise<Buffer> {
    return readFile(this.getPath(key));
  }

  async delete(key: string): Promise<void> {
    await unlink(this.getPath(key));
  }
}

export class S3DocumentStorage implements DocumentStorageDriver {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(config: ConfigService) {
    this.bucket = config.getOrThrow<string>('S3_BUCKET');
    this.client = new S3Client({
      region: config.getOrThrow<string>('S3_REGION'),
      ...(config.get<string>('S3_ENDPOINT')
        ? {
            endpoint: config.getOrThrow<string>('S3_ENDPOINT'),
            forcePathStyle: true,
          }
        : {}),
      credentials: {
        accessKeyId: config.getOrThrow<string>('S3_ACCESS_KEY_ID'),
        secretAccessKey: config.getOrThrow<string>('S3_SECRET_ACCESS_KEY'),
      },
    });
  }

  async save(key: string, buffer: Buffer, mimeType: string): Promise<void> {
    assertStorageKey(key);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        ServerSideEncryption: 'AES256',
      }),
    );
  }

  async read(key: string): Promise<Buffer> {
    assertStorageKey(key);
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    if (!response.Body) throw new Error('The stored document has no body.');
    const chunks: Buffer[] = [];
    for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
      chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }

  async delete(key: string): Promise<void> {
    assertStorageKey(key);
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  onModuleDestroy(): void {
    this.client.destroy();
  }
}

export function createDocumentStorage(
  config: ConfigService,
): DocumentStorageDriver {
  if (config.get<string>('DOCUMENT_STORAGE_DRIVER', 'local') === 's3') {
    return new S3DocumentStorage(config);
  }
  const root = config.get<string>(
    'DOCUMENT_STORAGE_ROOT',
    join(process.cwd(), 'private-documents'),
  );
  return new LocalDocumentStorage(
    isAbsolute(root) ? root : resolve(process.cwd(), root),
  );
}
