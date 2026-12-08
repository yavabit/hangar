import { FC, useEffect, useReducer, useState } from "react";
import { Tooltip } from "@renderer/shared/components/UI/Tooltip/Tooltip";
import {
  FolderPlus,
  ArrowDownToLine,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  SquareTerminal,
  Star,
  TriangleAlert,
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useAppStore } from "@renderer/store/app.store";
import { useUiStore } from "@renderer/store/ui.store";
import { useFolders } from "@renderer/shared/hooks/useFolders";
import { ThemeSwitcher } from "@renderer/shared/components/ThemeSwitcher/ThemeSwitcher";
import { AddOrEditFolderModal } from "@renderer/pages/Projects/components/Modals/AddFolderModal";
import { formatRelativeTime } from "@renderer/shared/utils/relativeTime";
import {
  useLanguage,
  useTranslation,
} from "@renderer/shared/hooks/useTranslation";
import { SidebarFolders } from "./SidebarFolders";
import { projectsApi } from "@renderer/shared/api/projects.api";

const NOW_TICK_MS = 30_000;
const EMPTY_ALIASES: NonNullable<
  ReturnType<typeof useAppStore.getState>["settings"]["common"]["pathAliases"]
> = [];

const MissingAliases: FC<{ collapsed: boolean }> = ({ collapsed }) => {
  const t = useTranslation();
  const aliases = useAppStore(
    (s) => s.settings.common.pathAliases ?? EMPTY_ALIASES,
  );
  const [missing, setMissing] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    const check = (): void => {
      void Promise.all(
        aliases.map(async (alias) => {
          try {
            return (await projectsApi.inspectPath(alias.path)).exists
              ? null
              : alias.alias;
          } catch {
            return alias.alias;
          }
        }),
      ).then((result) => {
        if (active)
          setMissing(result.filter((item): item is string => item !== null));
      });
    };
    check();
    window.addEventListener("focus", check);
    return () => {
      active = false;
      window.removeEventListener("focus", check);
    };
  }, [aliases]);
  if (!missing.length) return null;
  const label = `${t("aliasMissingShort")}: ${missing.join(", ")}`;
  return (
    <Tooltip title={label} placement="right">
      <NavLink to="/settings" className="sidebar__item" aria-label={label}>
        <TriangleAlert size={16} color="var(--warning)" />
        {!collapsed && (
          <span className="sidebar__item-label">{t("aliasMissingShort")}</span>
        )}
      </NavLink>
    </Tooltip>
  );
};

type NavItemProps = {
  to: string;
  icon: React.ReactNode;
  label: string;
  count?: number;
  active?: boolean;
  collapsed: boolean;
};

const NavItem: FC<NavItemProps> = ({
  to,
  icon,
  label,
  count,
  active,
  collapsed,
}) => (
  <Tooltip title={collapsed ? label : undefined} placement="right">
    <NavLink
      to={to}
      className={({ isActive }) =>
        `sidebar__item ${(active ?? isActive) ? "sidebar__item--active" : ""}`
      }
      end
    >
      <span className="sidebar__item-icon">{icon}</span>
      {!collapsed && (
        <>
          <span className="sidebar__item-label">{label}</span>
          {count !== undefined && count > 0 && (
            <span className="sidebar__count">{count}</span>
          )}
        </>
      )}
    </NavLink>
  </Tooltip>
);

