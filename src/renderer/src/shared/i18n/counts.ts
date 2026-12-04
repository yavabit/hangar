import type { Language } from "@common/utils/language";

type CountKind =
  | "project"
  | "folder"
  | "step"
  | "changedFile"
  | "unpushedCommit"
  | "commit"
  | "uncommittedChange"
  | "aliasConverted"
  | "aliasLocated";
type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
const forms: Record<Language, Record<CountKind, Forms>> = {
  ru: {
    project: {
      one: "проект",
      few: "проекта",
      many: "проектов",
      other: "проекта",
    },
    folder: { one: "папка", few: "папки", many: "папок", other: "папки" },
    step: { one: "шаг", few: "шага", many: "шагов", other: "шага" },
    changedFile: {
      one: "изменённый файл",
      few: "изменённых файла",
      many: "изменённых файлов",
      other: "изменённого файла",
    },
    unpushedCommit: {
      one: "коммит не отправлен",
      few: "коммита не отправлены",
      many: "коммитов не отправлено",
      other: "коммита не отправлено",
    },
    commit: {
      one: "коммит",
      few: "коммита",
      many: "коммитов",
      other: "коммита",
    },
    uncommittedChange: {
      one: "незакоммиченное изменение",
      few: "незакоммиченных изменения",
      many: "незакоммиченных изменений",
      other: "незакоммиченного изменения",
    },
    aliasConverted: {
      one: "проект переведён",
      few: "проекта переведены",
      many: "проектов переведено",
      other: "проекта переведено",
    },
    aliasLocated: {
      one: "проект лежит",
      few: "проекта лежат",
      many: "проектов лежат",
      other: "проекта лежат",
    },
  },
  en: {
    project: { one: "project", other: "projects" },
    folder: { one: "folder", other: "folders" },
    step: { one: "step", other: "steps" },
    changedFile: { one: "changed file", other: "changed files" },
    unpushedCommit: { one: "unpushed commit", other: "unpushed commits" },
    commit: { one: "commit", other: "commits" },
    uncommittedChange: {
      one: "uncommitted change",
      other: "uncommitted changes",
    },
    aliasConverted: { one: "project converted", other: "projects converted" },
    aliasLocated: { one: "project", other: "projects" },
  },
};
const rules = new Map<Language, Intl.PluralRules>();
export const formatCount = (
  kind: CountKind,
  count: number,
  language: Language,
): string => {
  let rule = rules.get(language);
  if (!rule) {
    rule = new Intl.PluralRules(language);
    rules.set(language, rule);
  }
  const options = forms[language][kind];
  return `${count} ${options[rule.select(count)] ?? options.other}`;
};
