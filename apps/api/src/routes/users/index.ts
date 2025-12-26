import type { FastifyInstance, FastifyRequest } from "fastify";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAuth } from "../../plugins/auth";
import { schema } from "../../lib/db";
import type { AthleteProfileUpdate, UserProfile } from "@trainstack/types";

const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
});

const updateAthleteProfileSchema = z.object({
  ftp: z.number().int().min(0).max(500).optional(),
  lthr: z.number().int().min(0).max(250).optional(),
  maxHr: z.number().int().min(0).max(250).optional(),
  restingHr: z.number().int().min(0).max(150).optional(),
  weight: z.number().int().min(0).optional(), // grams
  thresholdPace: z.number().int().min(0).optional(), // seconds per km
  powerZones: z.array(z.number()).optional(),
  hrZones: z.array(z.number()).optional(),
  paceZones: z.array(z.number()).optional(),
});

export default async function userRoutes(app: FastifyInstance) {
  // Apply auth to all routes
  app.addHook("preHandler", requireAuth);

  // Get current user profile
  app.get("/me", async (request): Promise<{ data: UserProfile }> => {
    const user = request.session!.user;
    return {
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image ?? undefined,
      },
    };
  });

  // Update current user profile
  app.patch(
    "/me",
    async (
      request: FastifyRequest<{ Body: z.infer<typeof updateProfileSchema> }>,
      reply
    ) => {
      const result = updateProfileSchema.safeParse(request.body);
      if (!result.success) {
        return reply.status(400).send({ error: result.error.message });
      }

      const userId = request.session!.user.id;
      const { name } = result.data;

      if (name) {
        await app.db
          .update(schema.users)
          .set({ name, updatedAt: new Date() })
          .where(eq(schema.users.id, userId));
      }

      return { message: "Profile updated" };
    }
  );

  // Get athlete profile (training settings)
  app.get("/me/athlete-profile", async (request, reply) => {
    const userId = request.session!.user.id;

    const profile = await app.db.query.athleteProfiles.findFirst({
      where: eq(schema.athleteProfiles.userId, userId),
    });

    if (!profile) {
      // Return empty profile if not set up yet
      return { data: null };
    }

    return { data: profile };
  });

  // Update athlete profile
  app.patch(
    "/me/athlete-profile",
    async (
      request: FastifyRequest<{
        Body: z.infer<typeof updateAthleteProfileSchema>;
      }>,
      reply
    ) => {
      const result = updateAthleteProfileSchema.safeParse(request.body);
      if (!result.success) {
        return reply.status(400).send({ error: result.error.message });
      }

      const userId = request.session!.user.id;
      const updates = result.data as AthleteProfileUpdate;

      // Check if profile exists
      const existing = await app.db.query.athleteProfiles.findFirst({
        where: eq(schema.athleteProfiles.userId, userId),
      });

      if (existing) {
        // Update existing
        await app.db
          .update(schema.athleteProfiles)
          .set({ ...updates, updatedAt: new Date() })
          .where(eq(schema.athleteProfiles.userId, userId));
      } else {
        // Create new
        await app.db.insert(schema.athleteProfiles).values({
          userId,
          ...updates,
        });
      }

      return { message: "Athlete profile updated" };
    }
  );
}
