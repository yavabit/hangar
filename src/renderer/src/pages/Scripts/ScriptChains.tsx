import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";
import { FC, useEffect, useState } from "react";
import { Button, Input, Modal, Switch } from "antd";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  ListOrdered,
  Pencil,
  Play,
  Plus,
  Square,
  Trash2,
} from "lucide-react";
import type { Script, ScriptChain } from "@schemas/store.schema";
import type { ChainStatus } from "@common/api/api.types";
import { getIpcErrorMessage } from "@renderer/shared/utils/ipcError";
import { EmptyState } from "@renderer/shared/components/EmptyState/EmptyState";
import { CardAction } from "@renderer/shared/components/UI/CardAction/CardAction";
import { formatCount } from "@renderer/shared/i18n/counts";

const withOccurrenceKeys = (
  ids: string[],
): { id: string; key: string; index: number }[] => {
  const counts = new Map<string, number>();
  return ids.map((id, index) => {
    const occurrence = (counts.get(id) ?? 0) + 1;
    counts.set(id, occurrence);
    return { id, index, key: `${id}:${occurrence}` };
  });
};

export const ScriptChains: FC<{
  scripts: Script[];
  onOpenScript: (script: Script) => void;
}> = ({ scripts, onOpenScript }) => {
  const t = useTranslation();
  const language = useLanguage();
  const [chains, setChains] = useState<ScriptChain[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [statuses, setStatuses] = useState<ChainStatus[]>([]);
  const [draft, setDraft] = useState<ScriptChain | null>(null);
  const [error, setError] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [scriptQuery, setScriptQuery] = useState("");
  const [chainQuery, setChainQuery] = useState("");
  const [now, setNow] = useState(0);
  const [modal, modalContext] = Modal.useModal();

  const moveStep = (from: number, to: number): void => {
    if (!draft || from === to || to < 0 || to >= draft.scriptIds.length) return;
    const ids = [...draft.scriptIds];
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    const flags = draft.scriptIds.map(
      (id, i) =>
        draft.closeAfterRun?.[i] ??
        scripts.find((s) => s.id === id)?.closeAfterRun ??
        false,
    );
    const [flag] = flags.splice(from, 1);
    flags.splice(to, 0, flag);
    setDraft({ ...draft, scriptIds: ids, closeAfterRun: flags });
  };

  useEffect(() => {
    void window.api.chains
      .list()
      .then((items) => {
        setChains(items);
        setLoaded(true);
      })
      .catch((e: unknown) => setError(getIpcErrorMessage(e)));
    void window.api.chains.status().then(setStatuses);
    return window.api.chains.onStatus((next) => {
      setStatuses(next);
      void window.api.chains
        .list()
        .then(setChains)
        .catch(() => undefined);
    });
  }, []);

  useEffect(() => {
    const acknowledge = (): void => {
      if (!document.hasFocus()) return;
      for (const status of statuses) {
        if (status.state === "success" && !status.seenAt)
          void window.api.chains.acknowledge(status.id);
      }
    };
    acknowledge();
    window.addEventListener("focus", acknowledge);
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.removeEventListener("focus", acknowledge);
      window.clearInterval(timer);
    };
  }, [statuses]);

  const act = async (action: () => Promise<unknown>): Promise<void> => {
    try {
      setError("");
      await action();
    } catch (e) {
      setError(getIpcErrorMessage(e));
    }
  };

  return (
    <section className="script-chains">
      {modalContext}
      <div className="script-chains__heading">
        <Input.Search
          allowClear
          placeholder={t("chainSearch")}
          aria-label={t("chainSearch")}
          value={chainQuery}
          onChange={(e) => setChainQuery(e.target.value)}
        />
        <Button
          type="primary"
          icon={<Plus size={15} />}
          onClick={() =>
            setDraft({ id: crypto.randomUUID(), name: "", scriptIds: [] })
          }
        >
          {t("chainCreate")}
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
      {loaded && chains.length === 0 && (
        <div className="glass scripts-page__empty">
          <EmptyState
            title={t("chainEmpty")}
            description={t("chainEmptyHint")}
          />
        </div>
      )}
      {chains.length > 0 &&
        !chains.some((chain) =>
          `${chain.name} ${chain.description ?? ""}`
            .toLocaleLowerCase()
            .includes(chainQuery.trim().toLocaleLowerCase()),
        ) && (
          <EmptyState
            title={t("nothingFound")}
            description={t("tryDifferentQuery")}
          />
        )}
      <div className="script-chains__grid">
        {chains
          .filter((chain) =>
            `${chain.name} ${chain.description ?? ""}`
              .toLocaleLowerCase()
              .includes(chainQuery.trim().toLocaleLowerCase()),
          )
          .map((chain) => {
            const status = statuses.find((item) => item.id === chain.id);
            const running = status?.state === "running";
            const showSuccess =
              status?.state === "success" &&
              (!status.seenAt || now - status.seenAt < 10000);
            return (
              <article className="script-chains__card glass" key={chain.id}>
                <div className="script-chains__card-heading">
                  <span className="script-chains__card-icon">
                    <ListOrdered size={16} />
                  </span>
                  <div>
                    <strong>{chain.name}</strong>
                    <small>
                      {formatCount("step", chain.scriptIds.length, language)}
                    </small>
                  </div>
                </div>
                {chain.description && (
                  <p
                    className="script-chains__description"
                    title={chain.description}
                  >
                    {chain.description}
                  </p>
                )}
                <ol className="script-chains__steps">
                  {withOccurrenceKeys(chain.scriptIds).map(
                    ({ id, index, key }) => (
                      <li key={key}>
                        <span className="script-chains__step-number">
                          {index + 1}
                        </span>
                        {scripts.find((s) => s.id === id) ? (
                          <button
                            type="button"
                            className="script-chains__script-link"
                            onClick={() => {
                              const script = scripts.find((s) => s.id === id);
                              if (script) onOpenScript(script);
                            }}
                          >
                            {scripts.find((s) => s.id === id)?.name}
                          </button>
                        ) : (
                          <span>{t("chainDeletedScript")}</span>
                        )}
                        {running && status.index === index
                          ? ` · ${t("chainRunning").toLowerCase()}`
                          : ""}
                      </li>
                    ),
                  )}
                </ol>
                {status &&
                (running ||
                  showSuccess ||
                  status.state === "error" ||
                  status.state === "stopped") ? (
                  <div
                    className={`script-chains__status script-chains__status--${status.state}`}
                  >
                    <span />
                    {
                      {
                        running: t("chainRunning"),
                        success: t("chainDone"),
                        error: t("chainError"),
                        stopped: t("chainStopped"),
                      }[status.state]
                    }
                    {status.message && `: ${status.message}`}
                  </div>
                ) : (
                  <div className="script-chains__last-run">
                    {chain.lastRunAt
                      ? `${t("chainLastRun")}: ${new Date(chain.lastRunAt).toLocaleString(language === "ru" ? "ru-RU" : "en-US")}`
                      : t("chainNever")}
                  </div>
                )}
                <div className="script-chains__actions">
                  {running ? (
                    <CardAction
                      title={t("stop")}
                      label={t("stop")}
                      icon={<Square size={14} />}
                      onClick={() =>
                        void act(() => window.api.chains.stop(chain.id))
                      }
                    />
                  ) : (
                    <CardAction
                      title={t("run")}
                      label={t("run")}
                      variant="primary"
                      icon={<Play size={14} />}
                      onClick={() =>
                        void act(() => window.api.chains.run(chain.id))
                      }
                    />
                  )}
                  <CardAction
                    title={t("edit")}
                    icon={<Pencil size={14} />}
                    disabled={running}
                    onClick={() =>
                      setDraft({ ...chain, scriptIds: [...chain.scriptIds] })
                    }
                  />
                  <CardAction
                    title={t("delete")}
                    variant="danger"
                    icon={<Trash2 size={14} />}
                    disabled={running}
                    onClick={() =>
                      modal.confirm({
                        title: `${t("delete")} «${chain.name}»?`,
                        content: t("chainDeleteHint"),
                        okText: t("delete"),
                        cancelText: t("cancel"),
                        okButtonProps: { danger: true },
                        onOk: () =>
                          act(async () =>
                            setChains(await window.api.chains.remove(chain.id)),
                          ),
                      })
                    }
                  />
                </div>
              </article>
            );
          })}
      </div>
      <Modal
        title={t("chainTitle")}
        width={760}
        styles={{ body: { maxHeight: "65vh", overflowY: "auto" } }}
        open={!!draft}
        onCancel={() => setDraft(null)}
        okText={t("save")}
        okButtonProps={{
          disabled: !draft?.name.trim() || !draft.scriptIds.length,
        }}
        onOk={() => {
          if (draft)
            void act(async () => {
              setChains(await window.api.chains.save(draft));
              setDraft(null);
            });
        }}
      >
        {draft && (
          <div className="script-chains__editor">
            <Input
              aria-label={t("chainName")}
              placeholder={t("chainName")}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              maxLength={120}
            />
            <Input.TextArea
              aria-label={t("chainDescription")}
              placeholder={t("optionalDescription")}
              value={draft.description ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
              maxLength={2000}
              autoSize={{ minRows: 2, maxRows: 4 }}
            />
            <div className="script-chains__columns">
              <div className="script-chains__library">
                <strong>{t("chainAvailable")}</strong>
                <Input.Search
                  allowClear
                  placeholder={t("chainFind")}
                  aria-label={t("chainFindLabel")}
                  value={scriptQuery}
                  onChange={(e) => setScriptQuery(e.target.value)}
                />
                <div className="script-chains__library-list">
                  {scripts
                    .filter((s) =>
                      s.name
                        .toLocaleLowerCase()
                        .includes(scriptQuery.trim().toLocaleLowerCase()),
                    )
                    .map((s) => (
                      <button
                        type="button"
                        className="script-chains__library-item"
                        key={s.id}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            scriptIds: [...draft.scriptIds, s.id],
                            closeAfterRun: [
                              ...draft.scriptIds.map(
                                (id, i) =>
                                  draft.closeAfterRun?.[i] ??
                                  scripts.find((item) => item.id === id)
                                    ?.closeAfterRun ??
                                  false,
                              ),
                              s.closeAfterRun ?? false,
                            ],
                          })
                        }
                      >
                        <span title={s.name}>{s.name}</span>
                        <Plus size={16} aria-label={t("add")} />
                      </button>
                    ))}
                  {!scripts.length && <span>{t("chainAddFirst")}</span>}
                </div>
                <small>{t("chainClickHint")}</small>
              </div>
              <div className="script-chains__sequence">
                <strong>{t("chainOrder")}</strong>
                <small>{t("chainMoveHint")}</small>
                {!draft.scriptIds.length && (
                  <div className="script-chains__placeholder">
                    {t("chainFirstStep")}
                  </div>
                )}
                {withOccurrenceKeys(draft.scriptIds).map(
                  ({ id, index, key }) => (
                    <div
                      className={`script-chains__step ${dragIndex === index ? "script-chains__step--dragging" : ""} ${overIndex === index && dragIndex !== index ? "script-chains__step--over" : ""}`}
                      key={key}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", String(index));
                        setDragIndex(index);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setOverIndex(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        setOverIndex(index);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex === null || dragIndex === index) return;
                        moveStep(dragIndex, index);
                        setDragIndex(null);
                        setOverIndex(null);
                      }}
                    >
                      <GripVertical size={16} />
                      <span className="script-chains__step-name">
                        {scripts.find((s) => s.id === id)?.name ??
                          t("chainDeletedScript")}
                      </span>
                      <label className="script-chains__close-after">
                        <Switch
                          size="small"
                          aria-label={`${t("chainCloseLabel")}: ${scripts.find((s) => s.id === id)?.name ?? t("chainScript")}`}
                          checked={
                            draft.closeAfterRun?.[index] ??
                            scripts.find((s) => s.id === id)?.closeAfterRun ??
                            false
                          }
                          onChange={(value) => {
                            const flags = draft.scriptIds.map(
                              (scriptId, i) =>
                                draft.closeAfterRun?.[i] ??
                                scripts.find((s) => s.id === scriptId)
                                  ?.closeAfterRun ??
                                false,
                            );
                            flags[index] = value;
                            setDraft({ ...draft, closeAfterRun: flags });
                          }}
                        />
                        {t("chainClose")}
                      </label>
                      <Button
                        type="text"
                        size="small"
                        disabled={index === 0}
                        aria-label={t("chainMoveUp")}
                        icon={<ArrowUp size={14} />}
                        onClick={() => moveStep(index, index - 1)}
                      />
                      <Button
                        type="text"
                        size="small"
                        disabled={index === draft.scriptIds.length - 1}
                        aria-label={t("chainMoveDown")}
                        icon={<ArrowDown size={14} />}
                        onClick={() => moveStep(index, index + 1)}
                      />
                      <Button
                        type="text"
                        size="small"
                        aria-label={t("chainRemoveStep")}
                        icon={<Trash2 size={14} />}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            scriptIds: draft.scriptIds.filter(
                              (_, i) => i !== index,
                            ),
                            closeAfterRun: draft.scriptIds
                              .map(
                                (scriptId, i) =>
                                  draft.closeAfterRun?.[i] ??
                                  scripts.find((s) => s.id === scriptId)
                                    ?.closeAfterRun ??
                                  false,
                              )
                              .filter((_, i) => i !== index),
                          })
                        }
                      />
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
};
