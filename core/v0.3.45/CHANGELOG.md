# Test v0.3.45 · Mobile chat edge spacing

- Mobile conversation view horizontal padding is now 0 so the message stream can use the full available width.
- Message stream retains its existing 4px horizontal padding and adds `scrollbar-gutter: stable both-edges` to reserve symmetrical scrollbar space where supported.
- Composer horizontal padding is now 10px (vertical padding unchanged), keeping the input and controls comfortably inset.
- No message rendering, bubble width, sending, stop-generation, scroll-to-bottom, or conversation data behavior changed.

## Release boundary
Test Core v0.3.45 only. Stable Core, Stable Loader, and Permanent Bootstrap remain unchanged.
