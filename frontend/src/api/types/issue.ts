export type IssueStatus = "open" | "in_progress" | "resolved" | "rejected";

export type IssueCategory =
  "missing_equipment" | "broken_equipment" | "it_av" | "cleaning" | "other";

export type IssueReporterType = "student" | "teacher" | "other";

export type IssueEventKind = "reported" | "status" | "assignee" | "note";

export interface ReportIssueRequest {
  category: IssueCategory;
  subject: string;
  description: string;
  reporter_type?: IssueReporterType;
  reporter_email?: string | null;
}

export interface ListIssuesParams {
  status?: IssueStatus[];
  building?: string;
  room?: string;
  category?: IssueCategory;
  assignee?: string;
  mine?: boolean;
  reporter_type?: IssueReporterType;
  created_after?: string;
  reporter_email?: string;
  limit?: number;
  offset?: number;
}

export interface MapIssueParams {
  building?: string;
  floor?: number;
  room?: string;
  status?: IssueStatus[];
}

// PATCH: only the fields you send are changed. The backend rejects null
// for every field except assignee_id, where null means "unassign".
export interface UpdateIssueRequest {
  category?: IssueCategory;
  subject?: string;
  description?: string;
  status?: IssueStatus;
  assignee_id?: number | null; // can be nullable meaning removing assignee
  reporter_type?: IssueReporterType;
  reporter_email?: string;
  note?: string;
}

export interface AddNoteRequest {
  note: string;
}

export interface UploadPhotoRequest {
  file: File;
}

export interface GetEventsParams {
  limit?: number;
  offset?: number;
}
//--------------------------------------
// Responses

export interface StaffOut {
  id: number;
  username: string;
}

export interface StaffRoomOut {
  code: string;
  name: string;
  building: string;
  floor: number;
  id: number;
}

export interface RoomOut {
  code: string;
  name: string;
  building: string;
  floor: number;
}

export interface PhotoOut {
  id: number;
  created_at: string;
}

export interface EventOut {
  id: number;
  kind: IssueEventKind;
  actor: StaffOut | null;
  old_value: string;
  new_value: string;
  note: string;
  created_at: string;
}

export interface IssueCreated {
  id: number;
  status: IssueStatus;
  created_at: string;
  tracking_token: string;
}

export interface IssueOut {
  id: number;
  category: IssueCategory;
  subject: string;
  description: string;
  status: IssueStatus;
  room: StaffRoomOut;
  assignee: StaffOut | null;
  reporter_type: IssueReporterType;
  reporter_email: string;
  photos: PhotoOut[];
  created_at: string;
  updated_at: string;
}

export interface IssueDetailOut extends IssueOut {
  events: EventOut[];
}

export interface IssueStatusOut {
  id: number;
  category: IssueCategory;
  subject: string;
  status: IssueStatus;
  room: RoomOut;
  created_at: string;
  updated_at: string;
}

export interface PagedIssueOut {
  items: IssueOut[];
  count: number;
}

export interface MapIssueOut {
  subject: string;
  category: IssueCategory;
  status: IssueStatus;
  room: RoomOut;
}

export interface LogEventOut extends EventOut {
  issue_id: number;
  room: string;
}
export interface PagedLogEventOut {
  items: LogEventOut[];
  count: number;
}
