export type KnowledgeTopic =
  | 'plumbing'
  | 'electrical'
  | 'hvac'
  | 'appliance_repair'
  | 'appointment_scheduling'
  | 'pricing_enquiries'
  | 'service_coverage'
  | 'cancellations_rescheduling';

export type SupportTopic = KnowledgeTopic | 'booking_lookup' | 'unknown';

export type ServiceCategory = 'plumbing' | 'electrical' | 'hvac' | 'appliance_repair';

export type SupportRequestCategory = KnowledgeTopic | 'booking_lookup' | 'general_support';

export type ServiceIconName = ServiceCategory | 'appliance';

export interface HomeService {
  category: ServiceCategory;
  title: string;
  description: string;
  icon: ServiceIconName;
  keywords: readonly string[];
}

export interface KnowledgeBaseEntry {
  topic: KnowledgeTopic;
  label: string;
  keywords: readonly string[];
  answer: string;
  offersSupportRequest?: boolean;
}

export interface SupportResponse {
  topic: SupportTopic;
  answer: string;
  offersSupportRequest?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'customer' | 'assistant';
  text: string;
  topic?: SupportTopic;
  offersSupportRequest?: boolean;
}

export interface DemoBooking {
  reference: string;
  service: string;
  status: string;
  appointmentWindow: string;
}

export interface DemoTicketResult {
  ok: true;
  reference: string;
}
