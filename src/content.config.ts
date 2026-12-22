// src/content.config.ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';


const projects = defineCollection({
    // Load data from Markdown files on disk
    loader: glob({ pattern: "**/*.md", base: "./src/data/projects" }),
    schema: ({ image }) => z.object({
      title: z.string(),
      // Overrides <title> when search needs different wording than the visible heading.
      seoTitle: z.string().optional(),
      description: z.string(),
      alt: z.string(),
      imgPath: image(),
      gitlab: z.string(),
      date: z.date(),
      tags: z.array(z.string()),
    }),
});

const thoughts = defineCollection({
    // Load data from Markdown files on disk
    loader: glob({ pattern: "**/*.md", base: "./src/data/thoughts" }),
    schema: z.object({
      title: z.string(),
      // Overrides <title> when search needs different wording than the visible heading.
      seoTitle: z.string().optional(),
      description: z.string(),
      date: z.date(),
      tags: z.array(z.string()).default([]),
      ogImage: z.string().default('/og-default.png'),
    }),
  });


  export const collections = {thoughts, projects}