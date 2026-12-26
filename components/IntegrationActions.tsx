"use client";
import ActionForm from "./ActionForm";
import { syncGoogle, disconnectGoogle } from "@/app/google-actions";
export default function IntegrationActions() {
  return (
    <div className="row">
      <ActionForm action={async () => syncGoogle()} label="Sync now">{null}</ActionForm>
      <ActionForm action={async () => disconnectGoogle()} label="Disconnect">{null}</ActionForm>
    </div>
  );
}
