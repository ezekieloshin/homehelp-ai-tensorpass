import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import { demoBookings } from '../src/data/demoRecords.ts';
import { knowledgeBase } from '../src/data/knowledgeBase.ts';
import { searchHelpArticles, searchServices, getTroubleshootingGuide } from '../src/lib/catalog.ts';
import { lookupDemoBooking } from '../src/lib/support.ts';
import type { KnowledgeTopic } from '../src/types/support.ts';
import { createDemoSupportRequest } from './supportRequests.ts';

const serviceCategories = ['plumbing', 'electrical', 'hvac', 'appliance_repair'] as const;
const supportCategories = [
  'plumbing',
  'electrical',
  'hvac',
  'appliance_repair',
  'appointment_scheduling',
  'pricing_enquiries',
  'service_coverage',
  'cancellations_rescheduling',
  'booking_lookup',
  'general_support',
] as const;

function textResult(value: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(value) }],
  };
}

export function createHomeHelpMcpServer(): McpServer {
  const server = new McpServer({
    name: 'homehelp-ai-support',
    version: '1.0.0',
  });

  server.registerTool(
    'search_services',
    {
      title: 'Search HomeHelp services',
      description:
        'Search the HomeHelp service catalogue by category and keywords. Location coverage is not configured; this tool cannot confirm service availability.',
      inputSchema: {
        category: z.enum(serviceCategories).describe('Service category to search'),
        keywords: z.string().trim().min(1).max(200).describe('Terms describing the service needed'),
        location: z.string().trim().max(120).optional().describe('Optional location; not used to verify coverage'),
      },
    },
    async ({ category, keywords, location }) => {
      const results = searchServices(category, keywords);
      return textResult({
        results,
        locationProvided: Boolean(location),
        locationCoverageConfigured: false,
        note: 'Catalogue information is general. Service coverage and availability are not configured.',
      });
    },
  );

  server.registerTool(
    'search_help_articles',
    {
      title: 'Search HomeHelp help articles',
      description: 'Search the local help centre for service guidance and customer support information.',
      inputSchema: {
        query: z.string().trim().min(2).max(300).describe('Help topic or search terms'),
        category: z
          .enum(knowledgeBase.map((entry) => entry.topic) as [KnowledgeTopic, ...KnowledgeTopic[]])
          .optional()
          .describe('Optional help topic category'),
      },
    },
    async ({ query, category }) => textResult({ results: searchHelpArticles(query, category) }),
  );

  server.registerTool(
    'lookup_booking',
    {
      title: 'Look up a demonstration booking',
      description:
        'Look up a sample booking reference. This tool only accesses clearly identified demonstration records, never live bookings.',
      inputSchema: {
        reference: z.string().trim().min(1).max(80).describe('Booking reference to look up'),
      },
    },
    async ({ reference }) => {
      const booking = lookupDemoBooking(reference);
      if (!booking) {
        return textResult({
          found: false,
          reference: reference.toUpperCase(),
          isDemoData: true,
          message: 'No matching reference was found in the demonstration records. No live booking data was queried.',
          sampleReferences: demoBookings.map((item) => item.reference),
        });
      }

      return textResult({
        found: true,
        isDemoData: true,
        reference: booking.reference,
        service: booking.service,
        status: booking.status,
        appointmentWindow: booking.appointmentWindow,
      });
    },
  );

  server.registerTool(
    'troubleshooting_guide',
    {
      title: 'Get safe troubleshooting guidance',
      description:
        'Return fixed, cautious troubleshooting guidance. Hazard indicators trigger immediate safe escalation; never use this tool to direct hazardous repairs.',
      inputSchema: {
        category: z.enum(serviceCategories).describe('Home service category'),
        problemDescription: z
          .string()
          .trim()
          .min(3)
          .max(1000)
          .describe('Short description used only to identify safety hazards'),
      },
    },
    async ({ category, problemDescription }) =>
      textResult(getTroubleshootingGuide(category, problemDescription)),
  );

  server.registerTool(
    'create_support_request',
    {
      title: 'Create a demonstration support request',
      description:
        'Create a demonstration-only request reference using an issue category. Do not collect or provide names, emails, credentials, or issue descriptions. Nothing is sent to a real support team.',
      inputSchema: {
        issueCategory: z.enum(supportCategories).describe('Category of the issue'),
      },
    },
    async ({ issueCategory }) => {
      const reference = createDemoSupportRequest(issueCategory);

      return textResult({
        reference,
        issueCategory,
        isDemoData: true,
        storedInMemory: true,
        sentToSupportTeam: false,
        message:
          'This demonstration request contains only its category and reference in server memory. It has not been sent to a real support team.',
      });
    },
  );

  return server;
}
