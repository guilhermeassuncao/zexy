import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const guias = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/guias" }),
  schema: z.object({
    title: z.string().min(1),
    category: z.string(),
    section: z.enum(["guia", "tutorial", "destaque"]),
    order: z.number(),
    products: z.array(z.number().int()).min(1),
    image: z.string().optional(),
  }),
});

export const collections = { guias };
