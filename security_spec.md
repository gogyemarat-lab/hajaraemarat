# Security Specification — هاجَر للعباية الإماراتية

## 1. Data Invariants
1. **Catalog Isolation**: Only verified store administrators (`isAdmin()`) may create, edit, or delete documents in `/products/{productId}`. Shoppers may only read published products (`resource.data.isPublished == true`).
2. **PII Isolation**: Customer phone numbers, addresses, and full names live strictly in `/users/{userId}/private/{docId}` and `/orders/{orderId}`. Neither collection permits unauthenticated reads or cross-user reads/queries.
3. **Order Integrity**: Every order created by a shopper MUST set `userId == request.auth.uid`, initial `status == 'pending'`, server-verified `createdAt == request.time`, `updatedAt == request.time`, bounded `items` (`1 <= size <= 10`), and non-negative numeric totals (`totalAed > 0`).
4. **Terminal State Locking**: Once an order reaches `'delivered'` or `'cancelled'`, non-admin users cannot alter it. Shoppers may only transition a `'pending'` order to `'cancelled'` via an explicit cancel action; only admins may advance fulfillment statuses (`tailoring`, `shipped`, `delivered`).
5. **Path Hardening**: Every document ID path variable is validated via `isValidId()` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`), and all strings enforce explicit `.size()` bounds.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Identity Spoof on Order Create**: Authenticated User A creates `/orders/ord_1` with `userId: "user_B"`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection on Order**: Authenticated User A creates `/orders/ord_1` with valid fields plus `isPaid: true` or `discountOverride: 999`. Expected: `PERMISSION_DENIED`.
3. **State Shortcutting on Order Create**: Authenticated User A creates `/orders/ord_1` with `status: "delivered"`. Expected: `PERMISSION_DENIED`.
4. **Cross-User Order Read**: Authenticated User B attempts `get(/orders/ord_A)` owned by User A. Expected: `PERMISSION_DENIED`.
5. **Blanket Order List Scrape**: Authenticated User B runs `list(/orders)` without filtering by `userId == request.auth.uid`. Expected: `PERMISSION_DENIED`.
6. **Admin Privilege Escalation**: Authenticated User A writes `/admins/user_A` or adds `role: "admin"` to `/users/user_A/private/info`. Expected: `PERMISSION_DENIED`.
7. **Unverified Email Write**: User with `email_verified: false` (even matching admin email) attempts to update `/products/bisht-alain`. Expected: `PERMISSION_DENIED`.
8. **Timestamp Forgery**: User A creates `/orders/ord_1` with backdated `createdAt` instead of `request.time`. Expected: `PERMISSION_DENIED`.
9. **Resource Exhaustion / ID Poisoning**: User A writes `/users/user_A/bag/<2000-char-id>` or injects a 50KB `notes` string. Expected: `PERMISSION_DENIED`.
10. **Terminal State Tampering**: User A attempts to change an order from `status: "delivered"` back to `status: "cancelled"`. Expected: `PERMISSION_DENIED`.
11. **Unbounded Array Attack**: User A creates `/orders/ord_1` with `items` array of length 11 or 0, or `items[0]` as a string instead of map. Expected: `PERMISSION_DENIED`.
12. **Catalog Price Tampering**: Non-admin User A attempts `update(/products/bisht-alain, { priceAed: 1 })`. Expected: `PERMISSION_DENIED`.
