import { z } from 'zod';

// These must match the schema.sql CHECK constraint exactly
export const ISSUE_CATEGORIES = [
  'pothole',
  'water_leakage',
  'streetlight',
  'waste_management',
  'road_damage',
  'flooding',
  'other',
] as const;

export const CATEGORY_LABELS: Record<(typeof ISSUE_CATEGORIES)[number], string> = {
  pothole: 'Pothole',
  water_leakage: 'Water Leakage',
  streetlight: 'Streetlight',
  waste_management: 'Waste Management',
  road_damage: 'Road Damage',
  flooding: 'Flooding',
  other: 'Other',
};

export const SEVERITY_LEVELS = ['low', 'medium', 'high', 'critical'] as const;

export const STATUS_VALUES = ['open', 'in_progress', 'resolved'] as const;

// ─── Issue Report ─────────────────────────────────────────────────────────────

export const issueReportSchema = z.object({
  title: z
    .string()
    .min(5, 'Title must be at least 5 characters')
    .max(120, 'Title must be 120 characters or fewer')
    .trim(),

  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(1000, 'Description must be 1000 characters or fewer')
    .trim(),

  category: z.enum(ISSUE_CATEGORIES, {
    message: 'Please select a valid category',
  }),

  severity: z.enum(SEVERITY_LEVELS, {
    message: 'Please select a valid severity level',
  }),

  lat: z
    .number()
    .min(-90, 'Invalid latitude')
    .max(90, 'Invalid latitude'),

  lng: z
    .number()
    .min(-180, 'Invalid longitude')
    .max(180, 'Invalid longitude'),

  address: z.string().max(255).optional(),

  // Base64-encoded image data (without the data:... prefix)
  imageBase64: z.string().optional(),
  imageMimeType: z.string().optional(),
});

export type IssueReportInput = z.infer<typeof issueReportSchema>;

// ─── Upvote ───────────────────────────────────────────────────────────────────

export const upvoteSchema = z.object({
  issueId: z.string().uuid('Invalid issue ID'),
});

export type UpvoteInput = z.infer<typeof upvoteSchema>;

// ─── Comment ──────────────────────────────────────────────────────────────────

export const commentSchema = z.object({
  issueId: z.string().uuid('Invalid issue ID'),
  content: z.string().min(1, 'Comment cannot be empty').max(1000).trim(),
});

export type CommentInput = z.infer<typeof commentSchema>;

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const signupSchema = z
  .object({
    username: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username must be 30 characters or fewer')
      .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
      .trim(),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export type SignupInput = z.infer<typeof signupSchema>;
