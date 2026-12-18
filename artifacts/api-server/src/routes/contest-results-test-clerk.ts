// Test-bundle only: no provider credentials, network calls, or authenticated Clerk identity.
// Studio owner cookies continue to be validated by the real application routes.
import type { RequestHandler, Request } from "express";

const anonymous = Object.freeze({ userId: null, sessionClaims: null });
export function clerkMiddleware(..._options: unknown[]): RequestHandler {
  return (_req, _res, next) => next();
}
export function getAuth(_req: Request): typeof anonymous {
  return anonymous;
}
export const clerkClient = {
  users: {
    async getUser(_id: string): Promise<never> {
      throw new Error("External Clerk user lookup is forbidden in the contest-results fixture.");
    },
  },
};
