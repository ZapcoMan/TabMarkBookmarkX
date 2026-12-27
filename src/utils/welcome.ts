export const DEFAULT_WELCOME_USER_NAME = 'Friend';
export const MAX_WELCOME_USER_NAME_LENGTH = 24;
export const MAX_WELCOME_MESSAGE_LENGTH = 80;

export interface WelcomeMessageOptions {
  enabled: boolean;
  template?: string | null;
  greeting: string;
  userName: string;
}

export interface WelcomeTemplateVariables {
  greeting: string;
  name: string;
}

export function formatWelcomeTemplate(template: string, variables: WelcomeTemplateVariables): string {
  return template
    .split('{greeting}')
    .join(variables.greeting)
    .split('{name}')
    .join(variables.name);
}

export function resolveWelcomeUserName(
  customUserName?: string | null,
  legacyUserName?: string | null,
  defaultName: string = DEFAULT_WELCOME_USER_NAME,
): string {
  const trimmedCustom = (customUserName ?? '').trim();
  if (trimmedCustom) return trimmedCustom.slice(0, MAX_WELCOME_USER_NAME_LENGTH);
  const trimmedLegacy = (legacyUserName ?? '').trim();
  if (trimmedLegacy) return trimmedLegacy.slice(0, MAX_WELCOME_USER_NAME_LENGTH);
  return defaultName;
}

export function resolveWelcomeMessage(options: WelcomeMessageOptions): string {
  const { enabled, template, greeting, userName } = options;
  const fallback = `${greeting}, ${userName}!`;
  if (!enabled) return fallback;
  const trimmedTemplate = (template ?? '').trim();
  if (!trimmedTemplate) return fallback;
  const rendered = formatWelcomeTemplate(trimmedTemplate, { greeting, name: userName }).trim();
  return rendered || fallback;
}
