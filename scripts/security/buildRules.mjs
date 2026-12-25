import { findSecrets } from './secretRules.mjs';

/** Names of server settings. In the website's code they mean that a value was built in. */
const SERVER_SETTING = /\bVITE_[A-Z0-9_]*(?:GEMINI|SECRET|PRIVATE|PASSWORD)[A-Z0-9_]*|\b(?:JWT_SECRET|MONGODB_URI|R2_SECRET_ACCESS_KEY|PASSWORD_PEPPER)\b/;

/** What is wrong with one built file. Never repeats a value. */
export const findBuildProblems = (file, text, publicMapsKey) => {
  if (file.endsWith('.map')) return [`${file}: source map`];
  const checked = publicMapsKey ? text.replaceAll(publicMapsKey, '') : text;
  const problems = findSecrets(checked).map(({ kind }) => `${file}: ${kind}`);
  const setting = SERVER_SETTING.exec(checked);
  return setting ? [...problems, `${file}: server setting ${setting[0]}`] : problems;
};
