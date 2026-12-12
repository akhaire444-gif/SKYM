import type { FastifyInstance } from "fastify";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { jsonSchemaTransform } from "fastify-type-provider-zod";

export async function registerSwagger(app: FastifyInstance): Promise<void> {
  await app.register(swagger, {
    openapi: {
      openapi: "3.0.3",
      info: {
        title: "SKYM TECH SOLUTIONS API",
        description:
          "REST API for public catalogue, customer portal, and admin operations console.",
        version: "1.0.0",
      },
      servers: [{ url: "/" }],
      tags: [
        { name: "Public", description: "Unauthenticated catalogue and enquiry endpoints" },
        { name: "Customer", description: "Customer portal and quote list endpoints" },
        { name: "Admin", description: "Staff and admin operations endpoints" },
        { name: "Files", description: "Static and signed file delivery" },
      ],
    },
    transform: jsonSchemaTransform,
  });

  if (process.env.NODE_ENV !== "production") {
    await app.register(swaggerUi, {
      routePrefix: "/api/docs",
      uiConfig: {
        docExpansion: "list",
        deepLinking: false,
      },
    });
  }
}
