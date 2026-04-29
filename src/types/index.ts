export type UserRole = 'student' | 'teacher' | 'admin';
export type PostType = 'thought' | 'quote' | 'journey';
export type ReportType = 'post' | 'message' | 'comment';
export type ReportStatus = 'pending' | 'reviewed' | 'resolved';
export type NotificationType = 'like' | 'comment' | 'dm' | 'answer' | 'report_resolved' | 'warning';

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_seed: string | null;
  avatar_style: string;
  bio: string | null;
  role: UserRole;
  push_token: string | null;
  is_banned: boolean;
  created_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  content: string | null;
  image_url: string | null;
  post_type: PostType;
  like_count: number;
  comment_count: number;
  is_deleted: boolean;
  created_at: string;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
}

export interface Like {
  id: string;
  post_id: string;
  user_id: string;
}

export interface Question {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  tag: string | null;
  answer_count: number;
  is_resolved: boolean;
  created_at: string;
}

export interface Answer {
  id: string;
  question_id: string;
  user_id: string;
  content: string;
  upvote_count: number;
  is_best_answer: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  participant_one: string;
  participant_two: string;
  last_message: string | null;
  last_message_at: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  report_type: ReportType;
  content_id: string;
  reason: string | null;
  full_context: any;
  status: ReportStatus;
  created_at: string;
}

export interface Block {
  id: string;
  blocker_id: string;
  blocked_id: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  content: string | null;
  is_read: boolean;
  reference_id: string | null;
  created_at: string;
}

export interface JourneyPost {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  milestone_date: string | null;
  image_url: string | null;
  created_at: string;
}

export interface AdminLog {
  id: string;
  admin_id: string;
  action: string | null;
  target_user_id: string | null;
  notes: string | null;
  created_at: string;
}
