import 'reflect-metadata';
import {
  GUARDS_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import {
  AnalyticsController,
  VisitorAnalyticsController,
} from '../analytics/analytics.controller';
import { AppController } from '../app.controller';
import { AuthController } from './auth.controller';
import {
  CareNotificationsController,
  CareWorkflowController,
} from '../counselling/care-workflow.controller';
import { CaseSheetsController } from '../case-sheets/case-sheets.controller';
import { ClinicalWorkflowController } from '../case-sheets/clinical-workflow.controller';
import { DoctorReviewQueueController } from '../case-sheets/doctor-review-queue.controller';
import { CouplesController } from '../couples/couples.controller';
import {
  CoupleDocumentsController,
  DocumentAccessController,
  PatientPortalController,
  SignedDocumentController,
} from '../documents/documents.controller';
import { HealthController } from '../health/health.controller';
import { OrganisationController } from '../organisation/organisation.controller';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ROLES_KEY } from './roles.decorator';
import { RolesGuard } from './roles.guard';

const controllers = [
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
];

const publicHandlers = new Set([
  'AppController.getHello',
  'HealthController.getHealth',
  'AuthController.login',
  'AuthController.mobileLogin',
  'AuthController.mobileRefresh',
  'AuthController.mobileLogout',
  'AuthController.refresh',
  'AuthController.logout',
  'AuthController.completeReset',
  'SignedDocumentController.download',
  'VisitorAnalyticsController.recordVisitor',
]);

type Route = {
  controller: (typeof controllers)[number];
  handler: (...args: never[]) => unknown;
  handlerName: string;
};

function isHandler(value: unknown): value is Route['handler'] {
  return typeof value === 'function';
}

function isObjectArray(value: unknown): value is object[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item: unknown): item is object =>
        (typeof item === 'object' && item !== null) ||
        typeof item === 'function',
    )
  );
}

function discoverRoutes(): Route[] {
  return controllers.flatMap((controller) =>
    Object.getOwnPropertyNames(controller.prototype).flatMap((handlerName) => {
      const handler: unknown = Object.getOwnPropertyDescriptor(
        controller.prototype,
        handlerName,
      )?.value;
      if (!isHandler(handler)) return [];
      if (
        Reflect.getMetadata(PATH_METADATA, handler) === undefined ||
        Reflect.getMetadata(METHOD_METADATA, handler) === undefined
      ) {
        return [];
      }
      return [{ controller, handler, handlerName }];
    }),
  );
}

function metadata(key: string, route: Route): object[] {
  return [
    ...toMetadataArray(Reflect.getMetadata(key, route.controller)),
    ...toMetadataArray(Reflect.getMetadata(key, route.handler)),
  ];
}

function toMetadataArray(value: unknown): object[] {
  return isObjectArray(value) ? value : [];
}

function declaredRoles(route: Route): string[] {
  const handlerRoles: unknown = Reflect.getMetadata(ROLES_KEY, route.handler);
  const controllerRoles: unknown = Reflect.getMetadata(
    ROLES_KEY,
    route.controller,
  );
  const roles = handlerRoles ?? controllerRoles;
  return Array.isArray(roles) &&
    roles.every((role: unknown): role is string => typeof role === 'string')
    ? roles
    : [];
}

const routes = discoverRoutes();
const roleGuard = new RolesGuard(new Reflector());
const roleValues = Object.values(Role);

function roleGuardContext(route: Route, role: Role | undefined) {
  return {
    getHandler: () => route.handler,
    getClass: () => route.controller,
    switchToHttp: () => ({
      getRequest: () => ({
        user: role ? { sub: 'matrix-user', role } : undefined,
      }),
    }),
  };
}

describe('API endpoint authorization matrix', () => {
  it('classifies every route as public/token-authorized or JWT-protected', () => {
    const unclassified = routes
      .filter((route) => {
        const key = `${route.controller.name}.${route.handlerName}`;
        if (publicHandlers.has(key)) return false;
        return !metadata(GUARDS_METADATA, route).includes(JwtAuthGuard);
      })
      .map((route) => `${route.controller.name}.${route.handlerName}`);

    expect(unclassified).toEqual([]);
    expect(routes.length).toBeGreaterThan(50);
  });

  it('uses JWT and role guards on every explicitly role-restricted endpoint', () => {
    const unguarded = routes
      .filter((route) => declaredRoles(route).length > 0)
      .filter((route) => {
        const guards = metadata(GUARDS_METADATA, route);
        return !guards.includes(JwtAuthGuard) || !guards.includes(RolesGuard);
      })
      .map((route) => `${route.controller.name}.${route.handlerName}`);

    expect(unguarded).toEqual([]);
  });

  it.each(
    routes.flatMap((route) => {
      const roles = declaredRoles(route);
      if (roles.length === 0) return [];

      const endpoint = `${route.controller.name}.${route.handlerName}`;
      return [
        ...roleValues.map((role) => ({
          endpoint,
          role,
          expected: roles.includes(role),
        })),
        { endpoint, role: undefined, expected: false },
      ].map((cell) => ({ route, ...cell }));
    }),
  )('$endpoint role=$role permits=$expected', ({ route, role, expected }) => {
    expect(roleGuard.canActivate(roleGuardContext(route, role) as never)).toBe(
      expected,
    );
  });
});
