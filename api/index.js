import { createRunnerHandler } from '../src/appHandler.js';

const handler = createRunnerHandler();

export default async function vercelHandler(req, res) {
  return handler(req, res);
}