/** Время последней полной проверки статусов, обновляется раз в полминуты */
const StatusLine: FC = () => {
  const t = useTranslation();
  const checkedAt = useAppStore((s) => s.checkedAt);
  const language = useLanguage();
  const [, rerender] = useReducer((tick: number) => tick + 1, 0);

  useEffect(() => {
    const timer = setInterval(rerender, NOW_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="sidebar__status">
      <span
        className={`sidebar__status-dot ${checkedAt ? "" : "sidebar__status-dot--pending"}`}
      />
      {checkedAt
        ? `${t("statusesUpdated")} ${formatRelativeTime(checkedAt, language)}`
        : t("checkingProjects")}
    </div>
  );
};

export const Sidebar: FC = () => {
  const t = useTranslation();
  const { pathname } = useLocation();
  const projects = useAppStore((s) => s.projects);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const { addFolder } = useFolders();
  const [folderModalOpen, setFolderModalOpen] = useState(false);

  const hasUpdate = useAppStore(
    (s) =>
      s.previewUpdate ||
      s.update.state === "available" ||
      s.update.state === "ready",
  );

  const favoritesCount = projects.filter((p) => p.isFavorite).length;

  return (
    <aside className={`sidebar glass ${collapsed ? "sidebar--collapsed" : ""}`}>
      <nav className="sidebar__nav" aria-label={t("sections")}>
        <NavItem
          to="/"
          icon={
            <LayoutGrid
              className="sidebar__icon-projects"
              size={16}
              strokeWidth={1.9}
            />
          }
          label={t("projects")}
          count={projects.length}
          active={pathname === "/"}
          collapsed={collapsed}
        />
        <NavItem
          to="/fav"
          icon={
            <Star
              className="sidebar__icon-favorites"
              size={16}
              strokeWidth={1.9}
            />
          }
          label={t("favorites")}
          count={favoritesCount}
          collapsed={collapsed}
        />
        <NavItem
          to="/scripts"
          icon={
            <SquareTerminal
              className="sidebar__icon-scripts"
              size={16}
              strokeWidth={1.9}
            />
          }
          label={t("scripts")}
          collapsed={collapsed}
        />
      </nav>

      <div className="sidebar__section">
        <SidebarFolders
          collapsed={collapsed}
          createButton={
            <Tooltip title={t("newFolder")}>
              <button
                type="button"
                className="sidebar__icon-button"
                aria-label={t("newFolder")}
                onClick={() => setFolderModalOpen(true)}
              >
                <FolderPlus size={14} strokeWidth={1.9} />
              </button>
            </Tooltip>
          }
        />
      </div>

      <div className="sidebar__footer">
        <MissingAliases collapsed={collapsed} />
        {hasUpdate && (
          <Tooltip
            title={collapsed ? t("updateAvailable") : undefined}
            placement="right"
          >
            <NavLink
              to="/settings#updates"
              className="sidebar__item sidebar__update"
              aria-label={t("updateApplication")}
            >
              <ArrowDownToLine size={16} />
              {!collapsed && (
                <span className="sidebar__item-label">
                  {t("updateApplication")}
                </span>
              )}
            </NavLink>
          </Tooltip>
        )}
        <nav
          className="sidebar__nav sidebar__nav--bottom"
          aria-label={t("settings")}
        >
          <NavItem
            to="/settings"
            icon={<Settings size={16} strokeWidth={1.9} />}
            label={t("settings")}
            collapsed={collapsed}
          />
        </nav>
        <div className="sidebar__theme">
          <ThemeSwitcher compact={collapsed} />
        </div>
        <StatusLine />
        <Tooltip
          title={collapsed ? t("expand") : t("collapse")}
          placement="right"
        >
          <button
            type="button"
            className="sidebar__icon-button sidebar__collapse"
            aria-label={collapsed ? t("expandSidebar") : t("collapseSidebar")}
            onClick={toggleSidebar}
          >
            {collapsed ? (
              <PanelLeftOpen size={16} strokeWidth={1.9} />
            ) : (
              <>
                <span>{t("collapse")}</span>
                <PanelLeftClose size={16} strokeWidth={1.9} />
              </>
            )}
          </button>
        </Tooltip>
      </div>

      <AddOrEditFolderModal
        isOpen={folderModalOpen}
        onFinish={(values) => void addFolder(values)}
        onClose={() => setFolderModalOpen(false)}
      />
    </aside>
  );
};
