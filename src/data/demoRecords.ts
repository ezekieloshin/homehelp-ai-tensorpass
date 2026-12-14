import type { DemoBooking } from '../types/support.ts';

export const demoBookings: readonly DemoBooking[] = [
  {
    reference: 'DEMO-PLUMB-101',
    service: 'Plumbing',
    status: 'Demo status: Example request received; not confirmed',
    appointmentWindow: 'Example only; no appointment is scheduled',
  },
  {
    reference: 'DEMO-HVAC-202',
    service: 'HVAC',
    status: 'Demo status: Example reschedule requested; not updated',
    appointmentWindow: 'Example only; no appointment is scheduled',
  },
];
