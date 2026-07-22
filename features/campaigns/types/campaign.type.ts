export type CampaignTemplateType = "new_arrival" | "promotion" | "newsletter";

export type CampaignStatus =
  | "draft"
  | "scheduled"
  | "sending"
  | "sent"
  | "failed";

export type CampaignAudienceType = "all" | "customers" | "subscribers";

export type CampaignBlockWidth = "full" | "half";

export type CampaignBlock = {
  imageUrl: string;
  linkUrl?: string | null;
  width: CampaignBlockWidth;
};

export type CampaignContent = {
  blocks: CampaignBlock[];
};

export type Campaign = {
  id: string;
  companyId: string;
  storeId: string;
  channel: string;
  templateType: CampaignTemplateType;
  status: CampaignStatus;
  audienceType: CampaignAudienceType;
  subject: string;
  previewText: string | null;
  contentJson: string | null;
  scheduledAt: string | null;
  sentAt: string | null;
  sentCount: number;
  openCount: number;
  clickCount: number;
  unsubscribeCount: number;
  resendBatchId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ListCampaignsParams = {
  storeId: string;
  status?: CampaignStatus;
  search?: string;
  limit?: number;
  offset?: number;
};

export type CreateCampaignPayload = {
  storeId: string;
  templateType: CampaignTemplateType;
  audienceType?: CampaignAudienceType;
  subject: string;
  previewText?: string | null;
  contentJson?: string | null;
};

export type UpdateCampaignPayload = Partial<{
  templateType: CampaignTemplateType;
  audienceType: CampaignAudienceType;
  subject: string;
  previewText: string | null;
  contentJson: string | null;
  scheduledAt: string | null;
}>;
