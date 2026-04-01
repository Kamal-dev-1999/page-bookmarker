import { z } from 'zod';

// Reading status enum
export const ReadingStatusEnum = z.enum(['not-started', 'reading', 'completed']);
export type ReadingStatus = z.infer<typeof ReadingStatusEnum>;

export const ReadingStateSchema = z.object({
  domain: z.string(),
  lastVisitedUrl: z.string(),
  title: z.string().optional(),
  timestamp: z.number(),
  status: ReadingStatusEnum.default('reading'),
  sessionId: z.string(),
  isBookmarked: z.boolean().default(false), // New: whether page is bookmarked
});

export type ReadingState = z.infer<typeof ReadingStateSchema>;

// Bookmark list schema
export const BookmarkListSchema = z.object({
  bookmarkedPages: z.array(
    z.object({
      url: z.string(),
      title: z.string(),
      domain: z.string(),
      timestamp: z.number(),
    })
  ).default([]),
});

export type BookmarkList = z.infer<typeof BookmarkListSchema>;

export const ExtensionStorageSchema = z.object({
  docTrackData: z.record(z.string(), ReadingStateSchema).default({}),
  bookmarks: BookmarkListSchema.optional(),
});

export type ExtensionStorage = z.infer<typeof ExtensionStorageSchema>;
