import { apiClient } from "./client";

export interface AppSettings {
  ai: {
    provider: "openai" | "mock";
    model: string;
    configured: boolean;
  };
  documents: {
    maxFileSizeMb: number;
    maxFilesPerUpload: number;
    supportedFormats: string[];
  };
  database: {
    connected: boolean;
  };
  environment: string;
}

interface SettingsResponse {
  success: boolean;
  data: AppSettings;
}

export const settingsApi = {
  get: async (): Promise<AppSettings> => {
    const response = await apiClient.get<SettingsResponse>("/settings");

    return response.data;
  },
};
