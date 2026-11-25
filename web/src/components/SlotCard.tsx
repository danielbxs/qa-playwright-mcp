import type { Slot } from "../api/bookingApi";

type Props = {
  slot: Slot;
  timeZone: string;
  canBook: boolean;
  bookingSlotId: number | null;
  onBook: (slot: Slot) => void;
};

export function SlotCard({ slot, timeZone, canBook, bookingSlotId, onBook }: Props) {
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(slot.startsAtUtc));

  return (
    <li className="slot-card" data-testid={`slot-${slot.id}`}>
      <div className="slot-meta">
        <span className="slot-time">{time}</span>
        <span className={slot.available ? "slot-status available" : "slot-status unavailable"}>
          {slot.available ? "Available" : "Booked"}
        </span>
      </div>
      {slot.available && canBook && (
        <button
          className="book-button"
          type="button"
          disabled={bookingSlotId !== null}
          onClick={() => onBook(slot)}
        >
          {bookingSlotId === slot.id ? "Booking..." : "Book"}
        </button>
      )}
    </li>
  );
}
