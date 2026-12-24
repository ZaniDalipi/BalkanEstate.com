/** Entry point of the live server (`dist/server.js`). Tests use `createApp` instead. */
import './app/bootstrap/prepareProcess'; // must stay first
import { startServer } from './app/server/startServer';

export default startServer();
