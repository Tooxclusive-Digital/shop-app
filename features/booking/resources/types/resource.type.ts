export type BookingResource = {
  id: string;
  name: string;
  role: string | null;
  avatarMediaId: string | null;
  avatarUrl: string | null;
  timezone: string;
  isActive: boolean;
};

export type BookingResourceWithServices = BookingResource & {
  serviceIds: string[];
};

export type CreateResourcePayload = {
  storeId: string;
  name: string;
  role?: string;
  avatarMediaId?: string;
  timezone?: string;
  isActive?: boolean;
  serviceIds?: string[];
};

export type UpdateResourcePayload = Partial<Omit<CreateResourcePayload, "storeId">>;

export type WeeklyHoursSlot = {
  id: string;
  resourceId: string;
  dayOfWeek: number; // 0-6, 0 = Sunday
  startTime: string; // "09:00"
  endTime: string; // "18:00"
  isActive: boolean;
};

export type SetWeeklyHoursPayload = {
  slots: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isActive?: boolean;
  }[];
};

export type DateOverride = {
  id: string;
  resourceId: string;
  date: string; // "2026-12-25"
  isClosed: boolean;
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
};

export type CreateDateOverridePayload = {
  date: string;
  isClosed?: boolean;
  startTime?: string;
  endTime?: string;
  reason?: string;
};
