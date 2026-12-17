export const ENDPOINTS = {
  auth: {
    login: "/auth/login",
    refresh: "/auth/refresh",
    me: "/auth/me",
  },

  staff: {
    listUsers: "/staff/users",
    createWorker: "/staff/users",
    changeRole: (id: number) => `/staff/users/${id}`,
  },

  rooms: {
    public: {
      search: "/rooms",
      get: (token: string) => `/rooms/${token}`,
      reportIssue: (token: string) => `/rooms/${token}/issues`,
      listBuildings: "/buildings",
    },

    staff: {
      list: "/staff/rooms",
      create: "/staff/rooms",
      update: (id: number) => `/staff/rooms/${id}`,
      delete: (id: number) => `/staff/rooms/${id}`,
      getQr: (id: number) => `/staff/rooms/${id}/qr`,
    },
  },

  issues: {
    public: {
      report: (token: string) => `/rooms/${token}/issues`,
      track: (token: string) => `/reports/${token}`,
      uploadPhoto: (token: string) => `/reports/${token}/photos`,
      getMapIssues: "/map/issues",
    },

    staff: {
      list: "/issues",
      get: (id: number) => `/issues/${id}`,
      update: (id: number) => `/issues/${id}`,
      addNote: (id: number) => `/issues/${id}/notes`,
      claim: (id: number) => `/issues/${id}/claim`,
      getPhoto: (issueId: number, photoId: number) =>
        `/issues/${issueId}/photos/${photoId}`,
      getEvents: "/events",
    },
  },
} as const;
