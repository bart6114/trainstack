import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import type { IncomingHttpHeaders } from "http";
import fp from "fastify-plugin";
import { auth } from "../lib/auth";
import { fromNodeHeaders } from "better-auth/node";

declare module "fastify" {
  interface FastifyRequest {
    session: Awaited<ReturnType<typeof auth.api.getSession>>;
  }
}

async function authPlugin(app: FastifyInstance) {
  // Mount BetterAuth handler at /api/auth/*
  app.all("/api/auth/*", async (request, reply) => {
    // Create a Request object from Fastify request
    const url = new URL(
      request.url,
      `${request.protocol}://${request.hostname}`
    );

    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (value) {
        headers.set(key, Array.isArray(value) ? value.join(", ") : value);
      }
    }

    const req = new Request(url.toString(), {
      method: request.method,
      headers,
      body:
        request.method !== "GET" && request.method !== "HEAD"
          ? JSON.stringify(request.body)
          : undefined,
    });

    const response = await auth.handler(req);

    // Copy response headers
    response.headers.forEach((value: string, key: string) => {
      reply.header(key, value);
    });

    reply.status(response.status);
    const body = await response.text();
    return reply.send(body);
  });

  // Add session to request
  app.decorateRequest("session", null);

  app.addHook("preHandler", async (request: FastifyRequest) => {
    try {
      // fromNodeHeaders handles IncomingHttpHeaders which may have string[] values
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(request.headers as IncomingHttpHeaders),
      });
      request.session = session;
    } catch {
      request.session = null;
    }
  });
}

// Auth guard middleware
export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!request.session?.user) {
    return reply.status(401).send({ error: "Unauthorized" });
  }
}

export default fp(authPlugin, { name: "auth" });
