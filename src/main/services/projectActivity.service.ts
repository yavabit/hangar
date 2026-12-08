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
Add-Type @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class HangarWindows {
  public delegate bool Callback(IntPtr handle, IntPtr data);
  [DllImport("user32.dll")] public static extern bool EnumWindows(Callback callback, IntPtr data);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr handle);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr handle, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr handle, out uint processId);
}
'@
$processes = @{}
Get-Process -Name 'Code','Code - Insiders','idea64','webstorm64' -ErrorAction SilentlyContinue | ForEach-Object { $processes[[uint32]$_.Id] = $_.ProcessName }
$windows = [System.Collections.Generic.List[object]]::new()
$callback = [HangarWindows+Callback] {
  param($handle, $data)
  if ([HangarWindows]::IsWindowVisible($handle)) {
    [uint32]$processId = 0
    [void][HangarWindows]::GetWindowThreadProcessId($handle, [ref]$processId)
    if ($processes.ContainsKey($processId)) {
      $title = [System.Text.StringBuilder]::new(2048)
      if ([HangarWindows]::GetWindowText($handle, $title, $title.Capacity) -gt 0) {
        $windows.Add(@{ name = $processes[$processId]; title = $title.ToString() })
      }
    }
  }
  return $true
}
[void][HangarWindows]::EnumWindows($callback, [IntPtr]::Zero)
$commands = @()
try {
  $commands = @(Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='bun.exe' OR Name='deno.exe' OR Name='python.exe' OR Name='pythonw.exe' OR Name='php.exe' OR Name='ruby.exe' OR Name='dotnet.exe' OR Name='java.exe' OR Name='go.exe'" | ForEach-Object { $_.CommandLine } | Where-Object { $_ })
} catch { }
@{ windows = @($windows.ToArray()); commands = $commands } | ConvertTo-Json -Compress -Depth 3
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
  private recentlyOpened = new Map<string, number>();
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private listeners = new Set<(value: ProjectActivity) => void>();
  get(): ProjectActivity {
    return this.activity;
  }
  onUpdate(listener: (value: ProjectActivity) => void): void {
    this.listeners.add(listener);
  }
  markIdeOpened(id: string): void {
    if (process.platform !== "win32") return;
    this.recentlyOpened.set(id, Date.now() + 15000);
    this.activity = {
      ...this.activity,
      [id]: {
        ...this.activity[id],
        ide: true,
        process: this.activity[id]?.process ?? false,
      },
    };
    this.listeners.forEach((listener) => listener(this.activity));
    for (const delay of [2500, 16000, 27000]) {
      const timer = setTimeout(() => void this.refresh(), delay);
      timer.unref();
    }
  }
  clearIdeOpened(id: string): void {
    this.recentlyOpened.delete(id);
    void this.refresh();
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
        const ide =
          (this.recentlyOpened.get(project.id) ?? 0) > Date.now() ||
          project.names.some(
            (name) => counts.get(name) === 1 && windowNames.has(name),
          );
        if ((this.recentlyOpened.get(project.id) ?? 0) <= Date.now())
          this.recentlyOpened.delete(project.id);
        const process = activeProcesses.has(project.id);
        if (ide || process) next[project.id] = { ide, process };
      }
      if (JSON.stringify(next) !== JSON.stringify(this.activity)) {
        this.activity = next;
        this.listeners.forEach((listener) => listener(next));
      }
    } catch {
      const recent: ProjectActivity = {};
      for (const [id, until] of this.recentlyOpened) {
        if (until > Date.now()) recent[id] = { ide: true, process: false };
        else this.recentlyOpened.delete(id);
      }
      if (JSON.stringify(recent) !== JSON.stringify(this.activity)) {
        this.activity = recent;
        this.listeners.forEach((listener) => listener(this.activity));
      }
    } finally {
      this.running = false;
    }
  }
}

export const ActivityService = new ProjectActivityService();
