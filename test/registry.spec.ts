import { describe, expect, it } from 'vitest';
import pkg from '../package.json';
import server from '../server.json';
import wranglerSrc from '../wrangler.jsonc?raw';

// server.json is this hub's entry in the Official MCP Registry (remote-only:
// no package). A published version can't be edited, so the file must name the
// address the hub is really deployed at before anyone runs `mcp-publisher`.
describe('server.json (the Official MCP Registry entry)', () => {
  it('names the deployed /mcp address and the package version, within the registry\'s limits', () => {
    const resource = /"MCP_RESOURCE":\s*"([^"]+)"/.exec(wranglerSrc)?.[1];
    expect(resource).toMatch(/^https:\/\/[^\s]+\/mcp$/);
    expect(server.remotes).toEqual([{ type: 'streamable-http', url: resource }]);
    expect(server.websiteUrl).toBe(new URL('/', resource).href);
    expect(server.version).toBe(pkg.version);
    expect(server.name).toBe('io.github.siropkin/chrome-bridge');
    // The registry's schema: description 1 to 100 characters, title 1 to 100.
    expect(server.description.length).toBeGreaterThan(0);
    expect(server.description.length).toBeLessThanOrEqual(100);
    expect(server.title.length).toBeLessThanOrEqual(100);
    expect('packages' in server).toBe(false);
  });
});
