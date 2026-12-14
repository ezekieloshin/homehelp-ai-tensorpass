import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createApp } from '../server/app.ts';

function getJsonResult(result: Awaited<ReturnType<Client['callTool']>>): unknown {
  const response = getRecord(result);
  if (!isUnknownArray(response.content)) {
    throw new Error('Expected the MCP tool to return a completed result.');
  }
  const textBlock = response.content.find(
    (item) => isRecord(item) && item.type === 'text' && typeof item.text === 'string',
  );
  if (!isRecord(textBlock) || typeof textBlock.text !== 'string') {
    throw new Error('Expected the MCP tool to return a JSON text result.');
  }
  return JSON.parse(textBlock.text) as unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUnknownArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

function getRecord(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error('Expected the MCP tool result to be a JSON object.');
  }
  return value;
}

const liveUrl = process.env.MCP_VERIFY_URL;
const httpServer = liveUrl
  ? undefined
  : createApp().listen(0, '127.0.0.1');

if (httpServer) {
  await new Promise<void>((resolve, reject) => {
    httpServer.once('listening', resolve);
    httpServer.once('error', reject);
  });
}

const address = httpServer?.address() as AddressInfo | undefined;
const client = new Client({ name: 'homehelp-mcp-verifier', version: '1.0.0' });
const transport = new StreamableHTTPClientTransport(
  new URL(liveUrl ?? `http://127.0.0.1:${address?.port}/api/mcp`),
);

try {
  await client.connect(transport);
  const { tools } = await client.listTools();
  const expectedTools = [
    'create_support_request',
    'lookup_booking',
    'search_help_articles',
    'search_services',
    'troubleshooting_guide',
  ];
  assert.deepEqual(
    tools.map((tool) => tool.name).sort(),
    expectedTools,
    'All five support tools should be registered',
  );
  console.log(`Registered tools: ${expectedTools.join(', ')}`);

  const serviceResult = getRecord(
    getJsonResult(
      await client.callTool({
        name: 'search_services',
        arguments: { category: 'plumbing', keywords: 'leaking faucet', location: '90210' },
      }),
    ),
  );
  assert.equal(serviceResult.locationCoverageConfigured, false);
  assert.ok(Array.isArray(serviceResult.results));
  assert.equal(getRecord(serviceResult.results[0]).category, 'plumbing');
  console.log('PASS search_services');

  const articlesResult = getRecord(
    getJsonResult(
      await client.callTool({
        name: 'search_help_articles',
        arguments: { query: 'cancel appointment', category: 'cancellations_rescheduling' },
      }),
    ),
  );
  assert.ok(Array.isArray(articlesResult.results) && articlesResult.results.length > 0);
  console.log('PASS search_help_articles');

  const bookingResult = getRecord(
    getJsonResult(
      await client.callTool({
        name: 'lookup_booking',
        arguments: { reference: 'DEMO-PLUMB-101' },
      }),
    ),
  );
  assert.equal(bookingResult.found, true);
  assert.equal(bookingResult.isDemoData, true);
  console.log('PASS lookup_booking');

  const unknownBookingResult = getRecord(
    getJsonResult(
      await client.callTool({
        name: 'lookup_booking',
        arguments: { reference: 'DEMO-NOT-FOUND' },
      }),
    ),
  );
  assert.equal(unknownBookingResult.found, false);
  assert.equal(unknownBookingResult.isDemoData, true);
  console.log('PASS lookup_booking (unknown demonstration reference)');

  const guideResult = getRecord(
    getJsonResult(
      await client.callTool({
        name: 'troubleshooting_guide',
        arguments: { category: 'electrical', problemDescription: 'sparking outlet' },
      }),
    ),
  );
  assert.equal(guideResult.urgent, true);
  assert.equal(guideResult.professionalHelpRecommended, true);
  console.log('PASS troubleshooting_guide (hazard escalation)');

  const gasGuideResult = getRecord(
    getJsonResult(
      await client.callTool({
        name: 'troubleshooting_guide',
        arguments: { category: 'hvac', problemDescription: 'I smell gas' },
      }),
    ),
  );
  assert.equal(gasGuideResult.urgent, true);
  console.log('PASS troubleshooting_guide (gas hazard escalation)');

  const ticketResult = getRecord(
    getJsonResult(
      await client.callTool({
        name: 'create_support_request',
        arguments: {
          issueCategory: 'plumbing',
        },
      }),
    ),
  );
  assert.equal(ticketResult.isDemoData, true);
  assert.equal(ticketResult.storedInMemory, true);
  assert.equal(ticketResult.sentToSupportTeam, false);
  assert.equal(ticketResult.issueCategory, 'plumbing');
  assert.match(String(ticketResult.reference), /^DEMO-TKT-[A-F0-9]{8}$/);
  assert.equal('name' in ticketResult, false);
  assert.equal('email' in ticketResult, false);
  assert.equal('description' in ticketResult, false);
  console.log('PASS create_support_request (category-only demo; no personal details accepted)');

  const invalidCategoryResult = await client.callTool({
    name: 'search_services',
    arguments: { category: 'roofing', keywords: 'roof leak' },
  });
  assert.equal(invalidCategoryResult.isError, true);
  console.log('PASS search_services (invalid category rejected)');

  const invalidResult = await client.callTool({
    name: 'lookup_booking',
    arguments: { reference: '' },
  });
  assert.equal(invalidResult.isError, true);
  console.log('PASS invalid tool input rejected');

  const endpoint = liveUrl ?? `http://127.0.0.1:${address?.port}/api/mcp`;
  const protocolHeaders = {
    accept: 'application/json, text/event-stream',
    'content-type': 'application/json',
  };
  const forbiddenOrigin = await fetch(endpoint, {
    method: 'POST',
    headers: { ...protocolHeaders, origin: 'https://untrusted.example' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 20, method: 'tools/list', params: {} }),
  });
  assert.equal(forbiddenOrigin.status, 403);
  console.log('PASS disallowed Origin rejected');

  const oversizedRequest = await fetch(endpoint, {
    method: 'POST',
    headers: protocolHeaders,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 21,
      method: 'initialize',
      params: {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'body-limit-check', version: '1.0.0' },
        padding: 'x'.repeat(70_000),
      },
    }),
  });
  assert.equal(oversizedRequest.status, 413);
  console.log('PASS request body limit enforced');

  const malformedJson = await fetch(endpoint, {
    method: 'POST',
    headers: protocolHeaders,
    body: '{',
  });
  assert.equal(malformedJson.status, 400);
  console.log('PASS malformed JSON rejected');

  const unsupportedContentType = await fetch(endpoint, {
    method: 'POST',
    headers: { accept: 'application/json, text/event-stream', 'content-type': 'text/plain' },
    body: '{}',
  });
  assert.equal(unsupportedContentType.status, 415);
  console.log('PASS unsupported content type rejected');
  console.log('MCP verification completed successfully.');
} finally {
  await client.close();
  if (httpServer) {
    await new Promise<void>((resolve, reject) => {
      httpServer.close((error) => (error ? reject(error) : resolve()));
    });
  }
}
