import { ENV_VARIABLES, type EnvVariable } from './variables';

const NEED: Record<NonNullable<EnvVariable['required']>, string> = {
  always: 'needed',
  production: 'needed in production',
  advised: 'advised in production',
};

const describe = ({ purpose, required, secret, minLength }: EnvVariable): string => {
  const notes = [required && NEED[required], secret && 'secret', minLength && `at least ${minLength} characters`].filter(Boolean);
  return `# ${purpose}${notes.length ? ` (${notes.join(', ')})` : ''}`;
};

/** The text of `backend/.env.example`: every variable by name, without values. */
export const renderEnvExample = (): string => {
  const lines = [
    '# Settings of the server. Copy to .env and fill in what you need; never commit the copy.',
    '# Made from src/config/environment/variables.ts with: npm run env:example',
  ];
  let group = '';
  for (const variable of ENV_VARIABLES) {
    if (variable.group !== group) {
      group = variable.group;
      lines.push('', `# == ${group} ==`);
    }
    lines.push(describe(variable), `${variable.name}=`);
  }
  return `${lines.join('\n')}\n`;
};
