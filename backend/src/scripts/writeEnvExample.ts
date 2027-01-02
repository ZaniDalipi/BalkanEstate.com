/** Writes backend/.env.example from the list of variables. Run: npm run env:example */
import { writeFileSync } from 'fs';
import path from 'path';
import { renderEnvExample } from '../config/environment/example';

writeFileSync(path.resolve(__dirname, '../../.env.example'), renderEnvExample());
