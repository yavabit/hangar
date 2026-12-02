import { execFile } from "child_process";
import { basename, isAbsolute } from "path";
import type { ProjectActivity } from "../../shared/api/api.types";
import { ProjectsStorage } from "../storage/projects.storage";
import { ProjectService } from "./projects.service";

type Snapshot = {
  windows: { name: string; title: string }[];
  commands: string[];
};
const INTERVAL_MS = 15000;
const POWERSHELL = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$windows = @(Get-Process -Name 'Code','Code - Insiders','idea64','webstorm64' -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle } | ForEach-Object { @{ name = $_.ProcessName; title = $_.MainWindowTitle } })
$commands = @(Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='bun.exe' OR Name='deno.exe' OR Name='python.exe' OR Name='pythonw.exe' OR Name='php.exe' OR Name='ruby.exe' OR Name='dotnet.exe' OR Name='java.exe' OR Name='go.exe'" | ForEach-Object { $_.CommandLine } | Where-Object { $_ })
@{ windows = $windows; commands = $commands } | ConvertTo-Json -Compress -Depth 3
`;

const normalize = (value: string): string =>
  value.replace(/\\/g, "/").toLowerCase();
const windowProjectName = (window: {
  name: string;
  title: string;
}): string | undefined => {
  const parts = window.title
    .toLowerCase()
    .split(/\s+[-–—]\s+/)
    .map((part) => part.trim().replace(/\s+\(workspace\)$/, ""));
  if (window.name.toLowerCase().startsWith("code")) {
    if (
      parts.length < 2 ||
      !parts[parts.length - 1].includes("visual studio code")
    )
      return undefined;
    return parts[parts.length - 2];
  }
  return parts.length >= 2 ? parts[0] : undefined;
};
const pathInCommand = (command: string, path: string): boolean => {
  let index = command.indexOf(path);
  while (index !== -1) {
    const before = command[index - 1];
    const after = command[index + path.length];
    if (
      (!before || /[\s"'=]/.test(before)) &&
      (!after || after === "/" || /[\s"']/.test(after))
    )
      return true;
    index = command.indexOf(path, index + 1);
  }
  return false;
};

class ProjectActivityService {
  private activity: ProjectActivity = {};
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private listeners = new Set<(value: ProjectActivity) => void>();
  get(): ProjectActivity {
    return this.activity;
  }
  onUpdate(listener: (value: ProjectActivity) => void): void {
    this.listeners.add(listener);
  }
  start(isVisible: () => boolean): void {
    if (process.platform !== "win32" || this.timer) return;
    this.timer = setInterval(() => {
      if (isVisible()) void this.refresh();
    }, INTERVAL_MS);
  }
  async refresh(): Promise<void> {
    if (process.platform !== "win32" || this.running) return;
    this.running = true;
    try {
      const output = await new Promise<string>((resolve, reject) => {
        execFile(
          "powershell.exe",
          [
            "-NoProfile",
            "-NonInteractive",
            "-EncodedCommand",
            Buffer.from(POWERSHELL, "utf16le").toString("base64"),
          ],
          { windowsHide: true, timeout: 10000, maxBuffer: 4 * 1024 * 1024 },
          (error, stdout) => (error ? reject(error) : resolve(stdout)),
        );
      });
      const snapshot = JSON.parse(output) as Snapshot;
      if (!Array.isArray(snapshot.windows) || !Array.isArray(snapshot.commands))
        return;
      const projects = ProjectsStorage.getAll().map((project) => {
        const path = ProjectService.resolvePath(project.path);
        return {
          id: project.id,
          path: isAbsolute(path) ? normalize(path).replace(/\/+$/, "") : "",
          names: [
            ...new Set(
              [project.name, basename(path)]
                .map((name) => name.toLowerCase().trim())
                .filter(Boolean),
            ),
          ],
        };
      });
      const counts = new Map<string, number>();
      for (const project of projects)
        for (const name of project.names)
          counts.set(name, (counts.get(name) ?? 0) + 1);
      const windowNames = new Set(
        snapshot.windows
          .map(windowProjectName)
          .filter((name): name is string => !!name),
      );
      const activeProcesses = new Set<string>();
      for (const line of snapshot.commands) {
        const command = normalize(line);
        const matches = projects.filter(
          (project) => project.path && pathInCommand(command, project.path),
        );
        for (const match of matches) {
          if (
            !matches.some(
              (other) =>
                other.path.length > match.path.length &&
                other.path.startsWith(match.path + "/"),
            )
          ) {
            activeProcesses.add(match.id);
          }
        }
      }
      const next: ProjectActivity = {};
      for (const project of projects) {
        const ide = project.names.some(
          (name) => counts.get(name) === 1 && windowNames.has(name),
        );
        const process = activeProcesses.has(project.id);
        if (ide || process) next[project.id] = { ide, process };
      }
      if (JSON.stringify(next) !== JSON.stringify(this.activity)) {
        this.activity = next;
        this.listeners.forEach((listener) => listener(next));
      }
    } catch {
      if (Object.keys(this.activity).length) {
        this.activity = {};
        this.listeners.forEach((listener) => listener(this.activity));
      }
    } finally {
      this.running = false;
    }
  }
}

export const ActivityService = new ProjectActivityService();
