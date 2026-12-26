import {
  Injectable,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createConnection } from 'node:net';

@Injectable()
export class VirusScanService {
  async scan(buffer: Buffer): Promise<void> {
    const host = process.env.VIRUS_SCAN_HOST;
    if (!host) {
      if (process.env.NODE_ENV === 'production') {
        throw new ServiceUnavailableException(
          'Document scanning is not configured.',
        );
      }
      return;
    }
    const port = Number(process.env.VIRUS_SCAN_PORT ?? 3310);

    await new Promise<void>((resolve, reject) => {
      const socket = createConnection({ host, port });
      let response = '';
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        socket.destroy();
        if (error) reject(error);
        else resolve();
      };
      const timeout = setTimeout(
        () =>
          finish(new ServiceUnavailableException('Document scan timed out.')),
        15_000,
      );
      socket.once('error', () =>
        finish(new ServiceUnavailableException('Document scan failed.')),
      );
      socket.once('connect', () => {
        socket.write('zINSTREAM\0');
        for (let offset = 0; offset < buffer.length; offset += 64 * 1024) {
          const chunk = buffer.subarray(offset, offset + 64 * 1024);
          const size = Buffer.allocUnsafe(4);
          size.writeUInt32BE(chunk.length);
          socket.write(size);
          socket.write(chunk);
        }
        socket.write(Buffer.alloc(4));
      });
      socket.on('data', (chunk: Buffer) => {
        response += chunk.toString('utf8');
        if (!response.includes('\0')) return;
        if (response.includes('stream: OK')) finish();
        else if (response.includes('FOUND')) {
          finish(
            new BadRequestException('The uploaded document failed scanning.'),
          );
        } else {
          finish(new ServiceUnavailableException('Document scan failed.'));
        }
      });
      socket.once('close', () => {
        if (!response.includes('\0')) {
          finish(
            new ServiceUnavailableException('Document scan connection closed.'),
          );
        }
      });
    });
  }
}
