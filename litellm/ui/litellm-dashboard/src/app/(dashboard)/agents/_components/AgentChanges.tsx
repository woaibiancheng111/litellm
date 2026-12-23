import { History, Inbox } from "lucide-react";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ChangeList } from "./ChangeList";
import { ChangeReview } from "./ChangeReview";
import type { AgentName } from "./changeRequests";

const statuses = ["proposed", "deployed", "rejected", "withdrawn", "all"] as const;

const params = {
  changes: parseAsStringLiteral(["queue", "history"] as const),
  changeId: parseAsString,
  historyAgent: parseAsString,
  changeStatus: parseAsStringLiteral(statuses),
};

type AgentChangesProps = {
  /** A full admin reviews everyone's changes and can restore versions. Anyone else sees their own. */
  admin: boolean;
  agents: readonly AgentName[];
  onDeployed: (agentId: string) => void;
};

export default function AgentChanges({ admin, agents, onDeployed }: AgentChangesProps) {
  const { t } = useTranslation("translation", { keyPrefix: "agents.changes" });
  const [{ changes, changeId, changeStatus, historyAgent }, update] = useQueryStates(params);
  const [returnTo, setReturnTo] = useState<string>();
  const history = admin && changes === "history";
  const status = changeStatus ?? (admin ? "proposed" : "all");
  const open = (id: string) => void update({ changeId: id });
  const show = (view: "queue" | "history") => {
    setReturnTo(undefined);
    void update({ changes: view, changeId: null });
  };
  const back = (from: string) => {
    setReturnTo(from);
    void update({ changeId: null });
  };
  const list = { focusId: returnTo, onSelect: open };
  return (
    <>
      <Button variant="outline" onClick={() => show("queue")}>
        <Inbox />
        {admin ? t("queue") : t("mine")}
      </Button>
      <Dialog open={changes !== null} onOpenChange={(next) => !next && void update(null)}>
        <DialogContent className="max-h-[90dvh] grid-cols-1 overflow-auto p-4 sm:max-w-2xl sm:p-6">
          <DialogHeader className="min-w-0 pr-8">
            <DialogTitle>{admin ? t("queue") : t("mine")}</DialogTitle>
            <DialogDescription>{admin ? t("queueHint") : t("mineHint")}</DialogDescription>
          </DialogHeader>
          {changeId ? (
            <>
              <Button autoFocus variant="link" className="w-fit px-0" onClick={() => back(changeId)}>
                {t("back")}
              </Button>
              <ChangeReview
                key={changeId}
                id={changeId}
                admin={admin}
                agents={agents}
                onOpen={open}
                onAgentChanged={onDeployed}
              />
            </>
          ) : (
            <div className="grid min-w-0 gap-3">
              {admin && (
                <div className="flex gap-2">
                  <Button
                    variant={history ? "ghost" : "secondary"}
                    aria-pressed={!history}
                    onClick={() => show("queue")}
                  >
                    <Inbox />
                    {t("requests")}
                  </Button>
                  <Button
                    variant={history ? "secondary" : "ghost"}
                    aria-pressed={history}
                    onClick={() => show("history")}
                  >
                    <History />
                    {t("versions")}
                  </Button>
                </div>
              )}
              {history ? (
                <>
                  <AgentPicker
                    selected={historyAgent}
                    agents={agents}
                    onPick={(agent) => void update({ historyAgent: agent })}
                  />
                  {historyAgent && <ChangeList {...list} status="deployed" resourceId={historyAgent} />}
                </>
              ) : (
                <>
                  <label className="flex items-center gap-2">
                    {t("show")}
                    <select
                      className="h-9 rounded-md border bg-background px-2 text-sm"
                      value={status}
                      onChange={(e) => {
                        setReturnTo(undefined);
                        void update({ changeStatus: statuses.find((item) => item === e.target.value) ?? null });
                      }}
                    >
                      {statuses.map((item) => (
                        <option key={item} value={item}>
                          {item === "all" ? t("all") : t(`state.${item}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <ChangeList {...list} status={status === "all" ? undefined : status} />
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

type AgentPickerProps = { selected: string | null; agents: readonly AgentName[]; onPick: (agentId: string) => void };

// A box rather than a list of the agents, so that the versions of a deleted one can still be read by its ID.
function AgentPicker({ selected, agents, onPick }: AgentPickerProps) {
  const { t } = useTranslation("translation", { keyPrefix: "agents.changes" });
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("agent");
    if (typeof value === "string" && value.trim()) onPick(value.trim());
  }
  return (
    <form className="grid min-w-0 gap-1" onSubmit={submit}>
      <label htmlFor="history-agent">{t("agentId")}</label>
      <div className="flex gap-2">
        <Input name="agent" id="history-agent" required list="history-agents" defaultValue={selected ?? ""} />
        <datalist id="history-agents">
          {agents.map((agent) => (
            <option key={agent.agent_id} value={agent.agent_id}>
              {agent.agent_name}
            </option>
          ))}
        </datalist>
        <Button type="submit">{t("view")}</Button>
      </div>
    </form>
  );
}
