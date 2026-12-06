"use client";

import type { ElementType, ReactNode } from "react";

import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  LoaderCircle,
  Server,
  ShieldCheck,
} from "lucide-react";

import { useSettings } from "@/hooks/settings/use-settings";

function Status({
  active,
  activeLabel,
  inactiveLabel,
}: {
  active: boolean;
  activeLabel: string;
  inactiveLabel: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        active ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
      }`}>
      {active ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <AlertCircle className="h-3.5 w-3.5" />
      )}

      {active ? activeLabel : inactiveLabel}
    </span>
  );
}

function SettingsCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: ElementType;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white">
      <div className="flex items-start gap-3 border-b border-gray-100 p-5">
        <div className="rounded-lg bg-blue-50 p-2">
          <Icon className="h-5 w-5 text-blue-600" />
        </div>

        <div>
          <h2 className="font-semibold text-gray-900">{title}</h2>
          <p className="mt-1 text-sm text-gray-500">{description}</p>
        </div>
      </div>

      <div className="space-y-4 p-5">{children}</div>
    </section>
  );
}

function SettingRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
      <span className="text-sm text-gray-600">{label}</span>

      <div className="text-sm font-medium text-gray-900">{value}</div>
    </div>
  );
}

export default function SettingsPanel() {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useSettings();

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center gap-3 text-sm text-gray-500">
        <LoaderCircle className="h-6 w-6 animate-spin" />
        Loading settings...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="font-medium text-red-700">Unable to load settings</p>

        <p className="mt-1 text-sm text-red-600">
          {error instanceof Error
            ? error.message
            : "Check that the backend is running."}
        </p>

        <button
          onClick={() => refetch()}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
            Settings
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Application configuration and service status.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          {isFetching ? "Refreshing..." : "Refresh status"}
        </button>
      </div>

      {/* AI Configuration */}
      <SettingsCard
        icon={Cpu}
        title="AI Configuration"
        description="AI provider configured on your backend server.">
        <SettingRow
          label="Provider"
          value={data.ai.provider === "openai" ? "OpenAI" : "Mock AI"}
        />

        <SettingRow label="Model" value={data.ai.model} />

        <SettingRow
          label="Configuration status"
          value={
            <Status
              active={data.ai.configured}
              activeLabel="Configured"
              inactiveLabel="Not configured"
            />
          }
        />

        <p className="rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-800">
          AI provider settings are controlled through backend environment
          variables. API credentials are not displayed in this dashboard.
        </p>
      </SettingsCard>

      {/* Document Processing */}
      <SettingsCard
        icon={FileText}
        title="Document Processing"
        description="Current document upload limits and supported formats.">
        <SettingRow
          label="Maximum file size"
          value={`${data.documents.maxFileSizeMb} MB`}
        />

        <SettingRow
          label="Maximum files per upload"
          value={data.documents.maxFilesPerUpload}
        />

        <div>
          <p className="mb-2 text-sm text-gray-600">Supported formats</p>

          <div className="flex flex-wrap gap-2">
            {data.documents.supportedFormats.map((format) => (
              <span
                key={format}
                className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                {format}
              </span>
            ))}
          </div>
        </div>
      </SettingsCard>

      {/* Database */}
      <SettingsCard
        icon={Database}
        title="Database"
        description="MongoDB connection status.">
        <SettingRow
          label="MongoDB"
          value={
            <Status
              active={data.database.connected}
              activeLabel="Connected"
              inactiveLabel="Disconnected"
            />
          }
        />
      </SettingsCard>

      {/* Application */}
      <SettingsCard
        icon={Server}
        title="Application"
        description="Runtime environment information.">
        <SettingRow label="Environment" value={data.environment} />

        <SettingRow
          label="Backend API"
          value={
            <Status
              active={true}
              activeLabel="Connected"
              inactiveLabel="Disconnected"
            />
          }
        />

        <SettingRow
          label="Settings service"
          value={
            <Status
              active={true}
              activeLabel="Available"
              inactiveLabel="Unavailable"
            />
          }
        />
      </SettingsCard>

      {/* Security */}
      <SettingsCard
        icon={ShieldCheck}
        title="Security"
        description="Credential and configuration protection.">
        <SettingRow label="API key exposure" value="Protected" />

        <SettingRow label="Provider configuration" value="Backend managed" />

        <p className="text-xs leading-5 text-gray-500">
          Never commit your backend .env file or expose your OpenAI API key
          through frontend environment variables.
        </p>
      </SettingsCard>

      {/* Footer */}
      <p className="text-xs leading-5 text-gray-500">
        Settings are currently displayed in read-only mode. Changes to AI
        provider or upload limits must be made through backend environment
        configuration.
      </p>
    </div>
  );
}
