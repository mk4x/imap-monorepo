import apiRequest from "../client";
import { ENDPOINTS } from "../endpoints";
import type {
  AddNoteRequest,
  IssueCreated,
  IssueDetailOut,
  IssueOut,
  ListIssuesParams,
  PagedIssueOut,
  ReportIssueRequest,
  UpdateIssueRequest,
  EventOut,
  IssueStatusOut,
  PhotoOut,
  UploadPhotoRequest,
  MapIssueOut,
  MapIssueParams,
  GetEventsParams,
  PagedLogEventOut,
} from "../types/issue";

export const issueService = {
  reportIssue: async (
    token: string,
    issueInfo: ReportIssueRequest,
  ): Promise<IssueCreated> => {
    return apiRequest<IssueCreated>(ENDPOINTS.issues.public.report(token), {
      method: "POST",
      body: JSON.stringify(issueInfo),
      _skipAuth: true,
    });
  },

  listIssues: async (params: ListIssuesParams): Promise<PagedIssueOut> => {
    return apiRequest<PagedIssueOut>(ENDPOINTS.issues.staff.list, {
      method: "GET",
      query: params,
    });
  },

  getIssue: async (id: number): Promise<IssueDetailOut> => {
    return apiRequest<IssueDetailOut>(ENDPOINTS.issues.staff.get(id), {
      method: "GET",
    });
  },

  updateIssue: async (
    id: number,
    issueInfo: UpdateIssueRequest,
  ): Promise<IssueOut> => {
    return apiRequest<IssueOut>(ENDPOINTS.issues.staff.update(id), {
      method: "PATCH",
      body: JSON.stringify(issueInfo),
    });
  },

  addNote: async (id: number, note: AddNoteRequest): Promise<EventOut> => {
    return apiRequest<EventOut>(ENDPOINTS.issues.staff.addNote(id), {
      method: "POST",
      body: JSON.stringify(note),
    });
  },

  trackIssue: async (token: string): Promise<IssueStatusOut> => {
    return apiRequest<IssueStatusOut>(ENDPOINTS.issues.public.track(token), {
      method: "GET",
      _skipAuth: true,
    });
  },

  uploadPhoto: async (
    token: string,
    photoInfo: UploadPhotoRequest,
  ): Promise<PhotoOut> => {
    const formData = new FormData();
    formData.append("file", photoInfo.file);

    return apiRequest<PhotoOut>(ENDPOINTS.issues.public.uploadPhoto(token), {
      method: "POST",
      body: formData,
      _skipAuth: true,
    });
  },

  getPhoto: async (issueId: number, photoId: number): Promise<Blob> => {
    return apiRequest<Blob>(ENDPOINTS.issues.staff.getPhoto(issueId, photoId), {
      method: "GET",
      responseType: "blob",
    });
  },

  claimIssue: async (id: number): Promise<IssueOut> => {
    return apiRequest<IssueOut>(ENDPOINTS.issues.staff.claim(id), {
      method: "POST",
    });
  },

  mapIssues: async (params: MapIssueParams): Promise<MapIssueOut[]> => {
    return apiRequest<MapIssueOut[]>(ENDPOINTS.issues.public.getMapIssues, {
      method: "GET",
      query: params,
      _skipAuth: true,
    });
  },

  getEvents: async (params: GetEventsParams): Promise<PagedLogEventOut> => {
    return apiRequest<PagedLogEventOut>(ENDPOINTS.issues.staff.getEvents, {
      method: "GET",
      query: params,
    });
  },
};
