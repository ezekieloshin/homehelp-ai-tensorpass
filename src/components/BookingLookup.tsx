import { useState, type FormEvent } from 'react';
import { lookupDemoBooking } from '../lib/support.ts';
import type { DemoBooking } from '../types/support.ts';

export function BookingLookup() {
  const [reference, setReference] = useState('');
  const [booking, setBooking] = useState<DemoBooking>();
  const [searched, setSearched] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBooking(lookupDemoBooking(reference));
    setSearched(true);
  };

  return (
    <details className="chat-tool">
      <summary>Look up a booking <span className="demo-tag">DEMO DATA</span></summary>
      <div className="chat-tool-content">
        <p>Search local sample records only. Try DEMO-PLUMB-101 or DEMO-HVAC-202.</p>
        <form className="tool-form booking-form" onSubmit={handleSubmit}>
          <label htmlFor="booking-reference">Booking reference</label>
          <div className="tool-form-row">
            <input
              id="booking-reference"
              autoComplete="off"
              maxLength={40}
              onChange={(event) => setReference(event.target.value)}
              placeholder="DEMO-PLUMB-101"
              required
              value={reference}
            />
            <button className="button button-primary" type="submit">Look up</button>
          </div>
        </form>

        {searched && booking && (
          <div className="booking-result" role="status">
            <strong>Demonstration data — not a live booking</strong>
            <dl>
              <div><dt>Reference</dt><dd>{booking.reference}</dd></div>
              <div><dt>Service</dt><dd>{booking.service}</dd></div>
              <div><dt>Sample status</dt><dd>{booking.status}</dd></div>
              <div><dt>Appointment</dt><dd>{booking.appointmentWindow}</dd></div>
            </dl>
          </div>
        )}

        {searched && !booking && (
          <p className="booking-not-found" role="status">
            No matching demonstration booking. This lookup cannot access real bookings.
          </p>
        )}
      </div>
    </details>
  );
}
