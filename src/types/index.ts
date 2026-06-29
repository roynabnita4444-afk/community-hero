import type { Database } from './database';

export type Issue = Database['public']['Tables']['issues']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type IssueVote = Database['public']['Tables']['issue_votes']['Row'];
export type Comment = Database['public']['Tables']['comments']['Row'];

export type Severity = Issue['severity'];
export type IssueStatus = Issue['status'];

export interface IssueWithProfile extends Issue {
  profiles: Pick<Profile, 'username' | 'avatar_url'>;
}

export interface CommentWithProfile extends Comment {
  profiles: Pick<Profile, 'username' | 'avatar_url'>;
}
