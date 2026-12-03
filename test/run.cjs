// Executes the compiled domain checks with the "@/" path alias resolved.
// Usage: npm run test:domain  (tsc -p tsconfig.test.json && node test/run.cjs)
const path = require('node:path');
const Module = require('node:module');

const srcRoot = path.join(__dirname, '..', '.tmp-test', 'src');
const originalResolve = Module._resolveFilename;

Module._resolveFilename = function patchedResolve(request, parent, isMain, options) {
  if (typeof request === 'string' && request.startsWith('@/')) {
    const mapped = path.join(srcRoot, request.slice(2));
    return originalResolve.call(this, mapped, parent, isMain, options);
  }
  return originalResolve.call(this, request, parent, isMain, options);
};

require(path.join(__dirname, '..', '.tmp-test', 'test', 'check.js'));
require(path.join(__dirname, '..', '.tmp-test', 'test', 'server-check.js'));
