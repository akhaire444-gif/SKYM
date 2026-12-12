import Fastify, { type FastifyInstance } from "fastify";
import { serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";
import { getEnv } from "./config/env.js";
import { buildLoggerConfig } from "./lib/logger.js";
import { registerAuditRoutes } from "./modules/audit/audit.routes.js";
import { registerAuthRoutes } from "./modules/auth/auth.routes.js";
import { registerAdminProductRoutes } from "./modules/catalogue/admin-products.routes.js";
import { registerAdminTaxonomyRoutes } from "./modules/catalogue/admin-taxonomy.routes.js";
import { registerPublicCatalogueRoutes } from "./modules/catalogue/catalogue.routes.js";
import { registerCustomerAdminRoutes } from "./modules/customers/customers.routes.js";
import { registerDataReviewRoutes } from "./modules/dataReview/dataReview.routes.js";
import { registerEnquiryRoutes } from "./modules/enquiries/enquiries.routes.js";
import { registerQuotationRoutes } from "./modules/quotations/quotations.routes.js";
import { registerSettingsRoutes } from "./modules/settings/settings.routes.js";
import { registerUploadRoutes } from "./modules/uploads/uploads.routes.js";
import { registerCsrfProtection } from "./plugins/csrf.js";
import { registerErrorHandler } from "./plugins/error-handler.js";
import { registerSecurityPlugins } from "./plugins/security.js";
import { registerSwagger } from "./plugins/swagger.js";

export async function buildApp(): Promise<FastifyInstance> {
  // Refuses boot when NODE_ENV=production and DEMO_MODE=true
  getEnv();

  const app = Fastify({
    logger: buildLoggerConfig(),
    bodyLimit: 12 * 1024 * 1024,
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  registerErrorHandler(app);
  await registerSecurityPlugins(app);
  registerCsrfProtection(app);
  await registerSwagger(app);

  await registerPublicCatalogueRoutes(app);
  await registerAuthRoutes(app);
  await registerEnquiryRoutes(app);
  await registerQuotationRoutes(app);
  await registerAdminProductRoutes(app);
  await registerAdminTaxonomyRoutes(app);
  await registerDataReviewRoutes(app);
  await registerCustomerAdminRoutes(app);
  await registerSettingsRoutes(app);
  await registerAuditRoutes(app);
  await registerUploadRoutes(app);

  return app;
}
