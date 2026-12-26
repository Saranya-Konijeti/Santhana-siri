import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('HealthController', () => {
  it('reports a connected database', async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: PrismaService,
          useValue: { isDatabaseConnected: jest.fn().mockResolvedValue(true) },
        },
      ],
    }).compile();

    const controller = module.get(HealthController);
    await expect(controller.getHealth()).resolves.toMatchObject({
      status: 'ok',
      database: 'connected',
    });
  });
});
