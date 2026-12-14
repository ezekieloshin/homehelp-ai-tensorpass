import { useState } from 'react';
import { createDemoSupportTicket } from '../lib/support.ts';

interface SupportTicketFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SupportTicketForm({ open, onOpenChange }: Readonly<SupportTicketFormProps>) {
  const [ticketReference, setTicketReference] = useState<string>();

  const createRequest = () => {
    const result = createDemoSupportTicket();
    setTicketReference(result.reference);
  };

  return (
    <details
      className="chat-tool"
      open={open}
      onToggle={(event) => onOpenChange(event.currentTarget.open)}
    >
      <summary>Create a support request <span className="demo-tag">LOCAL DEMO</span></summary>
      <div className="chat-tool-content">
        <p>
          Generate a sample reference in this browser only. This demo does not ask for or collect
          your contact details. Do not enter personal or sensitive information in the chat.
        </p>
        <button className="button button-primary" onClick={createRequest} type="button">
          Generate demo reference
        </button>

        {ticketReference && (
          <p className="ticket-confirmation" role="status">
            Demo request <strong>{ticketReference}</strong> generated locally. No customer information was collected or sent to HomeHelp support.
          </p>
        )}
      </div>
    </details>
  );
}
