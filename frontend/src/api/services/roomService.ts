// Housekeeping
import apiRequest from "../client";
import { ENDPOINTS } from "../endpoints";

import type {
  BuildingOut,
  RoomOut,
  CreateRoomRequest,
  ListRoomsParams,
  PagedRoomSearchOut,
  PagedStaffRoomOut,
  SearchRoomsParams,
  StaffRoomOut,
  UpdateRoomRequest,
} from "../types/room";

export const roomService = {
  searchRooms: async (
    params: SearchRoomsParams,
  ): Promise<PagedRoomSearchOut> => {
    return apiRequest<PagedRoomSearchOut>(ENDPOINTS.rooms.public.search, {
      method: "GET",
      query: params,
    });
  },

  getRoom: async (token: string): Promise<RoomOut> => {
    return apiRequest<RoomOut>(ENDPOINTS.rooms.public.get(token), {
      method: "GET",
    });
  },

  listRooms: async (params: ListRoomsParams): Promise<PagedStaffRoomOut> => {
    return apiRequest<PagedStaffRoomOut>(ENDPOINTS.rooms.staff.list, {
      method: "GET",
      query: params,
    });
  },

  createRoom: async (roomInfo: CreateRoomRequest): Promise<StaffRoomOut> => {
    return apiRequest<StaffRoomOut>(ENDPOINTS.rooms.staff.create, {
      method: "POST",
      body: JSON.stringify(roomInfo),
    });
  },

  updateRoom: async (
    id: number,
    roomInfo: UpdateRoomRequest,
  ): Promise<StaffRoomOut> => {
    return apiRequest<StaffRoomOut>(ENDPOINTS.rooms.staff.update(id), {
      method: "PATCH",
      body: JSON.stringify(roomInfo),
    });
  },

  deleteRoom: async (id: number): Promise<void> => {
    return apiRequest<void>(ENDPOINTS.rooms.staff.delete(id), {
      method: "DELETE",
    });
  },

  getRoomQr: async (id: number): Promise<Blob> => {
    return apiRequest<Blob>(ENDPOINTS.rooms.staff.getQr(id), {
      method: "GET",
      responseType: "blob",
    });
  },

  listBuildings: async (): Promise<BuildingOut[]> => {
    return apiRequest<BuildingOut[]>(ENDPOINTS.rooms.public.listBuildings, {
      method: "GET",
    });
  },
};
