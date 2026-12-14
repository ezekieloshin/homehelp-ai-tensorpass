import { demoBookings } from '../data/demoRecords.ts';
import { knowledgeBase } from '../data/knowledgeBase.ts';
import type {
  DemoBooking,
  DemoTicketResult,
  SupportResponse,
  SupportTopic,
} from '../types/support.ts';

const topicPriority: SupportTopic[] = [
  'cancellations_rescheduling',
  'pricing_enquiries',
  'service_coverage',
  'appointment_scheduling',
  'plumbing',
  'electrical',
  'hvac',
  'appliance_repair',
];

const labels: Record<SupportTopic, string> = {
  plumbing: 'Plumbing',
  electrical: 'Electrical',
  hvac: 'HVAC',
  appliance_repair: 'Appliance repair',
  appointment_scheduling: 'Appointment scheduling',
  pricing_enquiries: 'Pricing',
  service_coverage: 'Service coverage',
  cancellations_rescheduling: 'Cancellations and rescheduling',
  booking_lookup: 'Booking lookup',
  unknown: 'General support',
};

function normalizeText(text: string): string {
  return ` ${text.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
}

function includesKeyword(normalizedQuestion: string, keyword: string): boolean {
  return normalizedQuestion.includes(normalizeText(keyword));
}

function isBookingLookupQuestion(question: string, normalizedQuestion: string): boolean {
  return (
    /\bDEMO-[A-Z0-9]+(?:-[A-Z0-9]+)*\b/i.test(question) ||
    [
      'booking reference',
      'booking number',
      'booking status',
      'check my booking',
      'track my booking',
      'lookup booking',
      'look up booking',
      'appointment status',
      'check appointment status',
      'where is my booking',
      'where is my technician',
    ].some((keyword) => includesKeyword(normalizedQuestion, keyword))
  );
}

export function classifyQuestion(question: string): SupportTopic {
  const normalizedQuestion = normalizeText(question);

  if (isBookingLookupQuestion(question, normalizedQuestion)) {
    return 'booking_lookup';
  }

  const matches = knowledgeBase
    .map((entry) => ({
      topic: entry.topic,
      score: entry.keywords.filter((keyword) => includesKeyword(normalizedQuestion, keyword)).length,
    }))
    .filter((match) => match.score > 0)
    .sort((left, right) => {
      if (left.score !== right.score) return right.score - left.score;
      return topicPriority.indexOf(left.topic) - topicPriority.indexOf(right.topic);
    });

  return matches[0]?.topic ?? 'unknown';
}

export function lookupDemoBooking(reference: string): DemoBooking | undefined {
  const normalizedReference = reference.trim().toUpperCase();
  return demoBookings.find((booking) => booking.reference === normalizedReference);
}

export function getSupportResponse(question: string): SupportResponse {
  const topic = classifyQuestion(question);

  if (topic === 'booking_lookup') {
    const reference = question.match(/\bDEMO-[A-Z0-9]+(?:-[A-Z0-9]+)*\b/i)?.[0];
    if (!reference) {
      return {
        topic,
        answer:
          'Enter a demonstration reference such as DEMO-PLUMB-101 or DEMO-HVAC-202 in the booking lookup below. This demo cannot access real booking records.',
      };
    }

    const booking = lookupDemoBooking(reference);
    if (!booking) {
      return {
        topic,
        answer:
          `I couldn't find ${reference.toUpperCase()} in the sample records. This lookup only contains demonstration data. You can open the demo support request form below for a local sample reference.`,
        offersSupportRequest: true,
      };
    }

    return {
      topic,
      answer:
        `${booking.reference} is demonstration data only. Service: ${booking.service}. ${booking.status}. ${booking.appointmentWindow}.`,
    };
  }

  const entry = knowledgeBase.find((item) => item.topic === topic);
  if (entry) {
    return {
      topic: entry.topic,
      answer: entry.answer,
      offersSupportRequest: entry.offersSupportRequest,
    };
  }

  return {
    topic: 'unknown',
    answer:
      'I don’t have an answer for that in the local help guide. You can open the demo support request form below; it generates a sample reference in this browser only and does not send anything to a support team.',
    offersSupportRequest: true,
  };
}

export function getSupportTopicLabel(topic: SupportTopic): string {
  return labels[topic];
}

let demoTicketSequence = 0;

export function createDemoSupportTicket(): DemoTicketResult {
  demoTicketSequence += 1;
  return {
    ok: true,
    reference: `DEMO-TKT-${String(demoTicketSequence).padStart(4, '0')}`,
  };
}
